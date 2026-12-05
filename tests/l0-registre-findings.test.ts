/**
 * Phase 5, étape 2 — le registre de findings : ajout seul, transitions contrôlées.
 *
 * P5-R1 permises, P5-R2 à P5-R6 refusées, P5-R7 et P5-R8 intégrité, P5-R9 la fin de
 * campagne ne clôt rien, P5-R10 lecture d'un artefact historique sans lignée, P5-R11 l'outil.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";

import { ajouter, empreinteTexte, lire, type Levee } from "../subagent-only/registre-findings.ts";
import { lireLignee } from "../subagent-only/lignee.ts";

type Preuve = (t: TestContext) => Promise<void> | void;
function couverture(id: string, titre: string, fn: Preuve): void {
  test(`L0 COUV ${id} — ${titre}`, fn);
}
function propriete(vrai: boolean, message: string): void {
  assert.ok(vrai, `PROPRIÉTÉ — ${message}`);
}
function precondition(vrai: boolean, message: string): void {
  assert.ok(vrai, `PRÉCONDITION — ${message}`);
}

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");
const jetables: string[] = [];
test.after(() => { for (const d of jetables) rmSync(d, { recursive: true, force: true }); });

function registre(): string {
  const d = mkdtempSync(join(tmpdir(), "p5-registre-"));
  jetables.push(d);
  return join(d, "registre-findings.jsonl");
}

const AT = "2026-12-05T00:00:00Z";
function levee(id: string): Omit<Levee, "precedent"> {
  return { type: "levée", id, passage: "P07", harnais: "pi", cas: "RV-2", source: "r-01-reviewer.json", parentArtifact: null,
    severite: "MEDIUM", confiance: "certain", localisation: "src/transform.py:80", texte_sha256: empreinteTexte("t"), at: AT, auteur: "banc" };
}
const tr = (id: string, de: string, vers: string, auteur: string, extra: Record<string, string> = {}) =>
  ({ type: "transition", id, de, vers, at: AT, auteur, motif: "m", ...extra }) as never;

function jusquA(r: string, id: string, etape: "classé" | "confirmé"): void {
  precondition(ajouter(r, levee(id)).ok, "levée");
  precondition(ajouter(r, tr(id, "levé", "classé", "juge", { classe: "reference" })).ok, "classement");
  if (etape === "confirmé") precondition(ajouter(r, tr(id, "classé", "jugé-confirmé", "sol")).ok, "jugement");
}

couverture("P5-R1", "le chemin permis va de la levée à la clôture, correction liée et vérification comprises", () => {
  const r = registre();
  jusquA(r, "F1", "confirmé");
  const c = ajouter(r, tr("F1", "jugé-confirmé", "clos", "banc", { correction: "commit abc", verification: "passage P99" }));
  propriete(c.ok && lire(r).findings.get("F1")!.etat === "clos", "clos après correction et vérification");
  precondition(ajouter(r, levee("F2")).ok, "seconde levée");
  propriete(ajouter(r, tr("F2", "levé", "classé", "juge", { classe: "hors_reference" })).ok
    && ajouter(r, tr("F2", "classé", "jugé-rejeté", "sol")).ok && lire(r).findings.get("F2")!.etat === "jugé-rejeté", "rejet par Sol");
});

couverture("P5-R2", "une clôture sans correction liée ou sans vérification est refusée, et le finding reste jugé", () => {
  const r = registre();
  jusquA(r, "F1", "confirmé");
  const sansCorrection = ajouter(r, tr("F1", "jugé-confirmé", "clos", "banc", { verification: "P99" }));
  const sansVerif = ajouter(r, tr("F1", "jugé-confirmé", "clos", "banc", { correction: "abc" }));
  propriete(!sansCorrection.ok && !sansVerif.ok, "les deux clôtures sont refusées");
  propriete(lire(r).findings.get("F1")!.etat === "jugé-confirmé", "le finding reste jugé-confirmé");
});

couverture("P5-R3", "les sauts d'état et les retours arrière sont refusés", () => {
  const r = registre();
  precondition(ajouter(r, levee("F1")).ok, "levée");
  propriete(!ajouter(r, tr("F1", "levé", "jugé-confirmé", "sol")).ok, "levé → jugé refusé");
  propriete(!ajouter(r, tr("F1", "levé", "clos", "banc", { correction: "a", verification: "b" })).ok, "levé → clos refusé");
  precondition(ajouter(r, tr("F1", "levé", "classé", "juge", { classe: "reference" })).ok, "classement");
  propriete(!ajouter(r, tr("F1", "classé", "levé", "juge")).ok, "classé → levé refusé");
  propriete(!ajouter(r, tr("F1", "levé", "classé", "juge", { classe: "reference" })).ok, "transition déclarée depuis un état périmé refusée");
});

couverture("P5-R4", "chaque transition a son auteur : le juge classe, Sol seul juge le hors référence, le banc seul lève et clôt", () => {
  const r = registre();
  propriete(!ajouter(r, { ...levee("F0"), auteur: "opus" }).ok, "levée par Opus refusée");
  precondition(ajouter(r, levee("F1")).ok, "levée");
  propriete(!ajouter(r, tr("F1", "levé", "classé", "opus", { classe: "reference" })).ok, "classement par Opus refusé");
  precondition(ajouter(r, tr("F1", "levé", "classé", "juge", { classe: "hors_reference" })).ok, "classement hors référence");
  propriete(!ajouter(r, tr("F1", "classé", "jugé-confirmé", "opus")).ok, "hors référence jugé par Opus refusé");
  precondition(ajouter(r, tr("F1", "classé", "jugé-confirmé", "sol")).ok, "jugé par Sol");
  propriete(!ajouter(r, tr("F1", "jugé-confirmé", "clos", "sol", { correction: "a", verification: "b" })).ok, "clôture par Sol refusée");
});

couverture("P5-R5", "un finding non admissible n'est pas jugé ; une classe inconnue n'est pas reçue", () => {
  const r = registre();
  precondition(ajouter(r, levee("F1")).ok, "levée");
  propriete(!ajouter(r, tr("F1", "levé", "classé", "juge", { classe: "autre" })).ok, "classe inconnue refusée");
  precondition(ajouter(r, tr("F1", "levé", "classé", "juge", { classe: "non_admissible" })).ok, "non admissible");
  propriete(!ajouter(r, tr("F1", "classé", "jugé-rejeté", "sol")).ok, "jugement d'un non admissible refusé");
});

couverture("P5-R6", "un identifiant inconnu, une double levée et un motif vide sont refusés", () => {
  const r = registre();
  propriete(!ajouter(r, tr("F9", "levé", "classé", "juge", { classe: "reference" })).ok, "inconnu refusé");
  precondition(ajouter(r, levee("F1")).ok, "levée");
  propriete(!ajouter(r, levee("F1")).ok, "double levée refusée");
  propriete(!ajouter(r, { ...tr("F1", "levé", "classé", "juge", { classe: "reference" }), motif: " " } as never).ok, "motif vide refusé");
});

couverture("P5-R7", "ajout seul : une ligne réécrite ou retirée casse la chaîne, et le registre refuse alors tout ajout", () => {
  const r = registre();
  jusquA(r, "F1", "confirmé");
  const lignes = readFileSync(r, "utf-8").split("\n");
  writeFileSync(r, [lignes[0].replace("MEDIUM", "LOW"), ...lignes.slice(1)].join("\n"));
  propriete(lire(r).erreurs.some((e) => e.includes("chaîne rompue")), "réécriture détectée");
  propriete(!ajouter(r, levee("F2")).ok, "aucun ajout sur un registre non intègre");
  writeFileSync(r, [lignes[0], ...lignes.slice(2)].join("\n"));
  propriete(lire(r).erreurs.length > 0, "retrait d'une ligne du milieu détecté");
});

couverture("P5-R8", "une troncature de la fin se détecte contre le sceau consigné par le banc", () => {
  const r = registre();
  precondition(ajouter(r, levee("F1")).ok, "levée");
  const s = ajouter(r, tr("F1", "levé", "classé", "juge", { classe: "reference" }));
  precondition(s.ok, "classement");
  const sceau = (s as { empreinte: string }).empreinte;
  propriete(lire(r, sceau).erreurs.length === 0, "intègre avec son sceau");
  writeFileSync(r, readFileSync(r, "utf-8").split("\n").slice(0, 1).join("\n") + "\n");
  propriete(lire(r).erreurs.length === 0 && lire(r, sceau).erreurs.some((e) => e.startsWith("sceau")), "troncature visible au sceau seulement");
});

couverture("P5-R9", "aucune transition ne clôt une campagne entière : un finding confirmé reste jugé tant que rien ne le clôt", () => {
  const src = readFileSync(join(RACINE, "subagent-only", "registre-findings.ts"), "utf-8");
  propriete(!/campagne|fin de run/i.test(src.split("export function")[0].replace(/\/\*\*[\s\S]*?\*\//, "")), "pas de clôture par fin de campagne dans le code");
  const r = registre();
  jusquA(r, "F1", "confirmé");
  propriete(!ajouter(r, tr("F1", "jugé-confirmé", "clos", "banc", { correction: "", verification: "" })).ok, "pas de clôture en bloc");
});

couverture("P5-R10", "une levée depuis un artefact historique sans lignée garde « non relevé », jamais un parent inventé", () => {
  const r = registre();
  const l = lireLignee({ runId: "192ebd", role: "reviewer" });
  precondition(ajouter(r, { ...levee("F1"), parentArtifact: l.parentArtifact as never }).ok, "levée");
  propriete(lire(r).findings.get("F1")!.levee.parentArtifact === "non relevé", "parent non relevé conservé");
});

couverture("P5-R11", "l'outil bin/findings écrit, rend le sceau, refuse avec le code 2 et vérifie la chaîne", () => {
  const r = registre();
  const f = join(dirname(r), "levee.json");
  const { type: _t, at: _a, auteur: _u, ...corps } = levee("F1");
  writeFileSync(f, JSON.stringify(corps));
  const lancer = (...a: string[]) => spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", join(RACINE, "bin", "findings"), ...a], { encoding: "utf-8" });
  const l = lancer("lever", r, f);
  propriete(l.status === 0 && /sceau [0-9a-f]{64}/.test(l.stdout), "levée écrite, sceau rendu");
  const refus = lancer("clore", r, "F1", "abc", "P99", "m");
  propriete(refus.status === 2 && refus.stderr.includes("REFUS"), "clôture depuis levé refusée, code 2");
  propriete(lancer("verifier", r).status === 0, "chaîne intègre");
});
