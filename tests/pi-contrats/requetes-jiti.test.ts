/**
 * Adaptation T2, option (a) : épreuves synthétiques de `admettreRequeteJiti` et de son effet sur `trace-node-hors`.
 * Aucun pi n'est lancé. L'installation 0.86.0 sert seulement de jiti contrôlé (chemin réel et empreinte de
 * l'identité épinglée) ; la copie isolée est un dossier temporaire.
 *
 *   node --experimental-strip-types --test tests/pi-contrats/requetes-jiti.test.ts
 *
 * L'installation de pi est celle du `pi` du PATH (ou PI_CONTRATS_RACINE_0860 si elle est posée).
 *
 * Hors du balayage de `bin/test-guards`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, sep } from "node:path";
import { admettreRequeteJiti, analyserCaptures, ICI_CONTRATS, lireIdentite, type Contexte } from "./harnais.ts";

/** Racine de l'installation de pi : celle du `pi` du PATH (chemin réel, `dist/bundle/cli.js`), comme l'instrument. */
function racinePi(): string {
  if (process.env.PI_CONTRATS_RACINE_0860) return process.env.PI_CONTRATS_RACINE_0860;
  for (const d of (process.env.PATH ?? "").split(delimiter).filter(Boolean)) {
    const p = join(d, "pi");
    if (!existsSync(p)) continue;
    const reel = realpathSync(p);
    const suffixe = join("dist", "bundle", "cli.js");
    if (reel.endsWith(sep + suffixe)) return reel.slice(0, -(suffixe.length + 1));
  }
  throw new Error("installation de pi introuvable : aucun pi du PATH ne résout vers dist/bundle/cli.js");
}
const RACINE = racinePi();
const JITI = join(RACINE, "node_modules", "jiti", "dist", "jiti.cjs");
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

function banc() {
  const racine = realpathSync(mkdtempSync(join(tmpdir(), "requetes-jiti-")));
  const candidat = join(racine, "candidat");
  mkdirSync(join(candidat, "subagent-only"), { recursive: true });
  mkdirSync(join(candidat, "extensions", "x"), { recursive: true });
  const contenu = "export const a = 1;\n";
  writeFileSync(join(candidat, "subagent-only", "agents.ts"), contenu);
  writeFileSync(join(candidat, "subagent-only", "autre.ts"), "export const b = 2;\n");
  writeFileSync(join(candidat, "extensions", "x", "index.ts"), "export const c = 3;\n");
  const identite = lireIdentite(join(ICI_CONTRATS, "identite-0.86.0.json"));
  const ctx = {
    pi: { racine: RACINE },
    identite,
    chemins: { candidat },
    argv: [],
    virtuels: [],
    manifesteCandidat: { "agents.ts": sha(contenu), "autre.ts": sha("export const b = 2;\n") },
  } as unknown as Contexte;
  const cible = join(candidat, "subagent-only", "agents.ts");
  const parent = `file://${join(candidat, "extensions", "x", "index.ts")}`;
  const ev = (): any[] => [
    { th: 0, seq: 1, t: "debut" },
    { th: 0, seq: 2, t: "resolve", spec: "../../subagent-only/agents.ts", parent, url: `file://${cible}`, demande: { nature: "require.resolve", appelant: JITI, cadre: `at tryNativeRequireResolve (${JITI}:1:1)` } },
    { th: 0, seq: 3, t: "console", texte: `[jiti] [transpile] [esm] ${cible} (1.0ms)`, origine: JITI },
    { th: 0, seq: 4, t: "fin" },
  ];
  return { ctx, ev, cible, candidat };
}

test("T2 (a) : nominal — requête du jiti contrôlé, toutes preuves réunies : admise", () => {
  const b = banc();
  const e = b.ev();
  const a = admettreRequeteJiti(e[1], e, b.ctx);
  assert.equal(a.admis, true, a.motif);
  assert.match(a.motif, /subagent-only\/agents\.ts .*transpilation ultérieure n° 3 ; aucun load/);
});

const CAS: Array<[string, (e: any[], b: ReturnType<typeof banc>) => void, RegExp]> = [
  ["attribution absente", (e) => { delete e[1].demande; }, /demande non attribuée/],
  ["nature autre que require.resolve", (e) => { e[1].demande.nature = "autre"; }, /nature autre/],
  ["nature indéterminée", (e) => { e[1].demande.nature = "indeterminee"; }, /nature indeterminee/],
  ["appelant indéterminé", (e) => { e[1].demande.appelant = null; }, /appelant de require\.resolve indéterminé/],
  ["appelant différent (fichier de l'instrument)", (e) => { e[1].demande.appelant = join(ICI_CONTRATS, "sonde.ts"); }, /différent du jiti contrôlé/],
  ["appelant inexistant portant le même nom", (e, b) => { e[1].demande.appelant = join(b.candidat, "node_modules", "jiti", "dist", "jiti.cjs"); }, /différent du jiti contrôlé/],
  ["cible hors de la frontière subagent-only", (e, b) => { e[1].url = `file://${join(b.candidat, "extensions", "x", "index.ts")}`; }, /hors de la frontière subagent-only/],
  ["cible absente du manifeste du candidat", (_e, b) => { delete (b.ctx.manifesteCandidat as Record<string, string>)["agents.ts"]; }, /absente du manifeste du candidat/],
  ["manifeste du candidat absent", (_e, b) => { delete (b.ctx as { manifesteCandidat?: unknown }).manifesteCandidat; }, /absente du manifeste du candidat/],
  ["cible différente du manifeste", (_e, b) => { (b.ctx.manifesteCandidat as Record<string, string>)["agents.ts"] = "0".repeat(64); }, /différente du manifeste du candidat/],
  ["empreinte de jiti différente de l'identité", (_e, b) => { b.ctx.identite = JSON.parse(JSON.stringify(b.ctx.identite)); b.ctx.identite.paquets["node_modules/jiti"].fichiers["dist/jiti.cjs"] = "0".repeat(64); }, /jiti\.cjs absent de l'identité ou différent/],
  ["transpilation absente", (e) => { e[2].texte = "[jiti] [virtual] typebox"; }, /Aucune transpilation du fichier par le jiti contrôlé dans le même fil\./],
  ["transpilation non appariée (autre fichier)", (e, b) => { e[2].texte = `[jiti] [transpile] [esm] ${join(b.candidat, "subagent-only", "autre.ts")} (1.0ms)`; }, /Aucune transpilation du fichier par le jiti contrôlé dans le même fil\./],
  ["transpilation dans un autre fil", (e) => { e[2].th = 1; }, /Aucune transpilation du fichier par le jiti contrôlé dans le même fil\./],
  ["transpilation par un autre appelant que jiti", (e) => { e[2].origine = join(ICI_CONTRATS, "sonde.ts"); }, /Aucune transpilation du fichier par le jiti contrôlé dans le même fil\./],
  ["load du même fichier", (e, b) => { e.splice(3, 0, { th: 0, seq: 4, t: "load", url: `file://${b.cible}`, format: "module" }); e[4].seq = 5; }, /chargement par Node du même fichier/],
  ["load du même fichier dans un autre fil", (e, b) => { e.push({ th: 1, seq: 1, t: "load", url: `file://${b.cible}`, format: "module" }); }, /chargement par Node du même fichier/],
];
for (const [nom, alterer, motif] of CAS) {
  test(`T2 (a) : ${nom} — refus maintenu`, () => {
    const b = banc();
    const e = b.ev();
    alterer(e, b);
    const a = admettreRequeteJiti(e[1], e, b.ctx);
    assert.equal(a.admis, false, nom);
    assert.match(a.motif, motif, nom);
  });
}

test("T2 (a) : dans analyserCaptures, refus ⇒ constat trace-node-hors avec motif ; admission ⇒ aucun constat trace-node-hors, motif consigné", () => {
  const b = banc();
  const trace = (e: any[]) => e.map((x) => JSON.stringify(x)).join("\n") + "\n";
  const brutes = (e: any[]) => ({ stdout: "", stderr: `[jiti] [transpile] [esm] ${b.cible} (1.0ms)\n`, trace: trace(e), sonde: "", fournisseur: "" });
  const nominal = analyserCaptures(brutes(b.ev()), b.ctx);
  assert.deepEqual(nominal.constats.filter((c) => c.id === "trace-node-hors"), []);
  assert.equal(nominal.captures.node.requetesJiti?.length, 1);
  const e = b.ev();
  delete e[1].demande;
  const refus = analyserCaptures(brutes(e), b.ctx).constats.filter((c) => c.id === "trace-node-hors");
  assert.equal(refus.length, 1);
  assert.equal(refus[0].etat, "INVALIDE");
  assert.match(refus[0].detail, /résolution par Node hors de l'installation contrôlée : .*agents\.ts — exception de requête jiti refusée : demande non attribuée/);
});

test("T2 (a) : la règle de chargement reste active — un load du même fichier invalide aussi par la voie chargement", () => {
  const b = banc();
  const e = b.ev();
  e.splice(3, 0, { th: 0, seq: 4, t: "load", url: `file://${b.cible}`, format: "module" });
  e[4].seq = 5;
  const cs = analyserCaptures({ stdout: "", stderr: "", trace: e.map((x) => JSON.stringify(x)).join("\n") + "\n", sonde: "", fournisseur: "" }, b.ctx).constats.filter((c) => c.id === "trace-node-hors");
  assert.ok(cs.some((c) => /chargement par Node hors de l'installation contrôlée/.test(c.detail)), JSON.stringify(cs));
  assert.ok(cs.some((c) => /exception de requête jiti refusée : chargement par Node du même fichier/.test(c.detail)), JSON.stringify(cs));
});

test("T2 (a), arrêt H6 : nominal — une seule transpilation, antérieure à la requête, même fichier, même fil — admise", () => {
  const b = banc();
  const parent = `file://${join(b.candidat, "extensions", "x", "index.ts")}`;
  // Trace cohérente, numérotée dans l'ordre réel : transpilation (n° 2) puis requête (n° 3).
  const e: any[] = [
    { th: 0, seq: 1, t: "debut" },
    { th: 0, seq: 2, t: "console", texte: `[jiti] [transpile] [esm] ${b.cible} (1.0ms)`, origine: JITI },
    { th: 0, seq: 3, t: "resolve", spec: "../../subagent-only/agents.ts", parent, url: `file://${b.cible}`, demande: { nature: "require.resolve", appelant: JITI, cadre: `at tryNativeRequireResolve (${JITI}:1:1)` } },
    { th: 0, seq: 4, t: "fin" },
  ];
  const a = admettreRequeteJiti(e[2], e, b.ctx);
  assert.equal(a.admis, true, a.motif);
  assert.match(a.motif, /fil 0 n° 3 ; transpilation antérieure n° 2/);
});

test("T2 (a), arrêt H6 : seule transpilation dans un autre fil — refusé, même si ce fichier a une requête admise dans cet autre fil", () => {
  const b = banc();
  const parent = `file://${join(b.candidat, "extensions", "x", "index.ts")}`;
  const requete = (th: number, seq: number) => ({ th, seq, t: "resolve", spec: "../../subagent-only/agents.ts", parent, url: `file://${b.cible}`, demande: { nature: "require.resolve", appelant: JITI, cadre: `at tryNativeRequireResolve (${JITI}:1:1)` } });
  // Fil 0 : requête sans transpilation dans ce fil. Fil 1 : requête et transpilation du même fichier.
  const e: any[] = [
    { th: 0, seq: 1, t: "debut" },
    requete(0, 2),
    { th: 0, seq: 3, t: "fin" },
    { th: 1, seq: 1, t: "debut" },
    requete(1, 2),
    { th: 1, seq: 3, t: "console", texte: `[jiti] [transpile] [esm] ${b.cible} (1.0ms)`, origine: JITI },
    { th: 1, seq: 4, t: "fin" },
  ];
  assert.equal(admettreRequeteJiti(e[4], e, b.ctx).admis, true, "requête du fil 1 admise");
  const a = admettreRequeteJiti(e[1], e, b.ctx);
  assert.equal(a.admis, false);
  assert.match(a.motif, /Aucune transpilation du fichier par le jiti contrôlé dans le même fil\. \(subagent-only\/agents\.ts, fil 0\)/);
});
