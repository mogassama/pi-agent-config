/**
 * paquets-epingles.ts — R4 (Q-A5) : épinglage des paquets externes de settings.json.
 *
 * Trois lectures, sans dépendance ni accès réseau, partagées par la garde de dépôt
 * (tests/l0-paquets-epingles.test.ts) et par l'outil bin/verifier-paquets :
 *
 *   motifsDeclaration(decl)              la déclaration tests/paquets-epingles.json est-elle bien formée ?
 *   motifsSettings(packages, decl)       settings.json.packages est-il exactement l'ensemble déclaré ?
 *   motifsInstallation(agentDir, decl)   une installation est-elle celle déclarée ?
 *
 * Chaque lecture rend la liste de ses motifs de refus, vide si conforme ; chaque motif commence par un
 * code stable. Les contrôles sont séparés : la version, le nom, les empreintes et l'inventaire refusent
 * chacun pour leur propre motif, pour qu'une contre-épreuve détecte l'omission de l'un d'eux.
 *
 * L'outil ne lit que le répertoire qu'on lui donne. Il n'est jamais pointé sur le Mac dans ce lot.
 * Aucune garde d'exécution ne refuse le chargement d'un paquet d'identité différente (Q-R3, hors R4).
 */
import { createHash } from "node:crypto";
import { lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

export type EntreeSettings = string | { source: string; extensions?: string[]; [k: string]: unknown };
export interface PaquetDeclare {
  entree: EntreeSettings;
  type: "npm";
  nom: string;
  version: string;
  integrite: string;
  archive_sha256: string;
  fichiers: Record<string, string>;
  provenance?: { commit: string; arbre: string; fichiers_hors_archive: Record<string, string>; [k: string]: unknown };
}
export interface Declaration { description?: string; paquets: PaquetDeclare[] }

const sha256 = (b: Buffer | string) => createHash("sha256").update(b).digest("hex");
const RE_NOM_NPM = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/;
const RE_VERSION_EXACTE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const RE_SHA256 = /^[0-9a-f]{64}$/;
const RE_SHA1 = /^[0-9a-f]{40}$/;
const RE_INTEGRITE = /^sha512-[A-Za-z0-9+/]{86}==$/;

/** La source exacte d'un paquet npm épinglé : `npm:<nom>@<version exacte>`. */
export const sourceNpm = (nom: string, version: string): string => `npm:${nom}@${version}`;
export const sourceDe = (e: EntreeSettings): string => (typeof e === "string" ? e : e?.source);
/** Forme canonique d'une entrée de settings.json : objet aux clés triées, chaîne telle quelle. */
export function canonique(v: unknown): string {
  if (Array.isArray(v)) return "[" + v.map(canonique).join(",") + "]";
  if (v && typeof v === "object") return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonique((v as Record<string, unknown>)[k])).join(",") + "}";
  return JSON.stringify(v);
}

/** Chemin relatif sûr : composants non vides, ni `.` ni `..`, séparateur `/`. */
function relatifSur(f: string): boolean {
  return f.length > 0 && !f.startsWith("/") && f.split("/").every((c) => c !== "" && c !== "." && c !== "..") && !f.includes("\\") && !f.includes("\0");
}

// ── Déclaration ────────────────────────────────────────────────────────────────────────────────

export function motifsDeclaration(decl: unknown): string[] {
  const m: string[] = [];
  const d = decl as Declaration;
  if (!d || typeof d !== "object" || !Array.isArray(d.paquets) || d.paquets.length === 0) return ["DECLARATION : liste paquets absente ou vide"];
  const noms = new Set<string>();
  d.paquets.forEach((p, i) => {
    const ici = `paquet ${i} (${p?.nom ?? "?"})`;
    if (!p || typeof p !== "object") { m.push(`DECLARATION : ${ici} n'est pas un objet`); return; }
    if (p.type !== "npm") m.push(`DECLARATION : ${ici} type ${JSON.stringify(p.type)} (seul npm est admis)`);
    if (typeof p.nom !== "string" || !RE_NOM_NPM.test(p.nom)) m.push(`DECLARATION : ${ici} nom invalide`);
    if (noms.has(p.nom)) m.push(`DECLARATION : ${ici} nom en double`);
    noms.add(p.nom);
    if (typeof p.version !== "string" || !RE_VERSION_EXACTE.test(p.version)) m.push(`DECLARATION : ${ici} version non exacte ${JSON.stringify(p.version)}`);
    if (typeof p.integrite !== "string" || !RE_INTEGRITE.test(p.integrite)) m.push(`DECLARATION : ${ici} intégrité invalide`);
    if (typeof p.archive_sha256 !== "string" || !RE_SHA256.test(p.archive_sha256)) m.push(`DECLARATION : ${ici} empreinte d'archive invalide`);
    if (sourceDe(p.entree) !== sourceNpm(p.nom, p.version)) m.push(`DECLARATION : ${ici} entrée ${JSON.stringify(sourceDe(p.entree))} ≠ ${sourceNpm(p.nom, p.version)}`);
    const f = p.fichiers;
    if (!f || typeof f !== "object" || Object.keys(f).length === 0) m.push(`DECLARATION : ${ici} manifeste de fichiers absent ou vide`);
    else {
      if (!("package.json" in f)) m.push(`DECLARATION : ${ici} package.json absent du manifeste`);
      for (const [k, v] of Object.entries(f)) {
        if (!relatifSur(k)) m.push(`DECLARATION : ${ici} chemin de fichier invalide ${JSON.stringify(k)}`);
        if (typeof v !== "string" || !RE_SHA256.test(v)) m.push(`DECLARATION : ${ici} empreinte invalide pour ${k}`);
      }
    }
    if (p.provenance !== undefined) {
      const pr = p.provenance;
      if (!RE_SHA1.test(String(pr?.commit)) || !RE_SHA1.test(String(pr?.arbre))) m.push(`DECLARATION : ${ici} provenance : commit et arbre complets exigés`);
      for (const [k, v] of Object.entries(pr?.fichiers_hors_archive ?? {})) {
        if (!relatifSur(k) || !RE_SHA256.test(String(v))) m.push(`DECLARATION : ${ici} provenance : fichier hors archive invalide ${k}`);
      }
    }
  });
  return m;
}

// ── Garde de dépôt : settings.json ─────────────────────────────────────────────────────────────

/** Le motif d'une entrée qui n'est pas une source npm à version exacte, ou null. */
export function motifSpecification(e: unknown): string | null {
  const s = sourceDe(e as EntreeSettings);
  if (typeof s !== "string") return `SPECIFICATION : entrée sans source ${canonique(e)}`;
  if (!s.startsWith("npm:")) return `SPECIFICATION : source non npm ${JSON.stringify(s)} (git, URL ou chemin : refusés)`;
  const corps = s.slice(4);
  const at = corps.lastIndexOf("@");
  if (at <= 0) return `SPECIFICATION : version absente ${JSON.stringify(s)}`;
  const [nom, version] = [corps.slice(0, at), corps.slice(at + 1)];
  if (!RE_NOM_NPM.test(nom)) return `SPECIFICATION : nom invalide ${JSON.stringify(s)}`;
  if (!RE_VERSION_EXACTE.test(version)) return `SPECIFICATION : version non exacte ${JSON.stringify(s)} (plage, étiquette ou préversion)`;
  return null;
}

export function motifsSettings(packages: unknown, decl: Declaration): string[] {
  const m: string[] = [];
  if (!Array.isArray(packages)) return ["SETTINGS : packages absent ou non liste"];
  for (const e of packages) {
    const s = motifSpecification(e);
    if (s) m.push(s);
  }
  const attendus = decl.paquets.map((p) => canonique(p.entree));
  const presents = packages.map(canonique);
  for (const a of attendus) {
    const n = presents.filter((x) => x === a).length;
    if (n !== 1) m.push(`ENSEMBLE : entrée déclarée ${a} présente ${n} fois`);
  }
  for (const p of presents) if (!attendus.includes(p)) m.push(`ENSEMBLE : entrée non déclarée ${p}`);
  return m;
}

// ── Outil : une installation ───────────────────────────────────────────────────────────────────

/** La racine d'un paquet npm installé par pi : `<agentDir>/npm/node_modules/<nom>`. */
export const racinePaquet = (agentDir: string, nom: string): string => join(agentDir, "npm", "node_modules", ...nom.split("/"));

/** Les répertoires de `racine` à `racine/npm/node_modules/<nom>` : chacun doit être un répertoire réel. */
function chaineRacine(agentDir: string, nom: string): string[] {
  const c = [join(agentDir, "npm"), join(agentDir, "npm", "node_modules")];
  const parts = nom.split("/");
  if (parts.length === 2) c.push(join(agentDir, "npm", "node_modules", parts[0]));
  c.push(racinePaquet(agentDir, nom));
  return c;
}

/** Contrôle de racine : répertoires réels, sans lien, la racine résolue sous agentDir résolu. */
export function motifsRacine(agentDir: string, p: PaquetDeclare): string[] {
  for (const d of chaineRacine(agentDir, p.nom)) {
    let s;
    try {
      s = lstatSync(d);
    } catch {
      return [`ABSENT : ${p.nom} : ${d.slice(agentDir.length + 1)} absent`];
    }
    if (s.isSymbolicLink()) return [`RACINE : ${p.nom} : ${d.slice(agentDir.length + 1)} est un lien`];
    if (!s.isDirectory()) return [`RACINE : ${p.nom} : ${d.slice(agentDir.length + 1)} n'est pas un répertoire`];
  }
  const r = racinePaquet(agentDir, p.nom);
  if (realpathSync(r) !== join(realpathSync(agentDir), "npm", "node_modules", ...p.nom.split("/"))) return [`RACINE : ${p.nom} : racine résolue hors de ${join("npm", "node_modules")}`];
  return [];
}

/** Contrôle de nom et de version : package.json installé, lu comme JSON. */
export function motifsNom(racine: string, p: PaquetDeclare): string[] {
  try {
    const pj = JSON.parse(readFileSync(join(racine, "package.json"), "utf8"));
    return pj.name === p.nom ? [] : [`NOM : ${p.nom} : package.json nomme ${JSON.stringify(pj.name)}`];
  } catch {
    return [`NOM : ${p.nom} : package.json illisible`];
  }
}
export function motifsVersion(racine: string, p: PaquetDeclare): string[] {
  try {
    const pj = JSON.parse(readFileSync(join(racine, "package.json"), "utf8"));
    return pj.version === p.version ? [] : [`VERSION : ${p.nom} : version installée ${JSON.stringify(pj.version)} ≠ ${p.version}`];
  } catch {
    return [`VERSION : ${p.nom} : package.json illisible`];
  }
}

/** Inventaire complet de la racine : liens, types, entrées non déclarées, fichiers absents. */
export function motifsInventaire(racine: string, p: PaquetDeclare): string[] {
  const m: string[] = [];
  const declares = new Set(Object.keys(p.fichiers));
  const dossiersDeclares = new Set<string>();
  for (const f of declares) {
    const c = f.split("/");
    for (let i = 1; i < c.length; i++) dossiersDeclares.add(c.slice(0, i).join("/"));
  }
  const vus = new Set<string>();
  const parcourir = (rel: string) => {
    for (const nom of readdirSync(join(racine, rel)).sort()) {
      const r = rel ? `${rel}/${nom}` : nom;
      const s = lstatSync(join(racine, r));
      if (declares.has(r)) vus.add(r);
      if (s.isSymbolicLink()) m.push(`LIEN : ${p.nom} : ${r} est un lien`);
      else if (s.isDirectory()) {
        if (!dossiersDeclares.has(r)) m.push(`NON-DECLARE : ${p.nom} : sous-arbre ${r}/ non déclaré`);
        else parcourir(r);
      } else if (!s.isFile()) m.push(`TYPE : ${p.nom} : ${r} n'est ni fichier ni répertoire`);
      else if (!declares.has(r)) m.push(`NON-DECLARE : ${p.nom} : fichier ${r} non déclaré`);
    }
  };
  parcourir("");
  for (const f of [...declares].sort()) if (!vus.has(f)) m.push(`ABSENT : ${p.nom} : fichier déclaré ${f} absent`);
  return m;
}

/** Empreintes des fichiers déclarés présents en fichiers ordinaires. */
export function motifsEmpreintes(racine: string, p: PaquetDeclare): string[] {
  const m: string[] = [];
  for (const [f, attendu] of Object.entries(p.fichiers)) {
    let s;
    try {
      s = lstatSync(join(racine, f));
    } catch {
      continue;
    }
    if (!s.isFile()) continue;
    if (sha256(readFileSync(join(racine, f))) !== attendu) m.push(`EMPREINTE : ${p.nom} : ${f} différent de son empreinte déclarée`);
  }
  return m;
}

export function motifsPaquet(agentDir: string, p: PaquetDeclare): string[] {
  const r = motifsRacine(agentDir, p);
  if (r.length) return r;
  const racine = racinePaquet(agentDir, p.nom);
  return [...motifsNom(racine, p), ...motifsVersion(racine, p), ...motifsInventaire(racine, p), ...motifsEmpreintes(racine, p)];
}

export function motifsInstallation(agentDir: string, decl: Declaration): string[] {
  return decl.paquets.flatMap((p) => motifsPaquet(agentDir, p));
}

export function lireDeclaration(chemin: string): Declaration {
  return JSON.parse(readFileSync(chemin, "utf8"));
}

