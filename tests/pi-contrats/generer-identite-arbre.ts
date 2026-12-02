/**
 * Identité d'une version de pi publiée sans `npm-shrinkwrap.json` (1.0.1 et après), dérivée d'un
 * arbre gelé. DIAGNOSTIC SEULEMENT (lot de solidification, étape D) : aucune version dérivée ici
 * n'est qualifiante.
 *
 *   node tests/pi-contrats/generer-identite-arbre.ts <version> <sortie.json>
 *
 * Le verrou (`pi-<version>.lock.json`) est un package-lock v3 d'un projet enveloppe qui dépend de
 * la seule racine, résolu sans installation ni scripts, en stratégie « shallow » (disposition d'une
 * installation globale : dépendances imbriquées sous la racine). Il est épinglé par son SHA-256.
 * L'archive racine est épinglée par son SHA-256 ; chaque dépendance est vérifiée par l'intégrité
 * SRI du verrou, puis hachée fichier par fichier, comme dans `generer-identite.ts`, qui reste
 * inchangé : son empreinte est portée par les identités 0.86.0 et 0.99.0.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import type { Fichiers, Identite, Paquet } from "./generer-identite.ts";

export const RACINE = "@earendil-works/pi-coding-agent";
export const PREFIXE = `node_modules/${RACINE}`;
export const CHEMIN_GENERATEUR = "tests/pi-contrats/generer-identite-arbre.ts";

/** Archive racine (SHA-256) et verrou (chemin relatif au dépôt, SHA-256), par version. */
export const ARBRES_EPINGLES: Record<string, { racine: string; verrou: { chemin: string; sha256: string } }> = {
  "1.7.0": {
    racine: "cb031ff39b75d042797d748033987dd9c0e567373397172c0b4ed661d0bf4824",
    verrou: { chemin: "tests/pi-contrats/pi-1.7.0.lock.json", sha256: "13238d4552f764dfc721c0cd6208ce2cc7a26867943af5f40cbc3ebaad859408" },
  },
};

export type IdentiteArbre = Identite & { verrou: { chemin: string; sha256: string } };

const sha256 = (b: Buffer | string) => createHash("sha256").update(b).digest("hex");
const sri = (b: Buffer, algo: string) => `${algo}-${createHash(algo).update(b).digest("base64")}`;

function fichiersDe(racine: string): Fichiers {
  const sortie: Fichiers = {};
  const marcher = (d: string) => {
    for (const nom of readdirSync(d).sort()) {
      const p = join(d, nom);
      const st = lstatSync(p);
      if (st.isSymbolicLink()) throw new Error(`lien symbolique dans une archive : ${relative(racine, p)}`);
      if (st.isDirectory()) marcher(p);
      else if (st.isFile()) sortie[relative(racine, p)] = sha256(readFileSync(p));
      else throw new Error(`entrée ni fichier ni dossier : ${relative(racine, p)}`);
    }
  };
  marcher(racine);
  return sortie;
}

function archive(spec: string, travail: string): Buffer {
  const d = mkdtempSync(join(travail, "pack-"));
  const sortie = execFileSync("npm", ["pack", spec, "--silent", "--pack-destination", d], { encoding: "utf8" }).trim().split("\n").pop()!;
  const f = join(d, sortie);
  if (!existsSync(f)) throw new Error(`archive absente pour ${spec}`);
  return readFileSync(f);
}

function extraire(tgz: Buffer, travail: string): string {
  const d = mkdtempSync(join(travail, "x-"));
  const f = join(d, "a.tgz");
  writeFileSync(f, tgz);
  mkdirSync(join(d, "x"));
  execFileSync("tar", ["-xzf", f, "-C", join(d, "x")], { stdio: ["ignore", "ignore", "ignore"] });
  const racines = readdirSync(join(d, "x"));
  if (racines.length !== 1) throw new Error(`archive à racines multiples : ${racines.join(", ")}`);
  return join(d, "x", racines[0]);
}

/** Lit le verrou épinglé et refuse s'il diffère de son empreinte ou sort de l'arbre de la racine. */
export function lireVerrou(version: string, depot: string): { verrou: any; sha256: string; chemin: string } {
  const e = ARBRES_EPINGLES[version];
  if (!e) throw new Error(`aucun arbre épinglé pour ${version}`);
  const octets = readFileSync(join(depot, e.verrou.chemin));
  const h = sha256(octets);
  if (h !== e.verrou.sha256) throw new Error(`verrou ${version} : empreinte ${h} ≠ ${e.verrou.sha256}`);
  const verrou = JSON.parse(octets.toString("utf8"));
  if (verrou.lockfileVersion !== 3) throw new Error(`verrou ${version} : lockfileVersion ${verrou.lockfileVersion} ≠ 3`);
  const r = verrou.packages?.[PREFIXE];
  if (!r || r.version !== version) throw new Error(`verrou ${version} : racine ${PREFIXE} absente ou d'une autre version`);
  for (const cle of Object.keys(verrou.packages)) {
    if (cle === "" || cle === PREFIXE) continue;
    if (!cle.startsWith(`${PREFIXE}/node_modules/`)) throw new Error(`verrou ${version} : entrée hors de l'arbre de la racine : ${cle}`);
  }
  return { verrou, sha256: h, chemin: e.verrou.chemin };
}

export function genererArbre(version: string, depot: string, cheminGenerateur: string): IdentiteArbre {
  const e = ARBRES_EPINGLES[version];
  if (!e) throw new Error(`aucun arbre épinglé pour ${version}`);
  const { verrou, sha256: shaVerrou, chemin: cheminVerrou } = lireVerrou(version, depot);
  const travail = mkdtempSync(join(tmpdir(), "generer-identite-arbre-"));
  try {
    const racineSpec = `${RACINE}@${version}`;
    const tgzRacine = archive(racineSpec, travail);
    const shaRacine = sha256(tgzRacine);
    if (shaRacine !== e.racine) throw new Error(`${racineSpec} : empreinte ${shaRacine} ≠ ${e.racine}`);
    const integriteRacine = verrou.packages[PREFIXE].integrity;
    if (integriteRacine && sri(tgzRacine, String(integriteRacine).split("-")[0]) !== integriteRacine) throw new Error(`${racineSpec} : intégrité du verrou différente`);
    const racine = extraire(tgzRacine, travail);
    const pj = JSON.parse(readFileSync(join(racine, "package.json"), "utf8"));
    if (existsSync(join(racine, "npm-shrinkwrap.json"))) throw new Error(`${racineSpec} porte un shrinkwrap : utiliser generer-identite.ts`);
    const paquets: Record<string, Paquet> = {
      "": { nom: pj.name, version: pj.version, archive: { ...(integriteRacine ? { integrity: integriteRacine } : {}), sha256: shaRacine }, fichiers: fichiersDe(racine) },
    };
    for (const [cleVerrou, x] of Object.entries<any>(verrou.packages)) {
      if (cleVerrou === "" || cleVerrou === PREFIXE) continue;
      if (x.dev) throw new Error(`${cleVerrou} : entrée de développement dans le verrou`);
      if (x.link) throw new Error(`${cleVerrou} : lien dans le verrou`);
      if (!x.integrity) throw new Error(`${cleVerrou} : intégrité absente du verrou`);
      const cle = cleVerrou.slice(PREFIXE.length + 1);
      const nom = x.name ?? cle.slice(cle.lastIndexOf("node_modules/") + "node_modules/".length);
      const spec = `${nom}@${x.version}`;
      const tgz = archive(spec, travail);
      const algo = String(x.integrity).split("-")[0];
      if (sri(tgz, algo) !== x.integrity) throw new Error(`${spec} : intégrité différente du verrou`);
      const p: Paquet = { nom, version: x.version, archive: { integrity: x.integrity, sha256: sha256(tgz) }, fichiers: fichiersDe(extraire(tgz, travail)) };
      if (x.optional && (x.os || x.cpu)) p.optionnel_plateforme = { ...(x.os ? { os: x.os } : {}), ...(x.cpu ? { cpu: x.cpu } : {}) };
      paquets[cle] = p;
    }
    return {
      schema: 1,
      paquet: pj.name,
      version: pj.version,
      entree: pj.bin?.pi,
      engines: pj.engines?.node,
      generateur: { chemin: CHEMIN_GENERATEUR, sha256: sha256(readFileSync(cheminGenerateur)) },
      paquets,
      verrou: { chemin: cheminVerrou, sha256: shaVerrou },
    };
  } finally {
    rmSync(travail, { recursive: true, force: true });
  }
}

if (import.meta.main ?? process.argv[1] === new URL(import.meta.url).pathname) {
  const [version, sortie] = process.argv.slice(2);
  if (!version || !sortie) {
    console.error("usage : generer-identite-arbre.ts <version> <sortie.json>");
    process.exit(2);
  }
  const ici = new URL(import.meta.url).pathname;
  const id = genererArbre(version, join(ici, "..", "..", ".."), ici);
  writeFileSync(sortie, JSON.stringify(id, null, 0) + "\n");
  const n = Object.values(id.paquets).reduce((a, p) => a + Object.keys(p.fichiers).length, 0);
  console.log(`${id.paquet}@${id.version} (arbre gelé, NON QUALIFIANT) : ${Object.keys(id.paquets).length} paquets, ${n} fichiers`);
}
