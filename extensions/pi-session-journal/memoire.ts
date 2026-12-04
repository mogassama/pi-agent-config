/**
 * memoire — la mémoire portable d'un dépôt de projet, préparée hors de l'arbre (phase 4, plan v2 adjugé).
 *
 * Trois fichiers versionnés sous `.agents/memory/` : `HANDOFF.md` (état de reprise, régénéré),
 * `DECISIONS.md` (ajout seul) et `LEARNINGS.md` (initialisé, puis manuel). Ce module ne les écrit
 * JAMAIS dans l'arbre. Il prépare un brouillon sous `<git-common-dir>/pi-memory/<contexte>/` ; seul
 * `bin/publier-memoire`, lancé par Mo avec une empreinte qu'il a examinée, applique et committe.
 *
 * Pourquoi hors de l'arbre : `dirtyRoot()` refuse toute ligne de `status`. Un fichier de mémoire
 * écrit pendant un run bloquerait l'intégration. La porte n'est pas touchée ; c'est l'écrivain qui
 * se tient à l'écart.
 *
 * Ce que ce module garantit, et que les tests éprouvent :
 *   - le contexte est propre au worktree ET à la branche : deux contextes ne partagent rien ;
 *   - une préparation prend un verrou exclusif ; un verrou tenu reporte, il n'est jamais forcé ;
 *   - une entrée de DECISIONS a un identifiant stable ; une entrée déjà connue n'est pas reprise ;
 *   - tout champ publiable passe le filtre ; un champ suspect est omis en entier, jamais masqué ;
 *   - HANDOFF ≤ 60 lignes et 6 000 octets ; une entrée de DECISIONS ≤ 500 octets ;
 *   - LEARNINGS n'est proposé qu'une fois, en-tête seul, quand il n'existe pas au commit de base.
 *
 * Ni pi ni l'interface : le câblage est dans `index.ts`, la publication dans `bin/publier-memoire`.
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { isAbsolute, join, relative, sep } from "node:path";

import { scan } from "../pi-secret-gate/rules.ts";
import { analyse, succesReel } from "../../subagent-only/test-command.ts";

// ---------------------------------------------------------------------------- constantes

export const DOSSIER_MEMOIRE = ".agents/memory";
export const FICHIERS = ["HANDOFF.md", "DECISIONS.md", "LEARNINGS.md"] as const;
export type NomFichier = (typeof FICHIERS)[number];

export const HANDOFF_LIGNES_MAX = 60;
export const HANDOFF_OCTETS_MAX = 6_000;
export const ENTREE_OCTETS_MAX = 500;
const OBJECTIF_CARACTERES_MAX = 200;
const FICHIERS_MAX = 25;
const COMMANDES_MAX = 5;

export const EN_TETE_LEARNINGS =
  "# LEARNINGS\n\n" +
  "Apprentissages curatés, courts, relus avant ajout. Ce fichier est tenu à la main : aucun outil ne l'écrit.\n";

export const EN_TETE_DECISIONS =
  "# DECISIONS\n\n" +
  "Journal en ajout seul. Chaque entrée : identifiant, date, décision, raison, commit, source.\n" +
  "Sources admises : intégration attestée, décision émise par Mo, décision confirmée par Mo.\n";

/** Le message fixe du commit dédié. */
export const MESSAGE_COMMIT = "docs(memory): update portable memory";

// ---------------------------------------------------------------------------- git

export interface ResultatGit {
  code: number;
  out: string;
  err: string;
}
export type Git = (args: string[], cwd: string) => ResultatGit;

/** Le seul lanceur git du module. Hors de toute fenêtre de reconstruction. */
export const gitReel: Git = (args, cwd) => {
  try {
    // git-launch: outside-recovery
    const out = execFileSync("git", args, {
      cwd,
      encoding: "utf-8",
      timeout: 30_000,
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 16 * 1024 * 1024,
    });
    return { code: 0, out, err: "" };
  } catch (e) {
    const x = e as { status?: number; stdout?: string; stderr?: string };
    return { code: typeof x.status === "number" ? x.status : 1, out: x.stdout ?? "", err: x.stderr ?? "" };
  }
};

// ---------------------------------------------------------------------------- utilitaires

export const sha256 = (s: string | Buffer): string => createHash("sha256").update(s).digest("hex");

const octets = (s: string): number => Buffer.byteLength(s, "utf-8");

/** Coupe à `max` octets UTF-8 sans jamais couper un caractère multioctet. */
export function couperOctets(s: string, max: number): string {
  if (octets(s) <= max) return s;
  let n = 0;
  let fin = 0;
  for (const c of s) {
    const t = octets(c);
    if (n + t > max) break;
    n += t;
    fin += c.length;
  }
  return s.slice(0, fin);
}

function tronquer(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  if ([...t].length <= max) return t;
  return `${[...t].slice(0, max - 1).join("")}…`;
}

function horodatage(d: Date): string {
  return d.toISOString().replace(/\.\d{3}Z$/, "Z");
}

// ---------------------------------------------------------------------------- filtre

/**
 * Pourquoi un champ ne sera pas publié, ou `null` s'il peut l'être.
 *
 * Appliqué à TOUS les champs publiables : objectif, décision, raison, chemin, commande. La règle est
 * l'omission du champ entier ; un masquage partiel laisserait un fragment exploitable et ferait passer
 * un champ altéré pour fidèle.
 */
export function motifRefus(champ: string): string | null {
  if (scan(champ).length > 0) return "forme de secret";
  // Les placeholders exemptent pi-secret-gate ; ici, une forme de secret reste refusée même si la
  // ligne porte un mot comme « example » : le contexte versionné n'a pas besoin de l'exemple.
  for (const ligne of champ.split(/\r?\n/)) {
    if (/AIza[0-9A-Za-z_-]{35}|\bsk-[A-Za-z0-9_-]{20,}|BEGIN [A-Z ]*PRIVATE KEY|\b(?:AKIA|ASIA)[0-9A-Z]{16}\b|\bgh[pousr]_[A-Za-z0-9]{20,}|\bxox[abposr]-[A-Za-z0-9-]{10,}/.test(ligne)) {
      return "forme de secret";
    }
  }
  if (/(?:api[_-]?key|secret|password|passwd|token|credential|bearer)\s*[:=]\s*\S{6,}/i.test(champ)) {
    return "affectation d'un identifiant";
  }
  if (/\bauthorization\s*:\s*\S+/i.test(champ)) return "en-tête d'autorisation";
  if (/\b[a-z][a-z0-9+.-]*:\/\/\S/i.test(champ)) return "adresse web";
  if (/\bwww\.[a-z0-9-]+\.[a-z]/i.test(champ)) return "adresse web";
  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(champ)) return "adresse électronique";
  if (/(^|[\s"'`=(:,])~\//.test(champ)) return "dossier personnel";
  // Deux segments au moins : `/brief` est une commande, `/Users/x` ou `/tmp/x` un chemin.
  if (/(^|[\s"'`=(:,])\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]/.test(champ)) return "chemin absolu";
  if (/\b[A-Za-z]:\\/.test(champ)) return "chemin absolu";
  if (/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i.test(champ)) return "identifiant de session";
  return null;
}

/** Le champ s'il est publiable, sinon `null`, en comptant l'omission. */
export function filtrer(champ: string, omissions: Record<string, number>): string | null {
  const m = motifRefus(champ);
  if (m === null) return champ;
  omissions[m] = (omissions[m] ?? 0) + 1;
  return null;
}

// ---------------------------------------------------------------------------- contexte

export interface Contexte {
  /** Racine du worktree courant, chemin réel. */
  racine: string;
  /** `git-dir` propre au worktree, chemin réel. */
  gitDir: string;
  /** `git-common-dir`, chemin réel. */
  communDir: string;
  branche: string;
  /** `HEAD` au moment du relevé. */
  head: string;
  cle: string;
  /** `<git-common-dir>/pi-memory/<cle>` */
  dossier: string;
}

export type ResultatContexte = { ok: true; contexte: Contexte } | { ok: false; raison: string };

function reel(p: string): string {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
}

/** La clé d'un contexte : le `git-dir` réel du worktree et le nom de branche. */
export function cleDeContexte(gitDir: string, branche: string): string {
  return sha256(`${gitDir}\0${branche}`).slice(0, 16);
}

export interface ContexteDeTravail {
  racine: string;
  gitDir: string;
  communDir: string;
  branche: string;
  /** `HEAD`, ou "" sur une branche encore sans commit. */
  head: string;
  cle: string;
}

/**
 * Le contexte de travail : worktree et branche, sans exiger de commit. Partagé avec
 * `pi-project-brief`, qui isole son cache sous la même clé (`<git-common-dir>/pi-brief/<cle>`).
 */
export function contexteDeTravail(
  cwd: string,
  git: Git = gitReel,
): { ok: true; contexte: ContexteDeTravail } | { ok: false; raison: string } {
  const top = git(["rev-parse", "--show-toplevel"], cwd);
  if (top.code !== 0) return { ok: false, raison: "pas un dépôt git" };
  const racine = reel(top.out.trim());
  const gd = git(["rev-parse", "--path-format=absolute", "--git-dir"], racine);
  const cd = git(["rev-parse", "--path-format=absolute", "--git-common-dir"], racine);
  if (gd.code !== 0 || cd.code !== 0) return { ok: false, raison: "répertoire git illisible" };
  const br = git(["symbolic-ref", "--short", "-q", "HEAD"], racine);
  const branche = br.code === 0 ? br.out.trim() : "";
  if (!branche) return { ok: false, raison: "aucune branche nommée (HEAD détaché)" };
  const hd = git(["rev-parse", "-q", "--verify", "HEAD^{commit}"], racine);
  const gitDir = reel(gd.out.trim());
  return {
    ok: true,
    contexte: {
      racine,
      gitDir,
      communDir: reel(cd.out.trim()),
      branche,
      head: hd.code === 0 ? hd.out.trim() : "",
      cle: cleDeContexte(gitDir, branche),
    },
  };
}

export function releverContexte(cwd: string, git: Git = gitReel): ResultatContexte {
  const t = contexteDeTravail(cwd, git);
  if (!t.ok) return t;
  if (!t.contexte.head) return { ok: false, raison: "aucun commit de base" };
  return { ok: true, contexte: { ...t.contexte, dossier: join(t.contexte.communDir, "pi-memory", t.contexte.cle) } };
}

// ---------------------------------------------------------------------------- verrou

/**
 * Un verrou exclusif : `mkdir` échoue s'il existe. Jamais forcé : un verrou laissé par une session
 * morte reste là jusqu'au geste de Mo, et la préparation de ce contexte est reportée en le disant.
 */
export function prendreVerrou(dossier: string, qui: string): { ok: true; liberer: () => void } | { ok: false } {
  mkdirSync(dossier, { recursive: true });
  const v = join(dossier, ".verrou");
  try {
    mkdirSync(v);
  } catch {
    return { ok: false };
  }
  try {
    writeFileSync(join(v, "porteur.json"), `${JSON.stringify({ qui, pid: process.pid, depuis: horodatage(new Date()) })}\n`);
  } catch {
    // Le verrou est pris même si sa description ne s'écrit pas.
  }
  let libre = false;
  return {
    ok: true,
    liberer: () => {
      if (libre) return;
      libre = true;
      try {
        // Le verrou est retiré par celui qui l'a pris, jamais par un tiers.
        const p = join(v, "porteur.json");
        if (existsSync(p)) unlinkSync(p);
        rmdirSync(v);
      } catch {
        // rien
      }
    },
  };
}

// ---------------------------------------------------------------------------- session

export interface Proposition {
  texte: string;
  raison: string;
}

export interface FaitsDeSession {
  objectif: string;
  fichiers: string[];
  commandes: string[];
  decisionsMo: Proposition[];
  confirmations: string[];
  propositionsModele: Proposition[];
  /** Chemins écrits hors du dépôt : jamais publiés, comptés comme omissions. */
  horsDepot: number;
}

const MARQUE_DECISION = /^\s*D[ÉE]CISION\s*:\s*(.+?)\s*(?:\|\s*RAISON\s*:\s*(.+?)\s*)?$/i;
const MARQUE_CONFIRME = /^\s*CONFIRM[ÉE]\s*:\s*([0-9a-f]{12})\s*$/i;

function textesDe(content: unknown): string[] {
  if (typeof content === "string") return [content];
  if (!Array.isArray(content)) return [];
  const r: string[] = [];
  for (const b of content as Array<Record<string, unknown>>) {
    if (b && b["type"] === "text" && typeof b["text"] === "string") r.push(b["text"] as string);
  }
  return r;
}

/**
 * Ce que la session établit, tiré des entrées et de rien d'autre.
 *
 * Les commandes : seules celles que `test-command.ts` reconnaît comme exécution réelle et réussie,
 * de portée complète, appariées à leur résultat par `toolCallId`. Dans le doute, rien.
 */
export function faitsDeSession(entrees: unknown[], racine: string): FaitsDeSession {
  let objectif = "";
  const fichiers: string[] = [];
  const appels = new Map<string, string>();
  const commandes: string[] = [];
  const decisionsMo: Proposition[] = [];
  const confirmations: string[] = [];
  const propositionsModele: Proposition[] = [];
  let horsDepot = 0;

  for (const brut of entrees) {
    const e = brut as Record<string, unknown>;
    if (!e || e["type"] !== "message") continue;
    const m = e["message"] as Record<string, unknown> | undefined;
    if (!m) continue;
    const role = m["role"];

    if (role === "user") {
      for (const t of textesDe(m["content"])) {
        const s = t.trim();
        if (s.startsWith("<skill") || s.startsWith("<context")) continue;
        if (!objectif && s) objectif = s;
        for (const ligne of s.split(/\r?\n/)) {
          const d = MARQUE_DECISION.exec(ligne);
          if (d) decisionsMo.push({ texte: d[1], raison: d[2] ?? "" });
          const c = MARQUE_CONFIRME.exec(ligne);
          if (c) confirmations.push(c[1].toLowerCase());
        }
      }
      continue;
    }

    if (role === "assistant" && Array.isArray(m["content"])) {
      for (const b of m["content"] as Array<Record<string, unknown>>) {
        if (b["type"] === "toolCall") {
          const nom = b["name"];
          const args = (b["arguments"] ?? {}) as Record<string, unknown>;
          if ((nom === "write" || nom === "edit") && typeof args["path"] === "string") {
            const rel = cheminRelatif(args["path"] as string, racine);
            if (rel === null) horsDepot++;
            else if (!fichiers.includes(rel)) fichiers.push(rel);
          }
          if (nom === "bash" && typeof args["command"] === "string" && typeof b["id"] === "string") {
            appels.set(b["id"] as string, args["command"] as string);
          }
        }
        if (b["type"] === "text" && typeof b["text"] === "string") {
          for (const ligne of (b["text"] as string).split(/\r?\n/)) {
            const d = MARQUE_DECISION.exec(ligne);
            if (d) propositionsModele.push({ texte: d[1], raison: d[2] ?? "" });
          }
        }
      }
      continue;
    }

    if (role === "toolResult" && typeof m["toolCallId"] === "string") {
      const cmd = appels.get(m["toolCallId"] as string);
      if (!cmd || m["isError"] === true) continue;
      const a = analyse(cmd);
      if (!a || a.portee !== "complete") continue;
      const sortie = textesDe(m["content"]).join("\n");
      if (!succesReel(a.executeur, sortie)) continue;
      if (!commandes.includes(cmd)) commandes.push(cmd);
    }
  }
  return { objectif, fichiers, commandes, decisionsMo, confirmations, propositionsModele, horsDepot };
}

/** Un chemin relatif au dépôt, ou `null` s'il sort du dépôt. Jamais un chemin absolu. */
export function cheminRelatif(p: string, racine: string): string | null {
  const abs = isAbsolute(p) ? p : join(racine, p);
  const rel = relative(racine, abs);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) return null;
  return rel.split(sep).join("/");
}

// ---------------------------------------------------------------------------- intégrations attestées

export interface Integration {
  unite: string;
  commit: string;
  run: string;
}

/**
 * Les lanes intégrées, d'après les registres du run, et seulement celles dont le commit est dans
 * l'histoire de `HEAD` : un registre affirme, git atteste. Les tentatives ouvertes sans commit sont
 * « en attente ».
 */
export function integrations(cx: Contexte, git: Git = gitReel): { attestees: Integration[]; enAttente: string[] } {
  const dir = join(cx.racine, ".pi-subagent-runs");
  const attestees: Integration[] = [];
  const enAttente: string[] = [];
  if (!existsSync(dir)) return { attestees, enAttente };
  let noms: string[];
  try {
    noms = readdirSync(dir).filter((n) => n.endsWith("-integrations.jsonl")).sort();
  } catch {
    return { attestees, enAttente };
  }
  for (const nom of noms) {
    const run = nom.slice(0, -"-integrations.jsonl".length);
    const ouvertes = new Map<string, string>();
    const commits = new Map<string, string>();
    const closes = new Set<string>();
    let lignes: string[];
    try {
      lignes = readFileSync(join(dir, nom), "utf-8").split("\n");
    } catch {
      continue;
    }
    for (const l of lignes) {
      if (!l.trim()) continue;
      let ev: Record<string, unknown>;
      try {
        ev = JSON.parse(l) as Record<string, unknown>;
      } catch {
        continue;
      }
      const id = ev["id"];
      if (typeof id !== "string") continue;
      if (ev["event"] === "ATTEMPT_OPENED" && typeof ev["work_unit"] === "string") ouvertes.set(id, ev["work_unit"] as string);
      if (ev["event"] === "COMMITTED" && typeof ev["commit"] === "string") commits.set(id, ev["commit"] as string);
      if (ev["event"] === "CLOSED" || ev["event"] === "SUPERSEDED") closes.add(id);
    }
    for (const [id, unite] of ouvertes) {
      const c = commits.get(id);
      if (c && /^[0-9a-f]{40,64}$/.test(c)) {
        const anc = git(["merge-base", "--is-ancestor", c, cx.head], cx.racine);
        if (anc.code === 0) attestees.push({ unite, commit: c, run });
      } else if (!closes.has(id)) {
        enAttente.push(unite);
      }
    }
  }
  return { attestees, enAttente };
}

// ---------------------------------------------------------------------------- DECISIONS

export type Source = "intégration attestée" | "émise par Mo" | "confirmée par Mo";

export interface Entree {
  id: string;
  date: string;
  decision: string;
  raison: string;
  commit: string;
  source: Source;
}

export const idEntree = (source: string, commit: string, texte: string): string =>
  sha256(`${source}\0${commit}\0${texte}`).slice(0, 12);

/** Le bloc d'une entrée, borné à 500 octets, en coupant d'abord la raison, puis la décision. */
export function formaterEntree(e: Entree): string {
  const bloc = (d: string, r: string) =>
    `\n## ${e.id} — ${e.date}\n\n- Décision : ${d}\n- Raison : ${r || "(non donnée)"}\n- Commit : ${e.commit.slice(0, 12)}\n- Source : ${e.source}\n`;
  let d = e.decision;
  let r = e.raison;
  if (octets(bloc(d, r)) <= ENTREE_OCTETS_MAX) return bloc(d, r);
  const fixe = octets(bloc("", ""));
  const reste = ENTREE_OCTETS_MAX - fixe;
  const pourD = Math.min(octets(d), Math.max(80, reste - Math.min(octets(r), Math.floor(reste / 3))));
  d = couperOctets(d, pourD);
  r = couperOctets(r, Math.max(0, reste - octets(d)));
  return bloc(d, r);
}

export const idsPresents = (texte: string): Set<string> =>
  new Set([...texte.matchAll(/^## ([0-9a-f]{12}) — /gm)].map((x) => x[1]));

// ---------------------------------------------------------------------------- HANDOFF

export interface EtatHandoff {
  objectif: string | null;
  attestees: Integration[];
  enAttente: string[];
  fichiers: string[];
  commandes: string[];
  branche: string;
  base: string;
  date: string;
  voirAussi: string[];
}

/** HANDOFF borné : 60 lignes et 6 000 octets, les sections longues tronquées en le disant. */
export function formaterHandoff(h: EtatHandoff): string {
  const L: string[] = [];
  L.push("# HANDOFF", "");
  L.push("État de reprise préparé par pi-session-journal et publié par un commit autorisé.");
  L.push("C'est un indice à vérifier contre le dépôt, pas l'état du code.", "");
  L.push("## Objectif", "", h.objectif ?? "(omis par le filtre ou absent)", "");
  L.push("## État", "");
  if (h.attestees.length === 0 && h.enAttente.length === 0) L.push("- Aucune lane relevée.");
  for (const a of h.attestees.slice(0, 8)) L.push(`- Intégrée : ${a.unite} (${a.commit.slice(0, 12)})`);
  for (const u of h.enAttente.slice(0, 5)) L.push(`- En attente : ${u}`);
  L.push("", "## Fichiers touchés", "");
  if (h.fichiers.length === 0) L.push("- Aucun.");
  for (const f of h.fichiers.slice(0, FICHIERS_MAX)) L.push(`- ${f}`);
  if (h.fichiers.length > FICHIERS_MAX) L.push(`- … ${h.fichiers.length - FICHIERS_MAX} autre(s)`);
  L.push("", "## Vérification", "");
  if (h.commandes.length === 0) L.push("- Aucune commande de vérification établie.");
  for (const c of h.commandes.slice(0, COMMANDES_MAX)) L.push(`- \`${c}\``);
  L.push("", "## Base", "", `- Branche : ${h.branche}`, `- Commit : ${h.base.slice(0, 12)}`, `- Préparé le : ${h.date}`);
  if (h.voirAussi.length > 0) L.push("", "## Voir aussi", "", ...h.voirAussi.map((v) => `- ${v}`));
  let texte = `${L.join("\n")}\n`;
  const lignes = texte.split("\n");
  if (lignes.length - 1 > HANDOFF_LIGNES_MAX) {
    texte = `${lignes.slice(0, HANDOFF_LIGNES_MAX - 1).join("\n")}\n… (tronqué)\n`;
  }
  if (octets(texte) > HANDOFF_OCTETS_MAX) {
    const marque = "\n… (tronqué)\n";
    let coupe = couperOctets(texte, HANDOFF_OCTETS_MAX - octets(marque));
    coupe = coupe.slice(0, Math.max(0, coupe.lastIndexOf("\n")));
    texte = `${coupe}${marque}`;
  }
  return texte;
}

// ---------------------------------------------------------------------------- le brouillon

export interface Fichier {
  chemin: string;
  octets: number;
  sha256: string;
}

export interface MetaBrouillon {
  version: number;
  cle: string;
  branche: string;
  base: string;
  racine: string;
  gitDir: string;
  prepareLe: string;
  declencheur: string;
  /** Les fichiers proposés dont le contenu diffère de la base : la liste publiable. */
  chemins: Fichier[];
  omissions: Record<string, number>;
}

export interface Preparation {
  declencheur: "compaction" | "fermeture" | "fin-de-run";
  entrees: unknown[];
  maintenant?: Date;
}

export type ResultatPreparation =
  | { ok: true; etat: "prepare"; version: number; dossier: string; chemins: string[]; propositions: string[] }
  | { ok: true; etat: "sans-changement" }
  | { ok: false; etat: "reporte"; raison: string };

function lireALaBase(cx: Contexte, nom: NomFichier, git: Git): string | null {
  const r = git(["cat-file", "blob", `${cx.head}:${DOSSIER_MEMOIRE}/${nom}`], cx.racine);
  return r.code === 0 ? r.out : null;
}

function lireJsonl<T>(p: string): T[] {
  if (!existsSync(p)) return [];
  const r: T[] = [];
  for (const l of readFileSync(p, "utf-8").split("\n")) {
    if (!l.trim()) continue;
    try {
      r.push(JSON.parse(l) as T);
    } catch {
      // une ligne illisible ne fabrique rien
    }
  }
  return r;
}

function versions(dossier: string): number[] {
  const b = join(dossier, "brouillons");
  if (!existsSync(b)) return [];
  return readdirSync(b)
    .filter((n) => /^\d{4}$/.test(n))
    .map(Number)
    .sort((a, b2) => a - b2);
}

export function dernierBrouillon(dossier: string): { version: number; meta: MetaBrouillon; dir: string } | null {
  const v = versions(dossier);
  for (let i = v.length - 1; i >= 0; i--) {
    const dir = join(dossier, "brouillons", String(v[i]).padStart(4, "0"));
    try {
      const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf-8")) as MetaBrouillon;
      return { version: v[i], meta, dir };
    } catch {
      continue;
    }
  }
  return null;
}

/** Diff unifié minimal, ligne à ligne, pour l'examen par Mo. */
export function diffUnifie(chemin: string, avant: string | null, apres: string): string {
  const a = avant === null ? [] : avant.split("\n");
  const b = apres.split("\n");
  if (a.length && a[a.length - 1] === "") a.pop();
  if (b.length && b[b.length - 1] === "") b.pop();
  // LCS en O(n·m) : les fichiers sont bornés.
  const n = a.length;
  const m = b.length;
  const t: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const lignes: string[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      lignes.push(` ${a[i]}`);
      i++;
      j++;
    } else if (j < m && (i >= n || t[i][j + 1] >= t[i + 1][j])) {
      lignes.push(`+${b[j]}`);
      j++;
    } else {
      lignes.push(`-${a[i]}`);
      i++;
    }
  }
  const tete = avant === null ? `--- /dev/null\n+++ b/${chemin}\n` : `--- a/${chemin}\n+++ b/${chemin}\n`;
  return `${tete}@@ -${n ? 1 : 0},${n} +${m ? 1 : 0},${m} @@\n${lignes.join("\n")}\n`;
}

/**
 * Prépare un brouillon. N'écrit que sous `<git-common-dir>/pi-memory/<cle>/`.
 *
 * Reporte, sans rien écrire, si le verrou est tenu. Ne supprime jamais un brouillon antérieur.
 */
export function preparer(cx: Contexte, p: Preparation, git: Git = gitReel): ResultatPreparation {
  const verrou = prendreVerrou(cx.dossier, `preparation:${p.declencheur}`);
  if (!verrou.ok) return { ok: false, etat: "reporte", raison: "verrou du contexte tenu par une autre opération" };
  try {
    const maintenant = p.maintenant ?? new Date();
    const date = horodatage(maintenant);
    const omissions: Record<string, number> = {};
    writeFileSync(
      join(cx.dossier, "contexte.json"),
      `${JSON.stringify({ cle: cx.cle, branche: cx.branche, gitDir: cx.gitDir, racine: cx.racine }, null, 2)}\n`,
    );

    const s = faitsDeSession(p.entrees, cx.racine);
    if (s.horsDepot > 0) omissions["chemin hors du dépôt"] = s.horsDepot;
    const brutes = integrations(cx, git);
    // Les noms d'unité et de run sont publiés : ils passent le filtre comme tout autre champ.
    const attestees = brutes.attestees.filter(
      (a) => filtrer(a.unite, omissions) !== null && filtrer(a.run, omissions) !== null,
    );
    const enAttente = brutes.enAttente.filter((u) => filtrer(u, omissions) !== null);

    // ---- DECISIONS : la base, plus les entrées en attente que la base ne porte pas encore.
    const baseDecisions = lireALaBase(cx, "DECISIONS.md", git);
    const presents = idsPresents(baseDecisions ?? "");
    const attentePath = join(cx.dossier, "decisions-en-attente.jsonl");
    const propPath = join(cx.dossier, "propositions.jsonl");
    const attente = lireJsonl<Entree>(attentePath);
    const connus = new Set([...presents, ...attente.map((e) => e.id)]);
    const propositions = lireJsonl<Entree>(propPath);
    const nouvelles: Entree[] = [];
    const ajouter = (e: Entree) => {
      if (connus.has(e.id)) return;
      connus.add(e.id);
      nouvelles.push(e);
    };

    for (const a of attestees) {
      const decision = `Lane ${a.unite} intégrée`;
      const raison = `registre d'intégration du run ${a.run}, commit dans l'histoire de la branche`;
      if (filtrer(decision, omissions) === null || filtrer(raison, omissions) === null) continue;
      ajouter({ id: idEntree("intégration attestée", a.commit, decision), date, decision, raison, commit: a.commit, source: "intégration attestée" });
    }
    for (const d of s.decisionsMo) {
      const decision = filtrer(d.texte, omissions);
      if (decision === null) continue;
      const raison = d.raison ? filtrer(d.raison, omissions) : "";
      if (raison === null) continue;
      // L'identifiant ne dépend pas de HEAD : la même décision, relue dans la même session après un
      // commit, reste la même entrée.
      ajouter({ id: idEntree("émise par Mo", "", `${decision}\0${raison}`), date, decision, raison, commit: cx.head, source: "émise par Mo" });
    }
    // Les propositions du modèle : jamais publiées. Elles attendent une confirmation de Mo par identifiant.
    const propIds = new Set(propositions.map((e) => e.id));
    const propNouvelles: Entree[] = [];
    for (const d of s.propositionsModele) {
      const decision = filtrer(d.texte, omissions);
      if (decision === null) continue;
      const raison = d.raison ? filtrer(d.raison, omissions) : "";
      if (raison === null) continue;
      const id = idEntree("proposition", "", `${decision}\0${raison}`);
      if (propIds.has(id)) continue;
      propIds.add(id);
      propNouvelles.push({ id, date, decision, raison, commit: cx.head, source: "confirmée par Mo" });
    }
    const toutesProps = [...propositions, ...propNouvelles];
    for (const c of s.confirmations) {
      const pr = toutesProps.find((x) => x.id === c);
      if (!pr) continue;
      ajouter({ ...pr, id: idEntree("confirmée par Mo", "", `${pr.decision}\0${pr.raison}`), date, commit: cx.head, source: "confirmée par Mo" });
    }
    for (const e of nouvelles) appendFileSync(attentePath, `${JSON.stringify(e)}\n`);
    for (const e of propNouvelles) appendFileSync(propPath, `${JSON.stringify(e)}\n`);

    const enAttenteTotal = [...attente, ...nouvelles].filter((e) => !presents.has(e.id));
    const decisions =
      (baseDecisions ?? EN_TETE_DECISIONS) + enAttenteTotal.map(formaterEntree).join("");

    // ---- HANDOFF
    // Le filtre voit l'objectif ENTIER avant la troncature : une coupe ne doit pas rendre méconnaissable
    // une forme refusée (une adresse coupée à « htt » passerait).
    const objectifEntier = s.objectif ? filtrer(s.objectif, omissions) : null;
    const objectif = objectifEntier === null ? null : tronquer(objectifEntier, OBJECTIF_CARACTERES_MAX);
    const fichiers = s.fichiers.filter((f) => filtrer(f, omissions) !== null);
    const commandes = s.commandes.filter((c) => filtrer(c, omissions) !== null).map((c) => tronquer(c, 160));
    const voirAussi = ["INSTRUCTIONS.md", "ARCHITECTURE.md", "DESIGN.md", "CONVENTIONS.md"].filter((f) =>
      existsSync(join(cx.racine, f)),
    );
    // La branche est publiée dans HANDOFF : elle passe le même filtre que les autres champs.
    const branchePubliee = filtrer(cx.branche, omissions) ?? "(omise par le filtre)";
    const handoff = formaterHandoff({
      objectif,
      attestees,
      enAttente,
      fichiers,
      commandes,
      branche: branchePubliee,
      base: cx.head,
      date,
      voirAussi,
    });

    // ---- LEARNINGS : proposé seulement s'il n'existe pas à la base.
    const baseLearnings = lireALaBase(cx, "LEARNINGS.md", git);
    const proposes: Partial<Record<NomFichier, string>> = { "HANDOFF.md": handoff, "DECISIONS.md": decisions };
    if (baseLearnings === null) proposes["LEARNINGS.md"] = EN_TETE_LEARNINGS;

    // ---- la liste publiable : ce qui diffère de la base, et rien d'autre.
    const differents = FICHIERS.filter((nom) => {
      const pr = proposes[nom];
      if (pr === undefined) return false;
      return lireALaBase(cx, nom, git) !== pr;
    });
    // HANDOFF porte la date : sans autre changement que lui-même et sa date, rien de neuf n'est établi.
    const precedent = dernierBrouillon(cx.dossier);
    if (
      precedent &&
      precedent.meta.base === cx.head &&
      nouvelles.length === 0 &&
      sameSansDate(precedent.dir, handoff) &&
      differents.every((n) => n === "HANDOFF.md" || existsSync(join(precedent.dir, n)))
    ) {
      return { ok: true, etat: "sans-changement" };
    }
    if (differents.length === 0) return { ok: true, etat: "sans-changement" };

    const version = (versions(cx.dossier).at(-1) ?? 0) + 1;
    const dir = join(cx.dossier, "brouillons", String(version).padStart(4, "0"));
    mkdirSync(dir, { recursive: true });
    const chemins: Fichier[] = [];
    let diff = "";
    for (const nom of differents) {
      const contenu = proposes[nom] as string;
      writeFileSync(join(dir, nom), contenu, "utf-8");
      const chemin = `${DOSSIER_MEMOIRE}/${nom}`;
      chemins.push({ chemin, octets: octets(contenu), sha256: sha256(Buffer.from(contenu, "utf-8")) });
      diff += diffUnifie(chemin, lireALaBase(cx, nom, git), contenu);
    }
    writeFileSync(join(dir, "diff.patch"), diff, "utf-8");
    const propsAffichees = toutesProps.filter(
      (x) => !connus.has(idEntree("confirmée par Mo", "", `${x.decision}\0${x.raison}`)),
    );
    writeFileSync(
      join(dir, "PROPOSITIONS.md"),
      "# Propositions du modèle, non publiées\n\nConfirmer par une ligne `CONFIRMÉ : <identifiant>` dans un message de Mo.\n" +
        propsAffichees.map((x) => `\n- ${x.id} — ${x.decision}${x.raison ? ` (raison : ${x.raison})` : ""}`).join("") +
        "\n",
      "utf-8",
    );
    const meta: MetaBrouillon = {
      version,
      cle: cx.cle,
      branche: cx.branche,
      base: cx.head,
      racine: cx.racine,
      gitDir: cx.gitDir,
      prepareLe: date,
      declencheur: p.declencheur,
      chemins,
      omissions,
    };
    writeFileSync(join(dir, "meta.json"), `${JSON.stringify(meta, null, 2)}\n`, "utf-8");
    return {
      ok: true,
      etat: "prepare",
      version,
      dossier: dir,
      chemins: chemins.map((c) => c.chemin),
      propositions: propNouvelles.map((x) => `${x.id} — ${x.decision}`),
    };
  } finally {
    verrou.liberer();
  }
}

function sameSansDate(dir: string, handoff: string): boolean {
  try {
    const ancien = readFileSync(join(dir, "HANDOFF.md"), "utf-8");
    const sans = (t: string) => t.replace(/^- Préparé le : .*$/m, "");
    return sans(ancien) === sans(handoff);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------- signal au démarrage

export type EtatBrouillon =
  | { present: false }
  | { present: true; version: number; base: string; etat: "à jour" | "périmé"; publie: boolean };

export function etatDuBrouillon(cx: Contexte): EtatBrouillon {
  const d = dernierBrouillon(cx.dossier);
  if (!d) return { present: false };
  const publie = existsSync(join(d.dir, "publie.json"));
  return { present: true, version: d.version, base: d.meta.base, etat: d.meta.base === cx.head ? "à jour" : "périmé", publie };
}

// ---------------------------------------------------------------------------- réglage

/** L'écrivain est désactivé par défaut. Seul `projectMemory.enabled === true`, ou la variable de recette, l'active. */
export function ecrivainActif(agentDir: string, env: NodeJS.ProcessEnv = process.env): boolean {
  if (env["PI_PROJECT_MEMORY"] === "1") return true;
  try {
    const s = JSON.parse(readFileSync(join(agentDir, "settings.json"), "utf-8")) as Record<string, unknown>;
    const pm = s["projectMemory"] as Record<string, unknown> | undefined;
    return pm?.["enabled"] === true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------- run ouvert

/**
 * Un run est-il ouvert dans ce dépôt ? Tiré de git et du système de fichiers, jamais d'un champ :
 * un bail présent sous `.pi-subagent-runs/`, un worktree de lane, un contexte d'intégration.
 * Conservateur : un bail périmé compte comme ouvert.
 */
export function runOuvert(cx: Contexte, git: Git = gitReel): string[] {
  const motifs: string[] = [];
  const runs = join(cx.racine, ".pi-subagent-runs");
  try {
    for (const n of readdirSync(runs)) {
      if (n.endsWith(".lease") && lstatSync(join(runs, n)).isDirectory()) motifs.push(`bail de run présent (${n})`);
    }
  } catch {
    // pas d'espace de runs
  }
  const wl = git(["worktree", "list", "--porcelain"], cx.racine);
  if (wl.code !== 0) motifs.push("liste des worktrees illisible");
  else {
    const lanes = join(cx.communDir, "pi-lanes");
    for (const l of wl.out.split("\n")) {
      if (!l.startsWith("worktree ")) continue;
      const w = reel(l.slice("worktree ".length));
      if (w.startsWith(lanes + sep) || w === lanes) motifs.push("worktree de lane présent");
    }
  }
  const integ = join(cx.communDir, "pi-integrations");
  try {
    if (readdirSync(integ).length > 0) motifs.push("contexte d'intégration présent");
  } catch {
    // absent
  }
  return motifs;
}

// ---------------------------------------------------------------------------- contrôle (B6)

/** Les fichiers du bundle Forge : jamais un prérequis de la mémoire, au plus un « voir aussi ». */
export const FICHIERS_BUNDLE = ["INSTRUCTIONS.md", "ARCHITECTURE.md", "DESIGN.md", "CONVENTIONS.md"] as const;

/**
 * La forme de `.agents/memory/` d'un dépôt, dans les deux régimes (avec ou sans bundle Forge).
 *
 * Bloquant : un des trois fichiers absent ; HANDOFF au-delà de ses bornes ; une entrée de DECISIONS
 * au-delà de 500 octets ou un identifiant en double ; un fichier du bundle cité hors de la section
 * « Voir aussi » de HANDOFF ; un « voir aussi » qui nomme un fichier du bundle absent (régime sans
 * bundle). Rien n'est vérifié, et rien n'est dit, si le dépôt n'a pas de `.agents/memory/`.
 */
export function verifierMemoire(racine: string): { present: boolean; bloquants: string[]; constats: string[] } {
  const dir = join(racine, DOSSIER_MEMOIRE);
  const bloquants: string[] = [];
  const constats: string[] = [];
  if (!existsSync(dir)) return { present: false, bloquants, constats };
  const lire = (n: string): string | null => {
    try {
      return readFileSync(join(dir, n), "utf-8");
    } catch {
      return null;
    }
  };
  for (const n of FICHIERS) if (lire(n) === null) bloquants.push(`${DOSSIER_MEMOIRE}/${n} : absent ou illisible`);
  const bundle = FICHIERS_BUNDLE.filter((f) => existsSync(join(racine, f)));
  constats.push(`régime ${bundle.length ? `avec bundle (${bundle.join(", ")})` : "sans bundle"}`);

  const h = lire("HANDOFF.md");
  if (h !== null) {
    if (octets(h) > HANDOFF_OCTETS_MAX) bloquants.push(`HANDOFF.md : ${octets(h)} octets, au-delà de ${HANDOFF_OCTETS_MAX}`);
    if (h.split("\n").length - 1 > HANDOFF_LIGNES_MAX) bloquants.push(`HANDOFF.md : plus de ${HANDOFF_LIGNES_MAX} lignes`);
    const [avant, voir = ""] = h.split(/^## Voir aussi\s*$/m);
    for (const f of FICHIERS_BUNDLE) {
      if (avant.includes(f)) bloquants.push(`HANDOFF.md : ${f} cité hors de « Voir aussi » — jamais un prérequis`);
      if (voir.includes(f) && !bundle.includes(f)) bloquants.push(`HANDOFF.md : « Voir aussi » nomme ${f}, absent du dépôt`);
    }
  }
  const d = lire("DECISIONS.md");
  if (d !== null) {
    const blocs = d.split(/(?=^## [0-9a-f]{12} — )/m).slice(1);
    const vus = new Set<string>();
    for (const b of blocs) {
      const id = b.slice(3, 15);
      if (vus.has(id)) bloquants.push(`DECISIONS.md : identifiant ${id} en double`);
      vus.add(id);
      if (octets(`\n${b.replace(/\n+$/, "")}\n`) > ENTREE_OCTETS_MAX + 2) bloquants.push(`DECISIONS.md : entrée ${id} au-delà de ${ENTREE_OCTETS_MAX} octets`);
      for (const f of FICHIERS_BUNDLE) if (b.includes(f)) bloquants.push(`DECISIONS.md : entrée ${id} cite ${f}`);
    }
    constats.push(`${blocs.length} entrée(s) de décision`);
  }
  return { present: true, bloquants, constats };
}
