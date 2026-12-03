/**
 * l0-paquets-epingles — R4 (Q-A5) : épinglage des paquets externes, garde de dépôt et outil de vérification.
 *
 *   PAQUETS-DECLARATION      tests/paquets-epingles.json est bien formée ; chaque déclaration mal formée
 *                            est refusée pour son motif
 *   PAQUETS-SPECIFICATION    une entrée de settings.json n'est admise qu'en source npm à version exacte :
 *                            plage, étiquette, branche, sans version, préversion, source git (commit abrégé
 *                            ou complet), URL ou chemin refusés
 *   PAQUETS-ENSEMBLE         settings.json.packages est exactement l'ensemble déclaré : paquet en plus, en
 *                            moins, en double, filtre d'extensions changé refusés
 *   PAQUETS-OUTIL-*          bin/verifier-paquets sur des installations synthétiques : chaque contrôle
 *                            (racine, nom, version, inventaire, empreintes) refuse pour son seul motif
 *
 * Chaque stimulus isole le contrôle qu'il éprouve : il n'est refusé que par lui, pour que le mutant
 * de ce contrôle (tests/l0-mutants.json) fasse tomber la preuve. Les épreuves sur les vraies archives
 * npm (E-R4.1 à E-R4.3) se font hors du dépôt, en ligne, dans un espace jetable.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test, type TestContext } from "node:test";
import { execFileSync } from "node:child_process";
import {
  canonique, motifsDeclaration, motifsInstallation, motifsSettings, motifSpecification,
  type Declaration, type PaquetDeclare,
} from "./paquets-epingles.ts";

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

const RACINE = join(import.meta.dirname, "..");
const DECL: Declaration = JSON.parse(readFileSync(join(RACINE, "tests", "paquets-epingles.json"), "utf8"));
const SETTINGS = JSON.parse(readFileSync(join(RACINE, "settings.json"), "utf8"));
const codes = (m: string[]) => [...new Set(m.map((x) => x.split(" :")[0]))].sort().join(",");
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const jetables: string[] = [];
after(() => { for (const d of jetables) rmSync(d, { recursive: true, force: true }); });

couverture("PAQUETS-DECLARATION", "la déclaration des paquets épinglés est bien formée et chaque déclaration mal formée est refusée", () => {
  precondition(DECL.paquets.length === 2, "deux paquets déclarés");
  const ecarts: string[] = [];
  const nominal = motifsDeclaration(DECL);
  if (nominal.length) ecarts.push(`déclaration du dépôt refusée : ${nominal.join(" | ")}`);
  const alterer = (cas: string, f: (d: any) => void) => {
    const d = clone(DECL) as any;
    f(d);
    const m = motifsDeclaration(d);
    if (codes(m) !== "DECLARATION") ecarts.push(`${cas} : attendu DECLARATION, obtenu ${codes(m) || "aucun refus"}`);
  };
  alterer("liste vide", (d) => { d.paquets = []; });
  alterer("type git", (d) => { d.paquets[1].type = "git"; });
  alterer("version en plage", (d) => { d.paquets[0].version = "^0.1.3"; d.paquets[0].entree.source = "npm:@tmustier/pi-raw-paste@^0.1.3"; });
  alterer("entrée différente de nom@version", (d) => { d.paquets[1].entree = "npm:pi-deepseek-provider@3.0.5"; });
  alterer("intégrité invalide", (d) => { d.paquets[0].integrite = "sha1-abc"; });
  alterer("empreinte d'archive invalide", (d) => { d.paquets[1].archive_sha256 = "0".repeat(63); });
  alterer("manifeste vide", (d) => { d.paquets[0].fichiers = {}; });
  alterer("package.json non déclaré", (d) => { delete d.paquets[0].fichiers["package.json"]; });
  alterer("chemin remontant", (d) => { d.paquets[0].fichiers["../x"] = "0".repeat(64); });
  alterer("empreinte de fichier invalide", (d) => { d.paquets[1].fichiers["index.ts"] = "x"; });
  alterer("commit de provenance abrégé", (d) => { d.paquets[1].provenance.commit = "97f4d77"; });
  alterer("nom en double", (d) => { d.paquets.push(clone(d.paquets[0])); });
  propriete(ecarts.length === 0, `déclaration : ${ecarts.length} écart(s)\n${ecarts.join("\n")}`);
});

couverture("PAQUETS-SPECIFICATION", "une entrée de settings.json n'est admise qu'en source npm à version exacte", () => {
  const ecarts: string[] = [];
  for (const e of [...SETTINGS.packages, "npm:x@1.0.0", "npm:@a/b@10.20.30", { source: "npm:x@0.0.1", extensions: [] }]) {
    const m = motifSpecification(e);
    if (m) ecarts.push(`${canonique(e)} refusée : ${m}`);
  }
  const refusees = [
    "npm:@tmustier/pi-raw-paste@^0.1.3", "npm:@tmustier/pi-raw-paste@~0.1.3", "npm:@tmustier/pi-raw-paste@>=0.1.3",
    "npm:@tmustier/pi-raw-paste@0.1", "npm:@tmustier/pi-raw-paste@0.1.x", "npm:@tmustier/pi-raw-paste@*",
    "npm:@tmustier/pi-raw-paste@latest", "npm:pi-deepseek-provider@main", "npm:pi-deepseek-provider@3.0.4-beta.1",
    "npm:@tmustier/pi-raw-paste", "npm:pi-deepseek-provider", "npm:pi-deepseek-provider@", "npm:pi-deepseek-provider@v3.0.4",
    "npm:pi-deepseek-provider@ 3.0.4", "npm:pi-deepseek-provider@3.0.4 ", "npm:pi-deepseek-provider@03.0.4",
    "git:example.invalid/o/pi-deepseek-provider@97f4d77", "git:example.invalid/o/pi-deepseek-provider@97f4d77a1adf1f7a1078da6691336b3f2e428592",
    "./local/chemin", "pi-deepseek-provider@3.0.4",
    { source: "npm:@tmustier/pi-raw-paste@^0.1.3", extensions: ["+index.ts"] }, { extensions: ["+index.ts"] }, 7, null,
  ];
  for (const e of refusees) {
    const m = motifSpecification(e);
    if (!m || !m.startsWith("SPECIFICATION")) ecarts.push(`${canonique(e)} admise (motif ${m ?? "aucun"})`);
  }
  propriete(ecarts.length === 0, `spécification : ${ecarts.length} écart(s)\n${ecarts.join("\n")}`);
});

couverture("PAQUETS-ENSEMBLE", "settings.json.packages est exactement l'ensemble déclaré, chaque entrée à sa spécification exacte", () => {
  precondition(motifsDeclaration(DECL).length === 0, "déclaration bien formée");
  const ecarts: string[] = [];
  const nominal = motifsSettings(SETTINGS.packages, DECL);
  if (nominal.length) ecarts.push(`settings.json du dépôt refusé : ${nominal.join(" | ")}`);
  const ordreInverse = motifsSettings([...SETTINGS.packages].reverse(), DECL);
  if (ordreInverse.length) ecarts.push(`ordre inversé refusé : ${ordreInverse.join(" | ")}`);
  const attendre = (cas: string, packages: unknown, attendu: string) => {
    const m = motifsSettings(packages, DECL);
    if (codes(m) !== attendu) ecarts.push(`${cas} : attendu ${attendu}, obtenu ${codes(m) || "aucun refus"}`);
  };
  // Chaque stimulus n'enfreint que l'égalité d'ensemble : ses entrées sont des spécifications exactes.
  attendre("paquet en plus", [...SETTINGS.packages, "npm:autre-paquet@1.0.0"], "ENSEMBLE");
  attendre("paquet en moins", [SETTINGS.packages[0]], "ENSEMBLE");
  attendre("paquet en double", [...SETTINGS.packages, SETTINGS.packages[1]], "ENSEMBLE");
  attendre("autre version exacte", [SETTINGS.packages[0], "npm:pi-deepseek-provider@3.0.5"], "ENSEMBLE");
  attendre("filtre d'extensions changé", [{ ...SETTINGS.packages[0], extensions: ["+autre.ts"] }, SETTINGS.packages[1]], "ENSEMBLE");
  attendre("filtre d'extensions retiré", ["npm:@tmustier/pi-raw-paste@0.1.3", SETTINGS.packages[1]], "ENSEMBLE");
  attendre("liste vide", [], "ENSEMBLE");
  attendre("packages absent", undefined, "SETTINGS");
  propriete(ecarts.length === 0, `ensemble : ${ecarts.length} écart(s)\n${ecarts.join("\n")}`);
});

// ── Outil : installations synthétiques ───────────────────────────────────────────────────────────

const sha = (b: string) => createHash("sha256").update(b).digest("hex");
type Fichiers = Record<string, string>;
const BASE: Fichiers = { "package.json": JSON.stringify({ name: "@essai/paquet", version: "1.2.3" }) + "\n", "index.ts": "export default function () {}\n", "lib/outil.js": "module.exports = 1;\n" };

/** Une déclaration synthétique dont les empreintes sont celles des fichiers donnés. */
function declarer(f: Fichiers, nom = "@essai/paquet", version = "1.2.3"): Declaration {
  const p: PaquetDeclare = {
    entree: `npm:${nom}@${version}`, type: "npm", nom, version,
    integrite: "sha512-" + "A".repeat(86) + "==", archive_sha256: "0".repeat(64),
    fichiers: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, sha(v)])),
  };
  return { paquets: [p] };
}
/** Un répertoire d'agent jetable portant le paquet sous npm/node_modules/<nom>. */
function installer(f: Fichiers, nom = "@essai/paquet"): { agent: string; racine: string } {
  const agent = mkdtempSync(join(tmpdir(), "paquets-epingles-"));
  jetables.push(agent);
  const racine = join(agent, "npm", "node_modules", ...nom.split("/"));
  for (const [k, v] of Object.entries(f)) {
    mkdirSync(dirname(join(racine, k)), { recursive: true });
    writeFileSync(join(racine, k), v);
  }
  return { agent, racine };
}

couverture("PAQUETS-OUTIL-RACINE", "l'outil exige des racines npm réelles et refuse une racine liée ou absente", () => {
  const ecarts: string[] = [];
  const d = declarer(BASE);
  const nominal = installer(BASE);
  if (motifsInstallation(nominal.agent, d).length) ecarts.push(`nominal refusé : ${motifsInstallation(nominal.agent, d).join(" | ")}`);
  const attendre = (cas: string, agent: string, attendu: string) => {
    const m = motifsInstallation(agent, d);
    if (codes(m) !== attendu) ecarts.push(`${cas} : attendu ${attendu}, obtenu ${codes(m) || "aucun refus"} (${m.join(" | ")})`);
  };
  // Racine du paquet : lien vers une copie conforme ailleurs.
  const ailleurs = installer(BASE);
  const lie = mkdtempSync(join(tmpdir(), "paquets-epingles-"));
  jetables.push(lie);
  mkdirSync(join(lie, "npm", "node_modules", "@essai"), { recursive: true });
  symlinkSync(ailleurs.racine, join(lie, "npm", "node_modules", "@essai", "paquet"));
  attendre("racine du paquet liée", lie, "RACINE");
  // Portée liée.
  const portee = mkdtempSync(join(tmpdir(), "paquets-epingles-"));
  jetables.push(portee);
  mkdirSync(join(portee, "npm", "node_modules"), { recursive: true });
  symlinkSync(dirname(ailleurs.racine), join(portee, "npm", "node_modules", "@essai"));
  attendre("portée liée", portee, "RACINE");
  // npm/node_modules lié.
  const nm = mkdtempSync(join(tmpdir(), "paquets-epingles-"));
  jetables.push(nm);
  mkdirSync(join(nm, "npm"));
  symlinkSync(join(ailleurs.agent, "npm", "node_modules"), join(nm, "npm", "node_modules"));
  attendre("npm/node_modules lié", nm, "RACINE");
  const vide = mkdtempSync(join(tmpdir(), "paquets-epingles-"));
  jetables.push(vide);
  attendre("paquet absent", vide, "ABSENT");
  propriete(ecarts.length === 0, `racine : ${ecarts.length} écart(s)\n${ecarts.join("\n")}`);
});

couverture("PAQUETS-OUTIL-VERSION", "l'outil refuse une version installée différente, par le seul contrôle de version", () => {
  const ecarts: string[] = [];
  // package.json porte 1.2.4 et la déclaration en connaît l'empreinte exacte : seule la version diffère.
  const autre = { ...BASE, "package.json": JSON.stringify({ name: "@essai/paquet", version: "1.2.4" }) + "\n" };
  const d = declarer(autre, "@essai/paquet", "1.2.3");
  const m = motifsInstallation(installer(autre).agent, d);
  if (codes(m) !== "VERSION") ecarts.push(`version 1.2.4 pour 1.2.3 : attendu VERSION, obtenu ${codes(m) || "aucun refus"}`);
  const nom = { ...BASE, "package.json": JSON.stringify({ name: "@essai/autre", version: "1.2.3" }) + "\n" };
  const mn = motifsInstallation(installer(nom).agent, declarer(nom));
  if (codes(mn) !== "NOM") ecarts.push(`nom @essai/autre : attendu NOM, obtenu ${codes(mn) || "aucun refus"}`);
  propriete(ecarts.length === 0, `version : ${ecarts.length} écart(s)\n${ecarts.join("\n")}`);
});

couverture("PAQUETS-OUTIL-EMPREINTES", "l'outil refuse un fichier déclaré dont les octets diffèrent de son empreinte", () => {
  const ecarts: string[] = [];
  const d = declarer(BASE);
  for (const f of ["index.ts", "lib/outil.js"]) {
    const { agent, racine } = installer(BASE);
    writeFileSync(join(racine, f), BASE[f] + " ");
    const m = motifsInstallation(agent, d);
    if (codes(m) !== "EMPREINTE") ecarts.push(`${f} modifié : attendu EMPREINTE, obtenu ${codes(m) || "aucun refus"}`);
  }
  propriete(ecarts.length === 0, `empreintes : ${ecarts.length} écart(s)\n${ecarts.join("\n")}`);
});

couverture("PAQUETS-OUTIL-INVENTAIRE", "l'outil refuse tout fichier, sous-arbre ou lien non déclaré, node_modules compris, et tout fichier déclaré absent", () => {
  const ecarts: string[] = [];
  const d = declarer(BASE);
  const attendre = (cas: string, alterer: (racine: string) => void, attendu: string) => {
    const { agent, racine } = installer(BASE);
    alterer(racine);
    const m = motifsInstallation(agent, d);
    if (codes(m) !== attendu) ecarts.push(`${cas} : attendu ${attendu}, obtenu ${codes(m) || "aucun refus"} (${m.join(" | ")})`);
  };
  attendre("fichier ajouté à la racine", (r) => writeFileSync(join(r, "ajout.js"), "1\n"), "NON-DECLARE");
  attendre("fichier ajouté dans un sous-arbre déclaré", (r) => writeFileSync(join(r, "lib", "ajout.js"), "1\n"), "NON-DECLARE");
  attendre("node_modules inattendu", (r) => { mkdirSync(join(r, "node_modules", "dep"), { recursive: true }); writeFileSync(join(r, "node_modules", "dep", "index.js"), "1\n"); }, "NON-DECLARE");
  attendre("sous-arbre vide non déclaré", (r) => mkdirSync(join(r, "vide")), "NON-DECLARE");
  attendre("lien non déclaré", (r) => symlinkSync(join(r, "index.ts"), join(r, "alias.ts")), "LIEN");
  attendre("fichier déclaré remplacé par un lien", (r) => { const c = join(dirname(r), "copie.ts"); writeFileSync(c, BASE["index.ts"]); rmSync(join(r, "index.ts")); symlinkSync(c, join(r, "index.ts")); }, "LIEN");
  attendre("fichier déclaré absent", (r) => rmSync(join(r, "lib", "outil.js")), "ABSENT");
  attendre("tube nommé", (r) => execFileSync("mkfifo", [join(r, "tube")]), "TYPE");
  propriete(ecarts.length === 0, `inventaire : ${ecarts.length} écart(s)\n${ecarts.join("\n")}`);
});
