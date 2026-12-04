/**
 * pi-project-brief — a short, stable orientation note per project.
 *
 * Replaces graphify. The graph was never the point: what an agent needs when it
 * opens an unfamiliar repo is orientation, not an inventory. graphify produced
 * an inventory, cost a pipeline to build it, and shipped a report whose first
 * two lines were a commit hash and a date — which is why AGENTS.md had to pin it
 * last in the prompt stack.
 *
 * Design consequences, in order of importance:
 *
 *   0. Nothing in the working tree (phase 4, six solidity points of 24-11, adjudged
 *      plan v2). The brief, its metadata and its digest live outside the tree, under
 *      `<git-common-dir>/pi-brief/<context>/`, one context per worktree AND branch —
 *      the key `pi-session-journal/memoire.ts` uses. `.git/info/exclude` is never
 *      edited any more; earlier `.pi/` files and exclusion lines are left as they
 *      are and reported, never touched. The model writes its candidate in an
 *      authorised session temporary, outside the tree; this extension validates it
 *      and adopts the cache. With `commitBrief`, the versioned `.pi/BRIEF.md` is
 *      what is injected, and only Mo updates it, on a diff, outside any run.
 *
 *   1. Two files, one injected. BRIEF.md is prose with no variable value in it —
 *      no hash, no date, no counter. meta.json holds everything volatile — the
 *      runtime-derived facts: commit, tree fingerprint, generation date — and is
 *      never injected. The brief can therefore sit high in the stable prefix and
 *      stay cached. A changed commit adds one fixed line saying so, only then.
 *
 *   2. The expensive pass is rare and pre-digested. A deterministic pass (zero
 *      tokens) condenses the repo into a digest; the model turns that digest
 *      into ≤ maxLines of prose, once per project, and again only when the
 *      structure moves. Staleness is a git call, not a model call.
 *
 *   3. One reader: the orchestrator. Children run with --no-extensions, so this
 *      extension is never loaded in one — a subagent that receives the brief
 *      receives it from spawn-args, by its own `projectBrief` field. The
 *      orchestrator is the right reader anyway: it composes task texts and must
 *      know what exists in order to name it, and its curiosity costs its own
 *      context rather than a delegation. A worker given the same summary stops
 *      going to look, which is the one thing a worker must not stop doing.
 *      (An earlier version routed injection through pi-subagents' env vars.
 *      That package is gone; so is the code that read them.)
 *
 *   4. The deterministic guarantees stay in code. The model writes the prose;
 *      this extension enforces the line cap on the stored brief, and the cap on
 *      the block actually injected: 3 000 UTF-8 bytes and 40 lines, header,
 *      signals and truncation marker included. A model that ignores the cap does
 *      not get to. `.forge/` is excluded from the walk, the digest and the text.
 *
 * Config: ~/.pi/agent/settings.json under key "projectBrief"
 *   {
 *     "enabled": true,
 *     "maxLines": 40,
 *     "staleAfterDays": 90,
 *     "commitBrief": false
 *   }
 * "candidateDir" (optional) fixes the directory of the model's candidate; by
 * default it is a session temporary under the system temp dir. Never inside the
 * working tree: a value that resolves inside it is ignored.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { getAgentDir, isWriteToolResult } from "@earendil-works/pi-coding-agent";
import { createHash } from "node:crypto";
import { constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";

import { contexteDeTravail, gitReel, diffUnifie } from "../pi-session-journal/memoire.ts";
import { destinationHorsArbre } from "../../subagent-only/destinations.ts";
import { composerBloc, composerMessageBrief, FORGE, SEPARATEUR } from "./bloc.ts";

export { BLOC_LIGNES_MAX, BLOC_OCTETS_MAX, composerBloc, INDICE, MARQUE_TRONCATURE, PERIME, SEPARATEUR } from "./bloc.ts";

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

interface ProjectBriefSettings {
  enabled?: boolean;
  maxLines?: number;
  staleAfterDays?: number;
  /** True = the versioned `.pi/BRIEF.md` is injected; only Mo updates it, on a diff. */
  commitBrief?: boolean;
  /** Directory of the model's candidate; default: a session temporary. */
  candidateDir?: string;
}

const DEFAULTS = {
  maxLines: 40,
  staleAfterDays: 90,
};

function loadSettings(): ProjectBriefSettings {
  try {
    const raw = readFileSync(join(getAgentDir(), "settings.json"), "utf-8");
    return (JSON.parse(raw) as Record<string, unknown>)["projectBrief"] as ProjectBriefSettings ?? {};
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------------------
// Paths and sidecar
// ---------------------------------------------------------------------------

/**
 * Where the brief of this working context lives: outside the tree, one directory per
 * worktree and branch. `null` outside a git repository or on a detached HEAD — the brief
 * is then unavailable, and says so.
 */
interface Lieu {
  racine: string;
  dossier: string;
  head: string;
}

function lieu(cwd: string): Lieu | { raison: string } {
  const t = contexteDeTravail(cwd);
  if (!t.ok) return { raison: t.raison };
  return { racine: t.contexte.racine, dossier: join(t.contexte.communDir, "pi-brief", t.contexte.cle), head: t.contexte.head };
}
const estLieu = (l: Lieu | { raison: string }): l is Lieu => "dossier" in l;

const cachePath = (l: Lieu) => join(l.dossier, "BRIEF.md");
const metaPath = (l: Lieu) => join(l.dossier, "meta.json");
const digestPath = (l: Lieu) => join(l.dossier, "digest.md");
/** The versioned copy, read only under `commitBrief`; never written by this extension. */
const versionedPath = (l: Lieu) => join(l.racine, ".pi", "BRIEF.md");

/** Is the versioned `.pi/BRIEF.md` tracked by git? Only a tracked copy is a versioned copy. */
function versionedTracked(l: Lieu): boolean {
  return gitReel(["ls-files", "--error-unmatch", "--", ".pi/BRIEF.md"], l.racine).code === 0;
}

/** The text that would be injected, and where it comes from. */
function sourceText(l: Lieu, commitBrief: boolean): string | null {
  try {
    if (commitBrief) return versionedTracked(l) ? readFileSync(versionedPath(l), "utf-8") : null;
    return readFileSync(cachePath(l), "utf-8");
  } catch {
    return null;
  }
}

interface BriefMeta {
  /** Commit the brief was generated from. Kept for provenance; not used for staleness. */
  commit?: string;
  /**
   * Fingerprint of the working tree at generation: sorted tracked paths plus
   * untracked data files. Compared against the disk, not against history.
   */
  treeHash?: string;
  generatedAt?: string;
  /** "later" = ask again when structure moves. "never" = stop asking. */
  declined?: "later" | "never";
  declinedAt?: string;
}

function readMeta(l: Lieu): BriefMeta {
  try {
    return JSON.parse(readFileSync(metaPath(l), "utf-8")) as BriefMeta;
  } catch {
    return {};
  }
}

function writeMeta(l: Lieu, meta: BriefMeta): void {
  try {
    mkdirSync(l.dossier, { recursive: true });
    writeFileSync(metaPath(l), `${JSON.stringify(meta, null, 2)}\n`, "utf-8");
  } catch {
    /* a failed sidecar must never break a session */
  }
}

// ---------------------------------------------------------------------------
// Who gets the brief
// ---------------------------------------------------------------------------

/**
 * The orchestrator, and only it.
 *
 * There was a `shouldInject` here reading PI_SUBAGENT_INHERIT_PROJECT_CONTEXT
 * and PI_SUBAGENT_CHILD_AGENT, with a `denyAgents` list on top. Both variables
 * were exported by pi-subagents, removed since; nothing sets them. And children
 * spawn with --no-extensions, so this file is never loaded in one. Thirty lines
 * decided who among readers that could not reach them got the brief.
 */

// ---------------------------------------------------------------------------
// Freshness — one git call, no model
// ---------------------------------------------------------------------------

type Freshness = { state: "missing" | "fresh" | "stale"; reason?: string };

const STRUCTURAL = /^(pyproject\.toml|uv\.lock|package\.json|dbt_project\.yml|requirements.*\.txt|Dockerfile|.*\.tf)$/i;

async function freshness(pi: ExtensionAPI, l: Lieu, staleAfterDays: number, commitBrief: boolean): Promise<Freshness> {
  if (sourceText(l, commitBrief) === null) return { state: "missing" };

  const meta = readMeta(l);

  if (meta.generatedAt) {
    const age = (Date.now() - Date.parse(meta.generatedAt)) / 86_400_000;
    if (Number.isFinite(age) && age > staleAfterDays) {
      return { state: "stale", reason: `${Math.round(age)} days old` };
    }
  }

  if (!meta.treeHash) return { state: "fresh" }; // generated before fingerprints existed

  // The tree as it is, not the history as it was recorded.
  //
  // This compared `git diff meta.commit HEAD`, which cannot fire where it
  // matters: workers never commit, and a bundle project has a single commit, so
  // meta.commit equals HEAD from the first delegation to the last and the diff
  // is empty however far the working tree has moved. Measured on csv-to-bq: the
  // brief described `src/`, `sql/`, entry points and operational traps of a repo
  // whose only commit contains four Markdown files and a .gitignore — it had
  // survived the reset, `.pi/` being excluded from git, and was reported fresh
  // through seven runs.
  const now = await treeFingerprint(pi, l.racine);
  if (now && now !== meta.treeHash) {
    return { state: "stale", reason: "the working tree has moved since generation" };
  }
  return { state: "fresh" };
}

/**
 * What the brief describes, hashed: the tracked paths and the untracked data
 * files. Names only — a file whose contents changed did not move the structure,
 * and re-generating on every edit would defeat the point of a stable prefix.
 */
async function treeFingerprint(_pi: ExtensionAPI, cwd: string): Promise<string> {
  // The working tree, walked. Not `git ls-files`: on a bundle project the code
  // is never committed, so the tracked list is the four bundle files from the
  // first delegation to the last and a fingerprint built on it never moves —
  // the same blindness the digest was just corrected for, one function later.
  const names: string[] = [];
  const walk = (dir: string, rel: string, depth: number): void => {
    if (names.length >= 5000 || depth > 6) return;
    let entries: Array<{ name: string; isDirectory(): boolean }>;
    try {
      entries = readdirSync(dir, { withFileTypes: true }) as never;
    } catch {
      return;
    }
    for (const entry of entries) {
      if (names.length >= 5000) return;
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (!DIGEST_SKIP.has(entry.name)) walk(join(dir, entry.name), path, depth + 1);
        continue;
      }
      names.push(path);
    }
  };
  walk(cwd, "", 0);
  if (names.length === 0) return "";
  return createHash("sha1").update(names.sort().join("\n")).digest("hex").slice(0, 16);
}

// ---------------------------------------------------------------------------
// Deterministic digest — zero tokens
// ---------------------------------------------------------------------------

const MANIFESTS = [
  "pyproject.toml",
  "dbt_project.yml",
  "package.json",
  "Makefile",
  "docker-compose.yml",
];

async function sh(pi: ExtensionAPI, cmd: string, cwd: string, timeout = 15_000): Promise<string> {
  try {
    // git-launch: opaque-shell
    // `cmd` est construit par l'appelant et lance parfois git. Un test textuel
    // ne suit pas une liaison de variable : ce site est déclaré opaque plutôt
    // que faussement analysé. Interdit dans le chemin de reconstruction.
    const r = await pi.exec("bash", ["-lc", cmd], { timeout });
    return (r.stdout || "").trim();
  } catch {
    return "";
  }
}

function head(path: string, lines: number): string {
  try {
    return readFileSync(path, "utf-8").split("\n").slice(0, lines).join("\n");
  } catch {
    return "";
  }
}

/**
 * Condense the repo into something a model can read in one pass. Everything
 * here is cheap shell and file reads; nothing is sent anywhere yet.
 */
/**
 * Data files present on disk that git does not track.
 *
 * Every other section of the digest enumerates through `git ls-files`, so every
 * other section is blind to whatever git does not follow. Measured on run
 * `3ed33e`: `data/` sat in the .gitignore, the input CSV never reached the
 * brief, the worker declared a four-column schema against a five-column file,
 * every test passed against the invented schema, and seven reviews did not catch
 * it. The one artefact whose job is to describe the repo as it is could not see
 * the data a data pipeline exists to read.
 *
 * The header answers the question; a sample would not. Bounded on both axes,
 * because a digest that can dump a tree is the failure it was written against.
 */
const DATA_EXT = /\.(csv|tsv|psv|jsonl|ndjson|parquet|avro|orc)$/i;
const HEADED_EXT = /\.(csv|tsv|psv|jsonl|ndjson)$/i;
const DIGEST_SKIP = new Set([
  ".git", "node_modules", ".venv", "venv", "dist", "build", "target",
  "__pycache__", ".pi", ".pi-subagent-runs", ".ruff_cache", ".pytest_cache", ".mypy_cache",
  // HC-4 (4.3) : le bundle Forge porte l'intention ; aucun enfant ne le reçoit par la bande.
  ".forge",
]);

/** `git ls-files` without `.forge/`: the digest never names the bundle or its files. */
const LS = `git ls-files | grep -v '^\\.forge/'`;

async function untrackedData(pi: ExtensionAPI, cwd: string): Promise<string> {
  const found: string[] = [];

  const walk = (dir: string, rel: string, depth: number): void => {
    if (found.length >= 10 || depth > 3) return;
    let entries: Array<{ name: string; isDirectory(): boolean }>;
    try {
      entries = readdirSync(dir, { withFileTypes: true }) as never;
    } catch {
      return;
    }
    for (const entry of entries) {
      if (found.length >= 10) return;
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (!DIGEST_SKIP.has(entry.name) && !entry.name.startsWith(".")) {
          walk(join(dir, entry.name), path, depth + 1);
        }
        continue;
      }
      if (!DATA_EXT.test(entry.name)) continue;
      found.push(path);
    }
  };
  walk(cwd, "", 0);
  if (found.length === 0) return "";

  const tracked = new Set(
    (await sh(pi, LS, cwd)).split("\n").map((l) => l.trim()).filter(Boolean),
  );

  const lines: string[] = [];
  for (const path of found) {
    if (tracked.has(path)) continue;
    let size = 0;
    try {
      size = statSync(join(cwd, path)).size;
    } catch {
      /* ignore */
    }
    const shown =
      size >= 1_048_576 ? `${(size / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(size / 1024))} kB`;
    let headLine = "";
    if (HEADED_EXT.test(path)) {
      try {
        headLine = (readFileSync(join(cwd, path), "utf-8").split(/\r?\n/)[0] ?? "").trim().slice(0, 200);
      } catch {
        /* ignore */
      }
    }
    lines.push(headLine ? `${path} (${shown}) — first line: ${headLine}` : `${path} (${shown})`);
  }
  return lines.join("\n");
}

async function buildDigest(pi: ExtensionAPI, cwd: string): Promise<string> {
  const parts: string[] = [];
  const add = (title: string, body: string) => {
    const sansForge = body.split("\n").filter((x) => !FORGE.test(x)).join("\n");
    if (sansForge.trim()) parts.push(`### ${title}\n${sansForge.trim()}`);
  };

  add("Tracked files by extension", await sh(pi,
    `${LS} | sed 's/.*\\.//' | sort | uniq -c | sort -rn | head -15`, cwd));

  add("Directories (depth 2, with file counts)", await sh(pi,
    `${LS} | awk -F/ 'NF>1{print $1"/"(NF>2?$2:"")}' | sort | uniq -c | sort -rn | head -30`, cwd));

  add("Root entries", await sh(pi, `${LS} | grep -v / | head -30`, cwd));

  for (const m of MANIFESTS) {
    const p = join(cwd, m);
    if (existsSync(p)) add(`${m} (first 60 lines)`, head(p, 60));
  }

  for (const r of ["README.md", "readme.md", "README.rst"]) {
    const p = join(cwd, r);
    if (existsSync(p)) { add(`${r} (first 80 lines)`, head(p, 80)); break; }
  }

  add("Recent commit subjects", await sh(pi, `git log --format=%s -30 | grep -v '\\.forge'`, cwd));

  add("Most-churned files", await sh(pi,
    `git log --format= --name-only -200 | grep -v '^$' | grep -v '^\\.forge/' | sort | uniq -c | sort -rn | head -15`, cwd));

  add("Entry-point candidates", await sh(pi,
    `${LS} | grep -Ei '(^|/)(main|__main__|cli|app|dag_|conftest)\\.py$|(^|/)dags/|Dockerfile|\\.tf$' | head -25`, cwd));

  add("Untracked data files", await untrackedData(pi, cwd));

  return parts.join("\n\n");
}

// ---------------------------------------------------------------------------
// The generation instruction
// ---------------------------------------------------------------------------

function instruction(candidat: string, digest: string, maxLines: number): string {
  return [
    `Write the project brief for this repository to \`${candidat}\` using the \`write\` tool.`,
    `That path is a session temporary outside the working tree: do not write the brief anywhere else.`,
    ``,
    `Source material: read \`${digest}\`. It is a pre-computed digest of the repo —`,
    `file inventory, manifests, README, recent commits, entry-point candidates. Read files`,
    `directly only where the digest leaves a real gap; do not re-explore the tree.`,
    ``,
    `**Hard limit: ${maxLines} lines.** Over that, it stops being read. Prefer cutting a`,
    `section to compressing every section into unreadable density.`,
    ``,
    `Include, in this order:`,
    `- What this project does, for whom, what it produces — 3 lines maximum.`,
    `- Stack with real versions, taken from the manifests, not guessed.`,
    `- Entry points: what gets run, and the exact command.`,
    `- One line per top-level directory: its role, not its contents.`,
    `- The data flow in one sentence: sources → transforms → sinks.`,
    `- Conventions that DIFFER from the global AGENTS.md. Only the deviations —`,
    `  everything else is already in context and repeating it wastes the budget.`,
    `- How tests are run.`,
    `- Two or three known traps a newcomer would hit.`,
    ``,
    `Exclude anything a single \`rg\` or \`ls\` would answer: no file listings, no function`,
    `inventories, no dependency graph. The brief answers "where do I start", not "what exists".`,
    ``,
    `**No variable values anywhere in the file** — no date, no commit hash, no counts of`,
    `files or lines. The brief must be byte-identical across two runs on the same code, or`,
    `it invalidates the prompt cache on every session. Volatile metadata is written`,
    `separately and automatically; do not add it.`,
    ``,
    `Open with exactly this line, then a blank line:`,
    `> Descriptive, not normative. Generated from the repo; AGENTS.md and the project bundle`,
    `> take precedence wherever they disagree.`,
  ].join("\n");
}

// ---------------------------------------------------------------------------
// Extension entry point
// ---------------------------------------------------------------------------

export default function (pi: ExtensionAPI): void {
  const settings = loadSettings();
  if (settings.enabled === false) return;

  const maxLines = settings.maxLines ?? DEFAULTS.maxLines;
  const staleAfterDays = settings.staleAfterDays ?? DEFAULTS.staleAfterDays;
  const commitBrief = settings.commitBrief === true;

  let brief: string | null = null;
  let perime = false;
  let injected = false;
  /** This session's candidate path: an authorised temporary outside the tree. */
  let candidat: string | null = null;

  /**
   * The configured candidate path, unless its REAL destination (links resolved, parents included)
   * falls inside the working tree, or the file itself is a link or has several links.
   */
  const candidatConfigure = (cwd: string): string | null => {
    if (!settings.candidateDir) return null;
    const fichier = join(resolve(settings.candidateDir), "BRIEF.md");
    const l = lieu(cwd);
    if (!estLieu(l)) return null;
    return destinationHorsArbre(fichier, l.racine).ok ? fichier : null;
  };

  const candidatDeSession = (cwd: string): string => {
    if (candidat) return candidat;
    const configure = candidatConfigure(cwd);
    const dir = configure ? resolve(configure, "..") : mkdtempSync(join(tmpdir(), "pi-brief-"));
    mkdirSync(dir, { recursive: true });
    candidat = join(dir, "BRIEF.md");
    return candidat;
  };

  // -----------------------------------------------------------------------
  // Read once per session. Never re-read.
  // -----------------------------------------------------------------------

  pi.on("session_start", async (_event, ctx) => {
    brief = null;
    perime = false;
    injected = false;
    candidat = null;

    const l = lieu(ctx.cwd);
    if (!estLieu(l)) return;

    brief = sourceText(l, commitBrief);
    const meta = readMeta(l);
    // Runtime-derived fact, kept out of the prose: a different commit is said in one fixed line.
    perime = brief !== null && !!meta.commit && !!l.head && meta.commit !== l.head;

    if (!ctx.hasUI) return;

    // Earlier files are kept and reported, never removed nor edited.
    if (!commitBrief && existsSync(versionedPath(l))) {
      ctx.ui.notify("brief: an earlier .pi/BRIEF.md is kept as it is and no longer injected", "info");
    }

    const state = await freshness(pi, l, staleAfterDays, commitBrief);
    if (state.state === "fresh") return;

    if (meta.declined === "never") return;
    // "later" holds until the structure moves again; a fresh stale reason clears it.
    if (meta.declined === "later" && state.state === "missing") return;

    const label = state.state === "missing"
      ? "No project brief for this repo."
      : `Project brief is stale — ${state.reason}.`;

    const choice = await ctx.ui.select(
      `${label}\n\nA brief is one short orientation note, injected once per session.`,
      ["Generate it now", "Not now", "Never for this repo"],
      // Auto-cancels rather than holding a session that was opened in a hurry.
      { timeout: 20_000 } as never,
    );

    if (choice === "Generate it now") {
      await generate(pi, l, maxLines);
    } else if (choice === "Never for this repo") {
      writeMeta(l, { ...meta, declined: "never", declinedAt: new Date().toISOString() });
    } else {
      writeMeta(l, { ...meta, declined: "later", declinedAt: new Date().toISOString() });
    }
  });

  // -----------------------------------------------------------------------
  // Inject once, on the first turn: the bounded block.
  // -----------------------------------------------------------------------

  pi.on("before_agent_start", async (event) => {
    if (!brief || injected) return undefined;
    injected = true;
    const { bloc } = composerBloc(brief, perime);
    return {
      systemPrompt: `${event.systemPrompt}${SEPARATEUR}${bloc}`,
    };
  });

  // -----------------------------------------------------------------------
  // Enforce the guarantees in code, not in the prompt.
  // -----------------------------------------------------------------------

  pi.on("tool_result", async (event, ctx) => {
    if (!isWriteToolResult(event) || event.isError) return undefined;
    const path = (event.input as { path?: unknown }).path;
    if (typeof path !== "string") return undefined;
    // No candidate announced in this session, and none configured: this write is not a brief.
    const attendu = candidat ?? candidatConfigure(ctx.cwd);
    if (!attendu) return undefined;
    const ecrit = isAbsolute(path) ? resolve(path) : resolve(ctx.cwd, path);
    if (ecrit !== attendu) return undefined;

    const l = lieu(ctx.cwd);
    if (!estLieu(l)) return undefined;

    let text: string;
    try {
      text = readFileSync(attendu, "utf-8");
    } catch {
      return undefined;
    }

    // The real destination is checked again before any write: a link posed since is refused.
    if (!destinationHorsArbre(attendu, l.racine).ok) return undefined;

    // Cap in code, on the candidate. A model that ignores the limit does not get to.
    const lines = text.split("\n");
    let note = "";
    if (lines.length > maxLines) {
      writeFileSync(attendu, `${lines.slice(0, maxLines).join("\n")}\n`, {
        encoding: "utf-8",
        flag: constants.O_WRONLY | constants.O_TRUNC | constants.O_NOFOLLOW,
      });
      note = `\n\nTruncated to ${maxLines} lines by pi-project-brief (was ${lines.length}). ` +
        `Rewrite it shorter rather than leaving it cut mid-sentence.`;
    }

    // Adopt: the validated candidate becomes this context's cache, outside the tree.
    try {
      mkdirSync(l.dossier, { recursive: true });
      copyFileSync(attendu, cachePath(l));
    } catch {
      return undefined;
    }
    const treeHash = (await treeFingerprint(pi, l.racine)) || undefined;
    writeMeta(l, { commit: l.head || undefined, treeHash, generatedAt: new Date().toISOString() });

    if (commitBrief) {
      // The versioned copy is Mo's: a diff is left beside the cache, nothing is written in the tree.
      let ancien: string | null = null;
      try {
        ancien = versionedTracked(l) ? readFileSync(versionedPath(l), "utf-8") : null;
      } catch {
        ancien = null;
      }
      try {
        writeFileSync(join(l.dossier, "BRIEF.diff"), diffUnifie(".pi/BRIEF.md", ancien, readFileSync(cachePath(l), "utf-8")), "utf-8");
      } catch {
        /* never break a session over a diff */
      }
      if (ctx.hasUI) {
        ctx.ui.notify(`brief: candidate adopted; the versioned .pi/BRIEF.md is updated by hand, outside a run — diff in ${join(l.dossier, "BRIEF.diff")}`, "info");
      }
    } else {
      brief = readFileSync(cachePath(l), "utf-8");
      perime = false;
    }

    return note
      ? { content: [...event.content, { type: "text" as const, text: note }] }
      : undefined;
  });

  // -----------------------------------------------------------------------
  // /brief
  // -----------------------------------------------------------------------

  pi.registerCommand("brief", {
    description: "Project brief — show, refresh, or forget it for this repo",

    handler: async (args, ctx) => {
      const arg = (args ?? "").trim();
      const l = lieu(ctx.cwd);
      if (!estLieu(l)) {
        ctx.ui.notify(`brief: unavailable here (${l.raison})`, "warning");
        return;
      }

      if (arg === "forget") {
        writeMeta(l, { ...readMeta(l), declined: "never" });
        ctx.ui.notify("brief: disabled for this repo", "info");
        return;
      }

      const courant = sourceText(l, commitBrief);
      if (arg === "" && courant !== null) {
        const state = await freshness(pi, l, staleAfterDays, commitBrief);
        const meta = readMeta(l);
        const horsCommit = !!meta.commit && !!l.head && meta.commit !== l.head;
        // The message the model receives carries the same guarantees as the injected block:
        // 3 000 bytes and 40 lines for preamble, header, body and signals, no `.forge/` line.
        const { message } = composerMessageBrief(
          courant,
          horsCommit,
          `Current project brief (${state.state}${state.reason ? ` — ${state.reason}` : ""}):`,
        );
        pi.sendUserMessage(message, { deliverAs: "followUp" });
        return;
      }

      await generate(pi, l, maxLines);
    },
  });

  async function generate(api: ExtensionAPI, l: Lieu, cap: number): Promise<void> {
    const digest = await buildDigest(api, l.racine);
    if (!digest.trim()) return;
    try {
      mkdirSync(l.dossier, { recursive: true });
      writeFileSync(digestPath(l), digest, "utf-8");
    } catch {
      return;
    }
    api.sendUserMessage(instruction(candidatDeSession(l.racine), digestPath(l), cap), {
      deliverAs: "followUp",
    });
  }
}
