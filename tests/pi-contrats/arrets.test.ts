/**
 * Arrêts obligatoires de `diagnostiquer` (L-C, correction 5a) : l'instrumentation réseau exigée doit être
 * établie avant la première exécution et entre les exécutions. Exécuteur synthétique : aucun pi n'est lancé.
 *
 *   node --experimental-strip-types --test tests/pi-contrats/arrets.test.ts
 *
 * Hors du balayage de `bin/test-guards`, comme les autres épreuves de l'instrument.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { diagnostiquer, lireJournalReseau, type JournalReseau, type ResultatExecution } from "./harnais.ts";
import type { Execution } from "./scenarios.ts";

const execution = (id: string): Execution => ({
  id,
  nature: "nominal",
  scenario: { nom: `synthetique-${id}`, prompt: "x", tours: [] } as unknown as Execution["scenario"],
  description: "exécution synthétique",
  verifier: () => [],
  attendus: { "S/ok": "satisfait" },
});
const LISTE = [execution("S1"), execution("S2"), execution("S3")];
const resultatConforme = (x: Execution): ResultatExecution => ({
  id: x.id,
  conforme: true,
  ecarts: [],
  verdicts: [{ clause: "S/ok", etat: "satisfait", compte: 1, detail: "synthétique" } as ResultatExecution["verdicts"][number]],
  tentative: { lancee: true, refus: null, erreur: null, rc: 0, n6: { racine: "<synthétique>", avant: { etat: "inventaire synthétique" }, apres: { etat: "inventaire synthétique" }, differences: [], etablie: true }, constats: [] } as unknown as ResultatExecution["tentative"],
  observations: null,
});

function banc(apres?: (i: number, journal: string) => void) {
  const d = mkdtempSync(join(tmpdir(), "arrets-"));
  const journal = join(d, "strace.log");
  const conserver = join(d, "conserve");
  const lances: string[] = [];
  const executeur = (x: Execution) => {
    lances.push(x.id);
    apres?.(lances.length, journal);
    return resultatConforme(x);
  };
  return { d, journal, conserver, lances, executeur };
}
const lireResultat = (conserver: string) => JSON.parse(readFileSync(join(conserver, "resultats-diagnostic.json"), "utf8"));

test("5a : variable absente — arrêt nommé, aucun lancement, résultat structuré", () => {
  const b = banc();
  const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: undefined });
  assert.equal(r.conforme, false);
  assert.match(r.arret ?? "", /instrumentation réseau non établie.*PI_DIAG_STRACE absente/);
  assert.deepEqual(b.lances, []);
  assert.match(lireResultat(b.conserver).arret, /non établie/);
});

test("5a : journal absent — arrêt, aucun lancement", () => {
  const b = banc();
  const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: b.journal });
  assert.match(r.arret ?? "", /journal réseau absent/);
  assert.deepEqual(b.lances, []);
});

test("5a : journal illisible — arrêt, aucun lancement", (t) => {
  if (process.getuid?.() === 0) return t.skip("root lit un fichier sans droits : épreuve sans objet sous root");
  const b = banc();
  writeFileSync(b.journal, "");
  chmodSync(b.journal, 0o000);
  const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: b.journal });
  assert.match(r.arret ?? "", /journal réseau illisible/);
  assert.deepEqual(b.lances, []);
});

test("5a : journal illisible (répertoire à la place du fichier) — arrêt, aucun lancement", () => {
  const b = banc();
  const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: b.d });
  assert.match(r.arret ?? "", /journal réseau illisible/);
  assert.deepEqual(b.lances, []);
});

test("5a : journal perdu après une exécution — aucune exécution suivante", () => {
  const b = banc((i, j) => { if (i === 1) rmSync(j); });
  writeFileSync(b.journal, "");
  const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: b.journal });
  assert.match(r.arret ?? "", /S1 : instrumentation réseau perdue après l'exécution — journal réseau absent/);
  assert.deepEqual(b.lances, ["S1"]);
  assert.equal(lireResultat(b.conserver).resultats.length, 1);
});

test("5a : journal raccourci entre deux exécutions — arrêt", () => {
  const b = banc((i, j) => { if (i === 1) writeFileSync(j, ""); });
  writeFileSync(b.journal, "1 connect(3, {sa_family=AF_UNIX}, 110) = 0\n");
  const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: b.journal });
  assert.match(r.arret ?? "", /raccourci/);
  assert.deepEqual(b.lances, ["S1"]);
});

test("5a : journal lisible sans appel — établi à zéro, distinct d'un journal absent ; campagne menée", () => {
  const b = banc();
  writeFileSync(b.journal, "");
  assert.deepEqual(lireJournalReseau(b.journal), { etat: "établi", externes: [], locales: [], lignes: 0 });
  assert.equal(lireJournalReseau(join(b.d, "nul")).etat, "non établi");
  const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: b.journal });
  assert.equal(r.arret, null);
  assert.equal(r.conforme, true);
  assert.deepEqual(b.lances, ["S1", "S2", "S3"]);
  assert.equal(lireResultat(b.conserver).arret, null);
});

test("5a : accès hors boucle locale pendant une exécution — arrêt, aucune suivante", () => {
  const b = banc((i, j) => { if (i === 2) writeFileSync(j, '9 connect(5, {sa_family=AF_INET, sin_port=htons(443), sin_addr=inet_addr("10.0.0.1")}, 16) = -1\n'); });
  writeFileSync(b.journal, "");
  const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: b.journal });
  assert.match(r.arret ?? "", /S2 : accès réseau hors boucle locale \(1\)/);
  assert.deepEqual(b.lances, ["S1", "S2"]);
  assert.ok(existsSync(join(b.conserver, "resultats-diagnostic.json")));
});

const EXTERNE = '9 connect(5, {sa_family=AF_INET, sin_port=htons(443), sin_addr=inet_addr("10.0.0.1")}, 16) = -1\n';

test("5a (L-C2) : journal porteur d'un accès externe au contrôle initial — arrêt avant tout lancement", () => {
  const b = banc();
  writeFileSync(b.journal, EXTERNE);
  const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: b.journal });
  assert.match(r.arret ?? "", /accès hors boucle locale avant la première exécution \(1\)/);
  assert.equal(r.conforme, false);
  assert.deepEqual(b.lances, []);
  const j = lireResultat(b.conserver);
  assert.equal(j.arret, r.arret);
  assert.deepEqual(j.plan, ["S1", "S2", "S3"]);
});

test("5a (L-C2) : journal perdu à la lecture terminale — arrêt structuré ; verdict, JSON et code concordent", () => {
  const b = banc();
  writeFileSync(b.journal, "");
  // Lectures : initiale, puis avant et après chacune des trois exécutions (7), puis terminale (8e) : seule celle-ci échoue.
  let n = 0;
  const lecteur = (j: string | undefined): JournalReseau => (++n === 8 ? { etat: "non établi", motif: "journal réseau absent : épreuve" } : lireJournalReseau(j));
  const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: b.journal, lecteurJournal: lecteur });
  assert.equal(n, 8);
  assert.deepEqual(b.lances, ["S1", "S2", "S3"]);
  assert.match(r.arret ?? "", /^lecture terminale : instrumentation réseau perdue — journal réseau absent : épreuve/);
  assert.equal(r.conforme, false);
  assert.equal(lireResultat(b.conserver).arret, r.arret);
  assert.match(r.lignes.at(-1) ?? "", /DIAGNOSTIC : ARRÊT — lecture terminale/);
});

test("5a (L-C2) : accès externe ou raccourcissement à la lecture terminale — arrêt", () => {
  const cas: Array<[string, JournalReseau, RegExp]> = [
    ["externe", { etat: "établi", externes: ["x"], locales: [], lignes: 2 }, /lecture terminale : accès réseau hors boucle locale \(1\)/],
    ["raccourci", { etat: "établi", externes: [], locales: [], lignes: 0 }, /lecture terminale : journal réseau raccourci \(0 < 2 lignes\)/],
  ];
  for (const [nom, final, motif] of cas) {
    const b = banc();
    writeFileSync(b.journal, "1 connect(3, {sa_family=AF_UNIX}, 110) = 0\n2 connect(3, {sa_family=AF_UNIX}, 110) = 0\n");
    let n = 0;
    const lecteur = (j: string | undefined): JournalReseau => (++n === 8 ? final : lireJournalReseau(j));
    const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: b.journal, lecteurJournal: lecteur });
    assert.match(r.arret ?? "", motif, nom);
    assert.equal(r.conforme, false, nom);
    assert.equal(lireResultat(b.conserver).arret, r.arret, nom);
  }
});

test("5a (L-C2) : premier motif gardé — un arrêt en cours de campagne n'est pas remplacé par la lecture terminale", () => {
  const b = banc((i, j) => { if (i === 1) writeFileSync(j, EXTERNE); });
  writeFileSync(b.journal, "");
  const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: b.journal });
  assert.match(r.arret ?? "", /^S1 : accès réseau hors boucle locale \(1\)/);
  assert.deepEqual(b.lances, ["S1"]);
});

test("5a (L-C2) : accès externe apparu entre deux exécutions — la suivante n'est pas lancée", () => {
  const b = banc();
  writeFileSync(b.journal, "");
  let n = 0;
  // 3e lecture = contrôle « avant » de S2.
  const lecteur = (j: string | undefined): JournalReseau => (++n === 4 ? { etat: "établi", externes: ["x"], locales: [], lignes: 1 } : lireJournalReseau(j));
  const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: b.journal, lecteurJournal: lecteur });
  assert.match(r.arret ?? "", /S2 non lancée : accès réseau hors boucle locale entre deux exécutions/);
  assert.deepEqual(b.lances, ["S1"]);
});

test("5a (L-C2) : campagne complète — plan et résultats concordent dans le JSON", () => {
  const b = banc();
  writeFileSync(b.journal, "");
  const r = diagnostiquer("0.86.0", "temoin", "", b.conserver, { liste: LISTE, executeur: b.executeur, journalReseau: b.journal });
  const j = lireResultat(b.conserver);
  assert.equal(r.arret, null);
  assert.deepEqual(j.plan, j.resultats.map((x: { id: string }) => x.id));
});
