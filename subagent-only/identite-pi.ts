/**
 * O1-4 (lot de solidification, C-e) — identité de l'installation de pi qui charge réellement le runtime.
 *
 * La délégation et l'intégration ne s'ouvrent que si l'installation de pi qui a chargé l'extension est
 * celle de l'identité qualifiée (`PI_IDENTITE_QUALIFIEE`, pi-adapt.ts), entière : chaque paquet, chaque
 * fichier, aucun fichier ni paquet en plus. Rien de déclaré n'est cru : la racine se déduit du script
 * principal du processus (`process.argv[1]`, chemin réel) et doit porter une frame de la pile du
 * chargement de l'extension. Absente, altérée ou non établie : refus, avant tout effet.
 *
 * Mêmes règles que le contrôle de l'instrument (`tests/pi-contrats/identite.ts`, `verifierInstallation`),
 * réécrites ici sans rien importer de `tests/` : transformation déclarée d'esbuild seule admise, paquets
 * optionnels absents seulement s'ils sont exclus de cette plateforme. Synchrone, calculée une fois par
 * processus et par racine.
 */
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

export type Fichiers = Record<string, string>;
export type PaquetIdentite = {
  nom: string;
  version: string;
  archive: { integrity?: string; sha256: string };
  fichiers: Fichiers;
  optionnel_plateforme?: { os?: string[]; cpu?: string[] };
};
export type IdentitePi = { schema: 1; paquet: string; version: string; entree: string; engines: string; paquets: Record<string, PaquetIdentite> };

export type Etablissement =
  | { ok: true; racine: string; version: string; paquets: number; fichiers: number; transformations: string[] }
  | { ok: false; raison: string };

const sha256 = (b: Buffer | string) => createHash("sha256").update(b).digest("hex");

/** Identité épinglée : fichier du dépôt, empreinte exacte, version liée à `PI_VERSION_QUALIFIEE`. */
export function lireIdentiteEpinglee(chemin: string, sha256Attendue: string, versionQualifiee: string): IdentitePi {
  if (!existsSync(chemin)) throw new Error(`identité qualifiée absente : ${chemin}`);
  const octets = readFileSync(chemin);
  const h = sha256(octets);
  if (h !== sha256Attendue) throw new Error(`identité qualifiée altérée : ${h} ≠ ${sha256Attendue}`);
  const id = JSON.parse(octets.toString("utf8")) as IdentitePi;
  if (id.version !== versionQualifiee) throw new Error(`identité ${id.version} ≠ version qualifiée ${versionQualifiee}`);
  return id;
}

/** Chemin de fichier d'une frame de pile (`file://…`, ou chemin absolu), ou null. */
function fichierDeFrame(ligne: string): string | null {
  const m = ligne.match(/(file:\/\/[^\s)]+?|\/[^\s():]+?)(?::\d+)?(?::\d+)?\)?$/);
  if (!m) return null;
  try {
    return m[1].startsWith("file://") ? fileURLToPath(m[1]) : m[1];
  } catch {
    return null;
  }
}

/**
 * Racine de l'installation qui charge réellement le runtime : ancêtre du script principal dont le
 * package.json nomme le paquet, et qui contient au moins une frame de la pile du chargement.
 */
export function racineDuChargeur(argv1: string | undefined, pile: string, paquet: string): { racine: string } | { raison: string } {
  if (!argv1) return { raison: "script principal du processus inconnu" };
  let reel: string;
  try {
    reel = realpathSync(argv1);
  } catch {
    return { raison: `script principal introuvable : ${argv1}` };
  }
  let d = dirname(reel);
  for (;;) {
    try {
      const pj = JSON.parse(readFileSync(join(d, "package.json"), "utf8"));
      if (pj?.name === paquet) break;
    } catch {
      // pas de package.json lisible ici
    }
    const parent = dirname(d);
    if (parent === d) return { raison: `le script principal ${reel} n'appartient à aucun paquet ${paquet}` };
    d = parent;
  }
  const racine = realpathSync(d);
  const frames = pile.split("\n").map(fichierDeFrame).filter((f): f is string => f !== null);
  const dedans = frames.some((f) => {
    let r = f;
    try {
      r = realpathSync(f);
    } catch {
      // frame d'un fichier transformé ou disparu : chemin tel quel
    }
    return r.startsWith(racine + sep);
  });
  if (!dedans) return { raison: `aucune frame du chargement dans ${racine} : chargeur réel non établi` };
  return { racine };
}

const PLATEFORME = { os: process.platform, cpu: process.arch };
function exclu(p: { os?: string[]; cpu?: string[] }): boolean {
  const refuse = (liste: string[] | undefined, v: string) => {
    if (!liste) return false;
    const neg = liste.filter((x) => x.startsWith("!")).map((x) => x.slice(1));
    const pos = liste.filter((x) => !x.startsWith("!"));
    if (neg.includes(v)) return true;
    return pos.length > 0 && !pos.includes(v);
  };
  return refuse(p.os, PLATEFORME.os) || refuse(p.cpu, PLATEFORME.cpu);
}

function paquetsPresents(racine: string): { paquets: string[]; autres: string[] } {
  const paquets: string[] = [];
  const autres: string[] = [];
  const parcourir = (base: string) => {
    const nm = join(racine, base, "node_modules");
    if (!existsSync(nm)) return;
    for (const e of readdirSync(nm).sort()) {
      const rel = join(base, "node_modules", e);
      if (e === ".bin" || e === ".package-lock.json") {
        autres.push(rel);
        continue;
      }
      if (e.startsWith("@")) {
        for (const s of readdirSync(join(nm, e)).sort()) {
          paquets.push(join(rel, s));
          parcourir(join(rel, s));
        }
        continue;
      }
      paquets.push(rel);
      parcourir(rel);
    }
  };
  parcourir("");
  return { paquets: paquets.map((p) => p.split(sep).join("/")), autres };
}

/** Transformation déclarée d'esbuild : `esbuild/bin/esbuild` remplacé par le binaire vérifié de la plateforme. */
function transformationEsbuild(id: IdentitePi, racine: string, cle: string, fichier: string, empreinte: string): string | null {
  if (cle !== "node_modules/esbuild" || fichier !== "bin/esbuild") return null;
  const racineReelle = realpathSync(racine);
  for (const [k, p] of Object.entries(id.paquets)) {
    if (!k.startsWith("node_modules/@esbuild/") || !p.optionnel_plateforme || exclu(p.optionnel_plateforme)) continue;
    const attendu = p.fichiers["bin/esbuild"];
    if (!attendu || attendu !== empreinte) continue;
    const dir = join(racine, k);
    const bin = join(dir, "bin", "esbuild");
    try {
      const sd = lstatSync(dir);
      const sb = lstatSync(bin);
      if (!sd.isDirectory() || sd.isSymbolicLink() || !sb.isFile() || sb.isSymbolicLink()) return null;
      const dirReel = realpathSync(dir);
      if (!dirReel.startsWith(racineReelle + sep) || !realpathSync(bin).startsWith(dirReel + sep)) return null;
      if (sha256(readFileSync(bin)) !== attendu) return null;
    } catch {
      return null;
    }
    return `${cle}/${fichier} = ${k}/bin/esbuild`;
  }
  return null;
}

/** L'installation de `racine` est-elle exactement l'identité ? Premier écart : refus motivé. */
export function verifierIdentitePi(racine: string, id: IdentitePi): Etablissement {
  const ko = (raison: string): Etablissement => ({ ok: false, raison });
  const racineReelle = realpathSync(racine);
  let fichiers = 0;
  const transformations: string[] = [];
  const { paquets: presents, autres } = paquetsPresents(racine);
  for (const k of presents) if (!(k in id.paquets)) return ko(`paquet installé hors identité : ${k}`);
  for (const a of autres) {
    if (!a.endsWith(".bin")) continue;
    const p = join(racine, a);
    for (const l of readdirSync(p)) {
      const lien = join(p, l);
      if (!lstatSync(lien).isSymbolicLink()) return ko(`${a}/${l} n'est pas un lien`);
      let cible: string;
      try {
        cible = realpathSync(lien);
      } catch {
        return ko(`${a}/${l} : lien sans cible`);
      }
      if (!cible.startsWith(racineReelle + sep)) return ko(`${a}/${l} pointe hors de l'installation`);
    }
  }
  for (const [cle, p] of Object.entries(id.paquets)) {
    const dir = cle === "" ? racine : join(racine, cle);
    if (!existsSync(dir)) {
      if (p.optionnel_plateforme && exclu(p.optionnel_plateforme)) continue;
      return ko(p.optionnel_plateforme ? `paquet optionnel ${cle} absent sur une plateforme non exclue` : `paquet requis absent : ${cle}`);
    }
    const sDir = lstatSync(dir);
    let dirReel: string;
    try {
      dirReel = realpathSync(dir);
    } catch {
      return ko(`racine de paquet illisible : ${cle}`);
    }
    if (cle !== "" && (sDir.isSymbolicLink() || !sDir.isDirectory() || !dirReel.startsWith(racineReelle + sep))) return ko(`racine de paquet liée ou hors de l'installation : ${cle}`);
    let pj: any;
    try {
      pj = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    } catch {
      return ko(`${cle || "racine"}/package.json illisible`);
    }
    if (pj.version !== p.version) return ko(`${cle || "racine"} : version ${pj.version} ≠ ${p.version}`);
    for (const [f, attendu] of Object.entries(p.fichiers)) {
      const chemin = join(dir, f);
      let sf;
      try {
        sf = lstatSync(chemin);
      } catch {
        return ko(`fichier requis absent : ${cle ? cle + "/" : ""}${f}`);
      }
      let fReel: string;
      try {
        fReel = realpathSync(chemin);
      } catch {
        return ko(`fichier requis illisible : ${cle ? cle + "/" : ""}${f}`);
      }
      if (sf.isSymbolicLink() || !sf.isFile() || !fReel.startsWith(dirReel + sep)) return ko(`fichier requis lié ou hors de son paquet : ${cle ? cle + "/" : ""}${f}`);
      const h = sha256(readFileSync(chemin));
      fichiers++;
      if (h === attendu) continue;
      const t = transformationEsbuild(id, racine, cle, f, h);
      if (t) {
        transformations.push(t);
        continue;
      }
      return ko(`fichier différent de l'identité : ${cle ? cle + "/" : ""}${f}`);
    }
    const enPlus = (d: string): string | null => {
      for (const e of readdirSync(d)) {
        const c = join(d, e);
        const rel = relative(dir, c).split(sep).join("/");
        if (rel === "node_modules") continue;
        if (lstatSync(c).isDirectory()) {
          const r = enPlus(c);
          if (r) return r;
        } else if (!(rel in p.fichiers)) return `${cle ? cle + "/" : ""}${rel}`;
      }
      return null;
    };
    const plus = enPlus(dir);
    if (plus) return ko(`fichier hors identité : ${plus}`);
  }
  return { ok: true, racine: racineReelle, version: id.version, paquets: Object.keys(id.paquets).length, fichiers, transformations };
}

/**
 * L'installation qui charge réellement le runtime est-elle l'identité qualifiée ? Recalculé à chaque
 * appel : aucun succès antérieur n'est réemployé comme preuve de l'état courant. Toute erreur — identité absente ou altérée, chargeur non établi,
 * écart d'installation — rend `ok: false`, jamais une exception.
 */
export function etablirIdentitePi(o: {
  argv1: string | undefined;
  pile: string;
  paquet: string;
  identite: { chemin: string; sha256: string; version: string };
}): Etablissement {
  let id: IdentitePi;
  try {
    id = lireIdentiteEpinglee(o.identite.chemin, o.identite.sha256, o.identite.version);
  } catch (e) {
    return { ok: false, raison: (e as Error).message };
  }
  const r = racineDuChargeur(o.argv1, o.pile, o.paquet);
  if ("raison" in r) return { ok: false, raison: r.raison };
  let e: Etablissement;
  try {
    e = verifierIdentitePi(r.racine, id);
  } catch (x) {
    e = { ok: false, raison: `installation illisible : ${(x as Error).message}` };
  }
  return e;
}
