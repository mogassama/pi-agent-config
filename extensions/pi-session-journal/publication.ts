/**
 * publication — le commit dédié de `.agents/memory/`, examiné puis autorisé par Mo (phase 4, plan v2).
 *
 * Deux temps, jamais déclenchés par pi :
 *
 *   examiner   montre ce qui serait committé — dépôt, worktree, branche, parent attendu, chemins
 *              déduits du diff effectif, octets, blobs, modes, diff, index, crochets et attributs
 *              applicables — et calcule l'EMPREINTE D'AUTORISATION. N'écrit rien dans l'arbre.
 *   publier    reçoit cette empreinte. Elle vaut autorisation de ce contenu exact, dans ce dépôt, ce
 *              worktree, cette branche, sur ce parent, avec ces crochets et ces attributs : tout écart
 *              la change, et la publication est refusée.
 *
 * L'ordre des contrôles est celui de l'adjudication : avant d'appliquer, avant de committer, après
 * l'indexation (chemins, blobs, modes), après le commit. Premier écart : arrêt, preuves conservées,
 * retour arrière DÉCRIT et jamais exécuté. Les crochets s'exécutent (jamais `--no-verify`).
 *
 * La fenêtre exclusive (pi arrêté, aucune opération git concurrente) relève de Mo ; les contrôles de
 * run et d'intégration restent actifs ici, et un run détecté avant le commit arrête tout.
 */

import { closeSync, constants, existsSync, fchmodSync, mkdirSync, openSync, readdirSync, readFileSync, statSync, writeFileSync, writeSync } from "node:fs";
import { join } from "node:path";

import { destinationDansArbre } from "../../subagent-only/destinations.ts";

import {
  type Contexte,
  dernierBrouillon,
  diffUnifie,
  DOSSIER_MEMOIRE,
  type Git,
  gitReel,
  MESSAGE_COMMIT,
  type MetaBrouillon,
  prendreVerrou,
  releverContexte,
  runOuvert,
  sha256,
} from "./memoire.ts";

export const MODE_FICHIER = "100644";

export interface CheminAutorise {
  chemin: string;
  /** Présent au commit de base : à restaurer en cas d'échec. Absent : un ajout, à mettre à l'écart. */
  preexistant: boolean;
  octets: number;
  sha256: string;
  blob: string;
  mode: string;
}

/**
 * Les crochets que la séquence de publication exécute (`git add`, `git commit`). Chacun peut changer
 * ce qui est committé, ou committer autre chose : un crochet de la séquence n'est admis que QUALIFIÉ,
 * c'est-à-dire d'empreinte égale à l'empreinte ADJUGÉE du crochet du même nom (CROCHETS_ADJUGES). Sinon
 * l'examen refuse, avant toute application : le contenu exact ne serait pas garanti.
 */
export const CROCHETS_DE_LA_SEQUENCE = [
  "pre-commit",
  "prepare-commit-msg",
  "commit-msg",
  "post-commit",
  "post-index-change",
  "reference-transaction",
] as const;

/** Attributs qui transforment les octets à l'indexation : refusés sur un chemin publié. */
const ATTRIBUTS_TRANSFORMANTS = ["filter", "ident", "working-tree-encoding"] as const;

/**
 * Les empreintes adjugées des crochets qualifiés : celles de `git-hooks/` relevées et adjugées depuis C2
 * de la phase 3 (recettes R et P4 : sha_crochet). La qualification ne lit aucune copie locale, qu'un
 * fichier modifié ou une autre racine (PI_CODING_AGENT_DIR) pourrait rendre conforme à tort. Un
 * changement de ces crochets passe par un lot adjugé qui met cette table à jour.
 */
export const CROCHETS_ADJUGES: Readonly<Record<string, string>> = {
  "commit-msg": "dbe0403f75c1f8ff3d22fd23dc287cc55547ad696fb0aadf1431c9260a46b7e7",
  "pre-commit": "3b99bb2a2bd13910c5f7d6a4a380bf789de65dea478eb2aa8da5d4af889b0d03",
  "pre-push": "79e2366298dc6e900f865020bf7c143cb6e9ba16500f5046760fb9b607dd3ecc",
  "reference-transaction": "d06aaa9f2a6f605d00fa4c2092e43b2c5d5b845a7b1223978ac50e0d66fba15f",
};

export interface Crochet {
  nom: string;
  sha256: string;
  /** Exécuté par la séquence de publication. */
  sequence: boolean;
  /** Empreinte égale à l'empreinte adjugée du crochet du même nom. */
  qualifie: boolean;
}

export interface ObjetAutorise {
  version: 2;
  depot: string;
  worktree: string;
  branche: string;
  parent: string;
  brouillon: number;
  chemins: CheminAutorise[];
  crochets: Crochet[];
  attributs: string;
  /** SHA-256 du diff présenté à Mo, recalculé depuis le parent et les octets autorisés. */
  diff: string;
}

export type ResultatExamen =
  | { ok: true; empreinte: string; objet: ObjetAutorise; rapport: string; cx: Contexte; dir: string; meta: MetaBrouillon }
  | { ok: false; raison: string };

/**
 * Les crochets applicables, qualifiés contre les empreintes adjugées. Si git ne permet pas de lire où
 * sont les crochets, ou si leur répertoire est illisible, l'examen échoue : aucun crochet ne doit
 * passer pour absent faute d'avoir été lu.
 */
function crochetsApplicables(cx: Contexte, git: Git): { ok: true; crochets: Crochet[] } | { ok: false; raison: string } {
  const r = git(["rev-parse", "--git-path", "hooks"], cx.racine);
  if (r.code !== 0 || !r.out.trim()) return { ok: false, raison: "chemin des crochets illisible : contenu du commit non garanti" };
  const brut = r.out.trim();
  const dir = brut.startsWith("/") ? brut : join(cx.racine, brut);
  if (!existsSync(dir)) return { ok: true, crochets: [] };
  let noms: string[];
  try {
    noms = readdirSync(dir).sort();
  } catch {
    return { ok: false, raison: "répertoire des crochets illisible : contenu du commit non garanti" };
  }
  const out: Crochet[] = [];
  const qualifier = (nom: string, s: string): Crochet => {
    const sequence = (CROCHETS_DE_LA_SEQUENCE as readonly string[]).includes(nom);
    return { nom, sha256: s, sequence, qualifie: Object.hasOwn(CROCHETS_ADJUGES, nom) && CROCHETS_ADJUGES[nom] === s };
  };
  for (const nom of noms) {
    if (nom.endsWith(".sample")) continue;
    const p = join(dir, nom);
    try {
      const st = statSync(p);
      if (!st.isFile() || (st.mode & 0o111) === 0) continue;
      out.push(qualifier(nom, sha256(readFileSync(p))));
    } catch {
      out.push(qualifier(nom, "illisible"));
    }
  }
  return { ok: true, crochets: out };
}

function blobDe(fichier: string, cx: Contexte, git: Git): string | null {
  // `--no-filters` : l'identité des octets tels qu'ils sont, sans conversion. Si git convertit à
  // l'indexation, le blob indexé différera de celui-ci et la publication s'arrêtera avant le commit.
  const r = git(["hash-object", "--no-filters", "--", fichier], cx.racine);
  return r.code === 0 ? r.out.trim() : null;
}

function aLaBase(cx: Contexte, chemin: string, git: Git): string | null {
  const r = git(["cat-file", "blob", `${cx.head}:${chemin}`], cx.racine);
  return r.code === 0 ? r.out : null;
}

/**
 * L'objet autorisé, recalculé à l'identique par `examiner` et par `publier`.
 *
 * Les chemins sont déduits du diff EFFECTIF : un fichier du brouillon identique au commit de base
 * n'en fait pas partie, même si le brouillon le liste.
 */
export function examiner(cwd: string, git: Git = gitReel): ResultatExamen {
  const rc = releverContexte(cwd, git);
  if (!rc.ok) return { ok: false, raison: rc.raison };
  const cx = rc.contexte;
  const d = dernierBrouillon(cx.dossier);
  if (!d) return { ok: false, raison: "aucun brouillon pour ce worktree et cette branche" };
  if (existsSync(join(d.dir, "publie.json"))) return { ok: false, raison: `brouillon ${d.version} déjà publié` };
  if (d.meta.branche !== cx.branche) return { ok: false, raison: "branche du brouillon différente de la branche courante" };
  if (d.meta.base !== cx.head) {
    return { ok: false, raison: `brouillon ${d.version} périmé : préparé sur ${d.meta.base.slice(0, 12)}, HEAD est ${cx.head.slice(0, 12)}` };
  }
  const chemins: CheminAutorise[] = [];
  const diffs: string[] = [];
  for (const f of d.meta.chemins) {
    if (!f.chemin.startsWith(`${DOSSIER_MEMOIRE}/`) || f.chemin.includes("..")) {
      return { ok: false, raison: `chemin hors périmètre dans le brouillon : ${f.chemin}` };
    }
    const nom = f.chemin.slice(DOSSIER_MEMOIRE.length + 1);
    const src = join(d.dir, nom);
    if (!existsSync(src)) return { ok: false, raison: `fichier du brouillon absent : ${nom}` };
    const contenu = readFileSync(src);
    if (sha256(contenu) !== f.sha256) return { ok: false, raison: `fichier du brouillon modifié depuis sa préparation : ${nom}` };
    if (contenu.includes(0x0d)) return { ok: false, raison: `retour chariot dans ${nom} : une conversion de fins de ligne pourrait changer les octets` };
    const base = aLaBase(cx, f.chemin, git);
    if (base !== null && Buffer.from(base, "utf-8").equals(contenu)) continue;
    const blob = blobDe(src, cx, git);
    if (!blob) return { ok: false, raison: `empreinte git illisible : ${nom}` };
    const dest = destinationDansArbre(cx.racine, f.chemin);
    if (!dest.ok) return { ok: false, raison: `destination non sûre : ${dest.raison}` };
    chemins.push({ chemin: f.chemin, preexistant: base !== null, octets: contenu.length, sha256: sha256(contenu), blob, mode: MODE_FICHIER });
    // Le diff présenté est calculé ici, depuis le parent et les octets mêmes qui entrent dans l'empreinte.
    diffs.push(diffUnifie(f.chemin, base, contenu.toString("utf-8")));
  }
  if (chemins.length === 0) return { ok: false, raison: "rien à publier : le brouillon est identique au commit de base" };
  const diff = diffs.join("");
  // Code 1 : aucune clé hook.* ; tout autre code que 0 ou 1 : configuration illisible, l'examen échoue.
  const hookCfg = git(["config", "--name-only", "--get-regexp", "^hook\\."], cx.racine);
  if (hookCfg.code !== 0 && hookCfg.code !== 1) {
    return { ok: false, raison: "configuration des crochets illisible (git config) : contenu du commit non garanti" };
  }
  if (hookCfg.code === 0 && hookCfg.out.trim()) {
    return { ok: false, raison: "crochets déclarés par configuration (hook.*) : non qualifiables, contenu du commit non garanti" };
  }
  const lus = crochetsApplicables(cx, git);
  if (!lus.ok) return { ok: false, raison: lus.raison };
  const crochets = lus.crochets;
  const nonQualifies = crochets.filter((h) => h.sequence && !h.qualifie).map((h) => h.nom);
  if (nonQualifies.length > 0) {
    return {
      ok: false,
      raison: `crochet(s) non qualifié(s) exécuté(s) par la publication : ${nonQualifies.join(", ")} — contenu du commit non garanti, rien n'est appliqué`,
    };
  }
  const attr = git(["check-attr", "-a", "--", ...chemins.map((c) => c.chemin)], cx.racine);
  if (attr.code !== 0) return { ok: false, raison: "attributs git illisibles" };
  for (const l of attr.out.split("\n")) {
    const m = /^(.*): ([^:]+): (.*)$/.exec(l);
    if (m && (ATTRIBUTS_TRANSFORMANTS as readonly string[]).includes(m[2]) && m[3] !== "unspecified" && m[3] !== "unset") {
      return { ok: false, raison: `attribut ${m[2]}=${m[3]} sur ${m[1]} : les octets seraient transformés à l'indexation` };
    }
  }
  const objet: ObjetAutorise = {
    version: 2,
    depot: cx.racine,
    worktree: cx.gitDir,
    branche: cx.branche,
    parent: cx.head,
    brouillon: d.version,
    chemins,
    crochets,
    attributs: attr.out,
    diff: sha256(diff),
  };
  const empreinte = sha256(JSON.stringify(objet));
  const status = git(["status", "--porcelain=v1", "--untracked-files=all"], cx.racine);
  const runs = runOuvert(cx, git);
  const R: string[] = [];
  R.push("examen de la publication de .agents/memory — rien n'est écrit par cet examen", "");
  R.push(`dépôt      ${objet.depot}`, `worktree   ${objet.worktree}`, `branche    ${objet.branche}`, `parent     ${objet.parent}`, `brouillon  ${d.version} (${d.meta.declencheur}, ${d.meta.prepareLe})`, "");
  R.push("chemins à committer (déduits du diff effectif) :");
  for (const c of chemins) R.push(`  ${c.mode} ${c.blob} ${c.sha256.slice(0, 16)} ${String(c.octets).padStart(6)} o  ${c.chemin}  [${c.preexistant ? "modifié" : "ajouté"}]`);
  R.push("", "crochets applicables (ceux de la séquence s'exécuteront ; qualifié = empreinte adjugée) :");
  if (objet.crochets.length === 0) R.push("  aucun");
  for (const h of objet.crochets) R.push(`  ${h.nom}  ${h.sha256.slice(0, 16)}  ${h.sequence ? (h.qualifie ? "séquence, qualifié" : "séquence, NON QUALIFIÉ") : "hors séquence"}`);
  R.push("", "attributs git applicables :", ...(objet.attributs.trim() ? objet.attributs.trim().split("\n").map((l) => `  ${l}`) : ["  aucun"]));
  R.push("", `index et arbre actuels (${status.code === 0 ? "status" : "status illisible"}) :`);
  R.push(...(status.out.trim() ? status.out.trimEnd().split("\n").map((l) => `  ${l}`) : ["  propres"]));
  R.push("", `run ouvert : ${runs.length ? runs.join(" ; ") : "aucun détecté"}`);
  if (Object.keys(d.meta.omissions).length) R.push(`omissions du filtre : ${JSON.stringify(d.meta.omissions)}`);
  R.push("", `diff (recalculé depuis le parent et les octets autorisés, SHA-256 ${objet.diff}) :`, diff, "");
  R.push("conditions de publication : pi arrêté, aucune opération git concurrente dans ce dépôt (fenêtre exclusive de Mo).");
  R.push(`empreinte d'autorisation : ${empreinte}`);
  R.push(`pour autoriser ce contenu exact : bin/publier-memoire publier <dépôt> ${empreinte}`);
  return { ok: true, empreinte, objet, rapport: R.join("\n"), cx, dir: d.dir, meta: d.meta };
}

// ---------------------------------------------------------------------------- publier

export type Etape =
  | "avant-application"
  | "apres-application"
  | "apres-indexation"
  | "avant-commit"
  | "apres-commit";

export interface ResultatPublication {
  ok: boolean;
  etapes: string[];
  arret?: { etape: Etape | "empreinte" | "contexte"; motif: string };
  commit?: string;
  preuves?: string;
  retourArriere?: string[];
}

function lignes(s: string): string[] {
  return s.split("\n").map((l) => l.replace(/\r$/, "")).filter((l) => l.length > 0);
}

function indexHorsPerimetre(cx: Contexte, chemins: Set<string>, git: Git): string | null {
  const r = git(["ls-files", "-s", "-z"], cx.racine);
  if (r.code !== 0) return null;
  const garde = r.out.split("\0").filter((l) => l && !chemins.has(l.slice(l.indexOf("\t") + 1)));
  return sha256(garde.join("\0"));
}

function statusHors(cx: Contexte, chemins: Set<string>, git: Git): { lisible: boolean; hors: string[]; tout: string } {
  const r = git(["status", "--porcelain=v1", "--untracked-files=all", "-z"], cx.racine);
  if (r.code !== 0) return { lisible: false, hors: [], tout: r.err };
  const entrees = r.out.split("\0").filter(Boolean);
  const hors = entrees.filter((e) => !chemins.has(e.slice(3)));
  return { lisible: true, hors, tout: entrees.join("\n") };
}

/**
 * `crochetDeTest` n'existe que pour les épreuves : il simule un geste concurrent entre deux étapes.
 * La production ne le passe jamais.
 */
export function publier(
  cwd: string,
  empreinte: string,
  git: Git = gitReel,
  crochetDeTest?: (etape: Etape, cx: Contexte) => void,
): ResultatPublication {
  const etapes: string[] = [];
  const ex = examiner(cwd, git);
  if (!ex.ok) return { ok: false, etapes, arret: { etape: "contexte", motif: ex.raison } };
  if (!/^[0-9a-f]{64}$/.test(empreinte) || ex.empreinte !== empreinte) {
    return {
      ok: false,
      etapes,
      arret: { etape: "empreinte", motif: "l'empreinte donnée n'est pas celle du contenu examinable maintenant : réexaminer" },
    };
  }
  etapes.push("empreinte conforme");
  const { cx, objet, dir } = ex;
  const attendus = new Set(objet.chemins.map((c) => c.chemin));
  const attendusTries = [...attendus].sort();

  const verrou = prendreVerrou(cx.dossier, "publication");
  if (!verrou.ok) return { ok: false, etapes, arret: { etape: "avant-application", motif: "verrou du contexte tenu" } };

  const preuves = join(dir, "echecs", new Date().toISOString().replace(/[:.]/g, "-"));
  let commit: string | undefined;
  const arreter = (etape: Etape, motif: string, extra: Record<string, string> = {}): ResultatPublication => {
    mkdirSync(preuves, { recursive: true });
    const st = git(["status", "--porcelain=v1", "--untracked-files=all"], cx.racine);
    const idx = git(["ls-files", "-s", "--", DOSSIER_MEMOIRE], cx.racine);
    const head = git(["rev-parse", "HEAD"], cx.racine);
    writeFileSync(join(preuves, "arret.txt"), `${etape}\n${motif}\n`);
    writeFileSync(join(preuves, "etapes.txt"), `${etapes.join("\n")}\n`);
    writeFileSync(join(preuves, "status.txt"), st.out);
    writeFileSync(join(preuves, "index-memoire.txt"), idx.out);
    writeFileSync(join(preuves, "head.txt"), head.out);
    for (const [k, v] of Object.entries(extra)) writeFileSync(join(preuves, k), v);
    const retour: string[] = [];
    const avantCommit = etape !== "apres-commit";
    if (avantCommit) {
      retour.push("Aucun commit n'a été créé. Retour arrière décrit, à exécuter seulement sur autorisation de Mo, après conservation des preuves :");
      for (const c of objet.chemins) {
        if (c.preexistant) retour.push(`  préexistant, à restaurer à l'état de base : git restore --source=${objet.parent} --staged --worktree -- ${c.chemin}`);
        else retour.push(`  ajout, à retirer de l'index puis à mettre à l'écart selon l'annexe B : git restore --staged -- ${c.chemin}`);
      }
    } else {
      retour.push(`Un commit a été créé (${commit ?? "inconnu"}) et ne correspond pas au contenu autorisé.`);
      retour.push("Retour arrière par commit de retour (git revert) ou retour de branche, sur décision distincte de Mo. Rien n'est exécuté.");
    }
    writeFileSync(join(preuves, "retour-arriere.txt"), `${retour.join("\n")}\n`);
    verrou.liberer();
    return { ok: false, etapes, arret: { etape, motif }, commit, preuves, retourArriere: retour };
  };

  try {
    // ------------------------------------------------ avant d'appliquer
    crochetDeTest?.("avant-application", cx);
    const brAct = git(["symbolic-ref", "--short", "-q", "HEAD"], cx.racine).out.trim();
    const hdAct = git(["rev-parse", "-q", "--verify", "HEAD^{commit}"], cx.racine).out.trim();
    if (brAct !== objet.branche || hdAct !== objet.parent) return arreter("avant-application", "branche ou HEAD différents de l'objet autorisé");
    const s0 = statusHors(cx, new Set(), git);
    if (!s0.lisible) return arreter("avant-application", "status illisible");
    if (s0.hors.length > 0) return arreter("avant-application", "racine sale : publication refusée, rien n'a été appliqué", { "status-avant.txt": s0.tout });
    const r0 = runOuvert(cx, git);
    if (r0.length) return arreter("avant-application", `run ouvert : ${r0.join(" ; ")}`);
    const idx0 = indexHorsPerimetre(cx, attendus, git);
    if (idx0 === null) return arreter("avant-application", "index illisible");

    // Destinations réelles, vérifiées de nouveau juste avant la première écriture.
    for (const c of objet.chemins) {
      const v = destinationDansArbre(cx.racine, c.chemin);
      if (!v.ok) return arreter("avant-application", `destination non sûre : ${v.raison}`);
    }
    etapes.push("contrôles avant application conformes");

    // ------------------------------------------------ application
    mkdirSync(join(cx.racine, DOSSIER_MEMOIRE), { recursive: true });
    for (const c of objet.chemins) {
      const nom = c.chemin.slice(DOSSIER_MEMOIRE.length + 1);
      const octets = readFileSync(join(dir, nom));
      if (sha256(octets) !== c.sha256) return arreter("avant-application", `brouillon modifié pendant l'opération : ${nom}`);
      // O_NOFOLLOW : un lien posé après la vérification fait échouer l'écriture au lieu de la détourner.
      const fd = openSync(join(cx.racine, c.chemin), constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_NOFOLLOW, 0o644);
      try {
        fchmodSync(fd, 0o644);
        writeSync(fd, octets);
      } finally {
        closeSync(fd);
      }
    }
    etapes.push(`appliqué : ${attendusTries.join(", ")}`);
    crochetDeTest?.("apres-application", cx);

    // ------------------------------------------------ avant de committer
    for (const c of objet.chemins) {
      if (sha256(readFileSync(join(cx.racine, c.chemin))) !== c.sha256) return arreter("avant-commit", `contenu changé sur le chemin ${c.chemin}`);
    }
    const s1 = statusHors(cx, attendus, git);
    if (!s1.lisible || s1.hors.length > 0) return arreter("avant-commit", "entrée hors périmètre apparue avant l'indexation", { "status.txt": s1.tout });
    if (indexHorsPerimetre(cx, attendus, git) !== idx0) return arreter("avant-commit", "index hors périmètre modifié");
    const r1 = runOuvert(cx, git);
    if (r1.length) return arreter("avant-commit", `run ouvert : ${r1.join(" ; ")}`);

    const add = git(["add", "--", ...attendusTries], cx.racine);
    if (add.code !== 0) return arreter("avant-commit", "git add a échoué", { "add.txt": add.err });
    crochetDeTest?.("apres-indexation", cx);

    // ------------------------------------------------ après l'indexation : chemins, blobs, modes
    const cached = git(["diff", "--cached", "--name-only", "-z"], cx.racine);
    const indexes = cached.out.split("\0").filter(Boolean).sort();
    if (cached.code !== 0 || JSON.stringify(indexes) !== JSON.stringify(attendusTries)) {
      return arreter("apres-indexation", "les chemins indexés ne sont pas exactement ceux autorisés", { "indexes.txt": indexes.join("\n") });
    }
    for (const c of objet.chemins) {
      const ls = git(["ls-files", "-s", "--", c.chemin], cx.racine);
      const [mode, blob] = ls.out.trim().split(/\s+/);
      if (mode !== c.mode || blob !== c.blob) {
        return arreter("apres-indexation", `blob ou mode indexé différent pour ${c.chemin} (filtre ou conversion git) : contenu autorisé non garanti`, { "ls-files.txt": ls.out });
      }
    }
    if (indexHorsPerimetre(cx, attendus, git) !== idx0) return arreter("apres-indexation", "index hors périmètre modifié");
    const s2 = statusHors(cx, attendus, git);
    if (!s2.lisible || s2.hors.length > 0) return arreter("apres-indexation", "entrée hors périmètre apparue", { "status.txt": s2.tout });
    const r2 = runOuvert(cx, git);
    if (r2.length) return arreter("avant-commit", `run ouvert avant le commit : ${r2.join(" ; ")}`);
    etapes.push("index contrôlé : chemins, blobs et modes conformes");
    crochetDeTest?.("avant-commit", cx);
    const r3 = runOuvert(cx, git);
    if (r3.length) return arreter("avant-commit", `run ouvert avant le commit : ${r3.join(" ; ")}`);

    // ------------------------------------------------ commit (crochets exécutés)
    const cm = git(["commit", "-q", "-m", MESSAGE_COMMIT], cx.racine);
    if (cm.code !== 0) return arreter("avant-commit", "le commit a échoué (crochet en échec ou refus de git)", { "commit.txt": `${cm.out}\n${cm.err}` });
    commit = git(["rev-parse", "HEAD"], cx.racine).out.trim();
    etapes.push(`commit ${commit}`);
    crochetDeTest?.("apres-commit", cx);

    // ------------------------------------------------ après le commit
    const parent = git(["rev-parse", "HEAD^"], cx.racine).out.trim();
    if (parent !== objet.parent) return arreter("apres-commit", "le parent du commit n'est pas le parent autorisé");
    const dt = git(["diff-tree", "--no-commit-id", "-r", "--name-only", "-z", "HEAD^", "HEAD"], cx.racine);
    const commites = dt.out.split("\0").filter(Boolean).sort();
    if (JSON.stringify(commites) !== JSON.stringify(attendusTries)) {
      return arreter("apres-commit", "le commit ne porte pas exactement les chemins autorisés", { "commites.txt": commites.join("\n") });
    }
    for (const c of objet.chemins) {
      const lt = git(["ls-tree", "HEAD", "--", c.chemin], cx.racine);
      const [mode, , blob] = lt.out.trim().split(/\s+/);
      if (mode !== c.mode || blob !== c.blob) return arreter("apres-commit", `blob ou mode committé différent pour ${c.chemin}`);
    }
    if (indexHorsPerimetre(cx, attendus, git) !== idx0) return arreter("apres-commit", "index hors périmètre modifié par le commit");
    const s3 = statusHors(cx, new Set(), git);
    if (!s3.lisible || s3.hors.length > 0) return arreter("apres-commit", "arbre non propre après le commit", { "status.txt": s3.tout });
    etapes.push("commit contrôlé : parent, chemins, blobs, modes, index hors périmètre, status");
    writeFileSync(join(dir, "publie.json"), `${JSON.stringify({ commit, empreinte, le: new Date().toISOString() }, null, 2)}\n`);
    verrou.liberer();
    return { ok: true, etapes, commit };
  } catch (e) {
    return arreter(commit ? "apres-commit" : "avant-commit", `erreur inattendue : ${e instanceof Error ? e.message : String(e)}`);
  }
}
