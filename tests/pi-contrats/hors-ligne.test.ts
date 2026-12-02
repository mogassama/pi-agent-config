/**
 * Mode hors ligne (Q-N1) : lecture des attestations du surveillant et arrêts de `diagnostiquer`. Exécuteur synthétique,
 * aucun pi. Le surveillant réel (paquet natif) n'est pas éprouvé ici : seulement le contrat de lecture de l'instrument.
 *
 *   node --experimental-strip-types --test tests/pi-contrats/hors-ligne.test.ts
 *
 * Hors du balayage de `bin/test-guards`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { diagnostiquer, lireAttestationHorsLigne, lireReseau, type ResultatExecution } from "./harnais.ts";
import type { Execution } from "./scenarios.ts";

const att = (seq: number, o: Record<string, unknown> = {}) => JSON.stringify({ t: "attestation", seq, horodatage: new Date().toISOString(), etat: "hors-ligne", pid: process.pid, empreinte: "0".repeat(64), ...o }) + "\n";
const fichier = (contenu: string) => {
  const d = mkdtempSync(join(tmpdir(), "hors-ligne-"));
  const f = join(d, "attestations.jsonl");
  writeFileSync(f, contenu);
  return { d, f };
};

test("hors ligne : nominal — attestations contiguës, fraîches, surveillant vivant : établi, sans accès observé", () => {
  const { f } = fichier(att(1) + att(2) + att(3));
  const r = lireAttestationHorsLigne(f);
  assert.equal(r.etat, "établi", JSON.stringify(r));
  assert.equal(r.etat === "établi" && r.mode, "mac-hors-ligne");
  assert.deepEqual(r.etat === "établi" && r.externes, []);
  assert.equal(r.etat === "établi" && r.lignes, 3);
});

const REFUS: Array<[string, () => string | undefined, RegExp, object?]> = [
  ["variable absente", () => undefined, /PI_DIAG_HORS_LIGNE absente/],
  ["fichier absent", () => join(mkdtempSync(join(tmpdir(), "hl-")), "x.jsonl"), /attestations hors ligne absentes/],
  ["fichier vide", () => fichier("").f, /aucune attestation/],
  ["ligne illisible", () => fichier(att(1) + "{tronqué\n").f, /attestation 2 illisible/],
  ["hors séquence", () => fichier(att(1) + att(3)).f, /hors séquence/],
  ["voie non locale relevée", () => fichier(att(1) + att(2, { etat: "voie", motif: "route IPv6 utilisable" })).f, /attestation 2 : état voie/],
  ["perte consignée", () => fichier(att(1) + JSON.stringify({ t: "perdu", motif: "route par défaut apparue" }) + "\n").f, /état hors ligne perdu : route par défaut apparue/],
  ["surveillance terminée", () => fichier(att(1) + JSON.stringify({ t: "fin" }) + "\n").f, /surveillance hors ligne terminée/],
  ["dernière attestation périmée", () => fichier(att(1, { horodatage: new Date(Date.now() - 60000).toISOString() })).f, /périmée/],
  ["surveillant absent", () => fichier(att(1, { pid: 999999 })).f, /surveillant 999999 absent/, { vivant: () => false }],
];
for (const [nom, f, motif, o] of REFUS) {
  test(`hors ligne : ${nom} — non établi`, () => {
    const r = lireAttestationHorsLigne(f(), o as object);
    assert.equal(r.etat, "non établi", nom);
    assert.match((r as { motif: string }).motif, motif, nom);
  });
}

test("hors ligne : aucun repli — mode inconnu refusé ; mode hors ligne sans attestation refusé même avec un journal strace valide", () => {
  assert.match((lireReseau({ PI_DIAG_RESEAU: "autre" }) as { motif: string }).motif, /mode réseau inconnu : autre/);
  const strace = fichier("");
  assert.equal(lireReseau({ PI_DIAG_STRACE: strace.f }).etat, "établi", "strace seul : établi");
  const r = lireReseau({ PI_DIAG_RESEAU: "mac-hors-ligne", PI_DIAG_STRACE: strace.f });
  assert.equal(r.etat, "non établi");
  assert.match((r as { motif: string }).motif, /PI_DIAG_HORS_LIGNE absente/);
});

// diagnostiquer en mode hors ligne, exécuteur synthétique.
const execution = (id: string): Execution => ({ id, nature: "nominal", scenario: { nom: `s-${id}`, prompt: "x", tours: [] } as unknown as Execution["scenario"], description: "synthétique", verifier: () => [], attendus: { "S/ok": "satisfait" } });
const LISTE = [execution("S1"), execution("S2"), execution("S3")];
const conforme = (x: Execution): ResultatExecution => ({
  id: x.id, conforme: true, ecarts: [], verdicts: [{ clause: "S/ok", etat: "satisfait", compte: 1, detail: "synthétique" } as ResultatExecution["verdicts"][number]],
  tentative: { lancee: true, refus: null, erreur: null, rc: 0, n6: { racine: "<s>", avant: { etat: "s" }, apres: { etat: "s" }, differences: [], etablie: true }, constats: [] } as unknown as ResultatExecution["tentative"],
  observations: null,
});

test("hors ligne : diagnostiquer — nominal, fenêtres conservées avec le résultat", () => {
  const { d, f } = fichier(att(1));
  let seq = 1;
  const lances: string[] = [];
  const executeur = (x: Execution) => { lances.push(x.id); appendFileSync(f, att(++seq)); return conforme(x); };
  const r = diagnostiquer("0.86.0", "temoin", "", join(d, "c"), { liste: LISTE, executeur, modeReseau: "mac-hors-ligne", journalReseau: f });
  assert.equal(r.arret, null);
  assert.equal(r.conforme, true);
  assert.deepEqual(lances, ["S1", "S2", "S3"]);
  const j = JSON.parse(readFileSync(join(d, "c", "resultats-diagnostic.json"), "utf8"));
  assert.equal(j.reseau.mode, "mac-hors-ligne");
  assert.deepEqual(j.reseau.fenetres.map((w: any) => [w.id, w.avant.lignes, w.apres.lignes]), [["S1", 1, 2], ["S2", 2, 3], ["S3", 3, 4]]);
  assert.match(r.lignes.join("\n"), /réseau non observé par processus, état hors ligne contrôlé pendant la campagne : 4 attestation/);
});

test("hors ligne : diagnostiquer — preuve absente avant lancement : arrêt structuré, aucun lancement", () => {
  const { d } = fichier("");
  const lances: string[] = [];
  const r = diagnostiquer("0.86.0", "temoin", "", join(d, "c"), { liste: LISTE, executeur: (x) => { lances.push(x.id); return conforme(x); }, modeReseau: "mac-hors-ligne", journalReseau: undefined });
  assert.match(r.arret ?? "", /instrumentation réseau non établie avant la première exécution — PI_DIAG_HORS_LIGNE absente/);
  assert.deepEqual(lances, []);
  assert.equal(JSON.parse(readFileSync(join(d, "c", "resultats-diagnostic.json"), "utf8")).arret, r.arret);
});

test("hors ligne : diagnostiquer — perte pendant une exécution : arrêt, aucune exécution suivante", () => {
  const { d, f } = fichier(att(1));
  let seq = 1;
  const lances: string[] = [];
  const executeur = (x: Execution) => {
    lances.push(x.id);
    appendFileSync(f, x.id === "S2" ? JSON.stringify({ t: "perdu", motif: "tunnel utun3 utilisable" }) + "\n" : att(++seq));
    return conforme(x);
  };
  const r = diagnostiquer("0.86.0", "temoin", "", join(d, "c"), { liste: LISTE, executeur, modeReseau: "mac-hors-ligne", journalReseau: f });
  assert.match(r.arret ?? "", /S2 : instrumentation réseau perdue après l'exécution — état hors ligne perdu : tunnel utun3 utilisable/);
  assert.deepEqual(lances, ["S1", "S2"]);
  assert.equal(r.conforme, false);
});

test("hors ligne : diagnostiquer — mode inconnu : arrêt avant lancement", () => {
  const { d, f } = fichier(att(1));
  const lances: string[] = [];
  const r = diagnostiquer("0.86.0", "temoin", "", join(d, "c"), { liste: LISTE, executeur: (x) => { lances.push(x.id); return conforme(x); }, modeReseau: "wifi-coupe", journalReseau: f });
  assert.match(r.arret ?? "", /mode réseau inconnu : wifi-coupe/);
  assert.deepEqual(lances, []);
});
