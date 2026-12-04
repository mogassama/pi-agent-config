/**
 * pi-session-journal — Automatic session naming and markdown journal.
 *
 * session_start:
 *   Reads the git branch in cwd and records the start time.
 *   Skipped when reason === "resume".
 *
 * before_agent_start:
 *   On the first prompt only, builds "{branch} — {first_msg_40}" and calls
 *   pi.setSessionName() + ctx.ui.setStatus(). There is no timer: an earlier
 *   version described a 3 s wait that the code never implemented.
 *
 * session_shutdown:
 *   Extracts files touched, commands run, and decision snippets from
 *   the session entries, then appends a markdown entry to
 *   ~/.pi/agent/journal.md (created on first write).
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { appendFile, mkdir } from "node:fs/promises";
import { readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

import { ecrivainActif, etatDuBrouillon, preparer, releverContexte, runOuvert } from "./memoire.ts";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/**
 * Où le journal s'écrit. `PI_JOURNAL_PATH` le déplace — c'est un réglage réel,
 * pas une porte de test : le journal n'a aucune raison d'être cloué à un seul
 * chemin.
 */
const JOURNAL_PATH =
  process.env["PI_JOURNAL_PATH"] ?? join(homedir(), ".pi", "agent", "journal.md");

/** Tool names that write or mutate files. */
const MUTATING_TOOLS = new Set(["write", "edit"]);

/** Keywords that signal a decision in assistant text. */
const DECISION_KEYWORDS = [
  "decided",
  "chosen",
  "will use",
  "approach",
  "going with",
  "opted for",
];

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

/** Collapse whitespace and truncate, appending … when cut. */
function truncate(text: string, max: number): string {
  const s = text.replace(/\s+/g, " ").trim();
  return s.length <= max ? s : `${s.slice(0, max - 1)}…`;
}

function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

function formatTimestamp(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` +
    `${p(d.getHours())}:${p(d.getMinutes())}`
  );
}

// ---------------------------------------------------------------------------
// Session info extraction
// ---------------------------------------------------------------------------

interface SessionInfo {
  firstUserMessage: string;
  filesTouched: string[];
  commandsRun: string[];
  decisionSnippets: string[];
  summaryLines: string[];
}

/**
 * Walk session entries and extract human-readable facts.
 *
 * Entries are typed as SessionEntry[] by the API but their message
 * subtypes come from @earendil-works/pi-ai, which we don't import
 * directly (spec: no pi internal imports). We use runtime shape checks
 * via Record<string, unknown> casts instead.
 */
export function extractSessionInfo(entries: unknown[]): SessionInfo {
  const filesTouched = new Set<string>();
  const commandsRun: string[] = [];
  const decisionSnippets: string[] = [];
  const summaryLines: string[] = [];
  let firstUserMessage = "";

  for (const raw of entries) {
    const entry = raw as Record<string, unknown>;
    if (entry["type"] !== "message") continue;

    const msg = entry["message"] as Record<string, unknown> | undefined;
    if (!msg) continue;

    const role = msg["role"] as string | undefined;
    const content = msg["content"];

    // ------------------------------------------------------------------
    // User messages — grab the first non-skill-injection text
    // ------------------------------------------------------------------
    if (role === "user") {
      if (firstUserMessage) continue;

      if (Array.isArray(content)) {
        for (const block of content as Array<Record<string, unknown>>) {
          if (block["type"] !== "text") continue;
          const text = (block["text"] as string | undefined)?.trim() ?? "";
          // Skip skill / context injection preambles injected by pi
          if (text.startsWith("<skill") || text.startsWith("<context")) continue;
          if (text) {
            firstUserMessage = text;
            break;
          }
        }
      } else if (typeof content === "string") {
        const text = content.trim();
        if (text && !text.startsWith("<skill") && !text.startsWith("<context")) {
          firstUserMessage = text;
        }
      }
      continue;
    }

    // ------------------------------------------------------------------
    // Assistant messages — tool calls + text blocks
    // ------------------------------------------------------------------
    if (role === "assistant" && Array.isArray(content)) {
      for (const block of content as Array<Record<string, unknown>>) {
        const btype = block["type"] as string | undefined;

        // Tool calls: ToolCall.type === "toolCall" (pi-ai types)
        if (btype === "toolCall") {
          const name = block["name"] as string | undefined;
          const args = block["arguments"] as Record<string, unknown> | undefined;

          // Files written or edited
          if (name && MUTATING_TOOLS.has(name)) {
            const path = args?.["path"];
            if (typeof path === "string") filesTouched.add(path);
          }

          // Bash commands (capped at 10 to keep the journal readable)
          if (name === "bash" && commandsRun.length < 10) {
            const cmd = args?.["command"];
            if (typeof cmd === "string") {
              commandsRun.push(truncate(cmd, 80));
            }
          }
        }

        // Text blocks: summary + decision detection
        if (btype === "text") {
          const text = (block["text"] as string | undefined)?.trim() ?? "";
          if (!text) continue;

          // Summary: first line of the first three distinct assistant turns
          if (summaryLines.length < 3) {
            const firstLine = text.split("\n")[0]?.trim() ?? "";
            if (firstLine.length > 20) {
              summaryLines.push(truncate(firstLine, 120));
            }
          }

          // Decisions: sentences that contain a decision keyword
          if (decisionSnippets.length < 5) {
            const lower = text.toLowerCase();
            if (DECISION_KEYWORDS.some((kw) => lower.includes(kw))) {
              for (const sentence of text.split(/[.!?\n]+/)) {
                const sl = sentence.toLowerCase();
                if (DECISION_KEYWORDS.some((kw) => sl.includes(kw))) {
                  const snippet = truncate(sentence, 100);
                  if (snippet && !decisionSnippets.includes(snippet)) {
                    decisionSnippets.push(snippet);
                    if (decisionSnippets.length >= 5) break;
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  return {
    firstUserMessage,
    filesTouched: [...filesTouched],
    commandsRun,
    decisionSnippets,
    summaryLines,
  };
}

// ---------------------------------------------------------------------------
// Journal entry builder
// ---------------------------------------------------------------------------

function buildJournalEntry(
  startedAt: Date,
  name: string,
  branch: string,
  durationMs: number,
  info: SessionInfo,
): string {
  const lines: string[] = [];

  lines.push("---");
  lines.push(`## ${formatTimestamp(startedAt)} — ${name}`);
  lines.push(`**Branch:** ${branch || "(none)"}`);
  lines.push(`**Duration:** ${formatDuration(durationMs)}`);
  lines.push("");

  lines.push("### What happened");
  if (info.summaryLines.length > 0) {
    lines.push(...info.summaryLines);
  } else {
    lines.push("_(no assistant messages recorded)_");
  }
  lines.push("");

  lines.push("### Files touched");
  if (info.filesTouched.length > 0) {
    lines.push(...info.filesTouched.map((f) => `- ${f}`));
  } else {
    lines.push("_(none)_");
  }
  lines.push("");

  lines.push("### Decisions");
  if (info.decisionSnippets.length > 0) {
    lines.push(...info.decisionSnippets.map((s) => `- ${s}`));
  } else {
    lines.push("_(none recorded)_");
  }
  lines.push("");

  return lines.join("\n");
}

/**
 * Écrire, et rendre la raison quand ça n'a pas marché.
 *
 * Le `catch` vide d'origine ne bloquait rien — c'était l'intention, et elle est
 * bonne : un journal ne doit jamais faire tomber une session. Mais il rendait
 * l'indisponibilité **invisible**, si bien qu'un journal muet et un journal
 * absent se ressemblaient. Une trace dont on ne sait pas si elle a été écrite ne
 * sert pas de trace.
 *
 * La raison est résumée au message d'erreur. Jamais l'entrée elle-même : elle
 * porte des chemins de fichiers et des extraits de conversation.
 */
async function appendJournal(entry: string): Promise<string | undefined> {
  try {
    await mkdir(dirname(JOURNAL_PATH), { recursive: true });
    await appendFile(JOURNAL_PATH, entry, "utf-8");
    return undefined;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

/**
 * Notifier sans jamais jeter.
 *
 * L'UI peut être absente, partielle, ou jeter elle-même. Aucun de ces cas ne
 * doit faire échouer une fermeture de session : le journal est une trace, pas
 * une dépendance. La vérification est de forme, à l'exécution, comme partout
 * ailleurs dans ce fichier.
 *
 * `notify` est appelée sur son objet et non détachée : une méthode détachée
 * perdrait son receveur si l'implémentation de pi s'appuie dessus.
 */
function notifierSansJeter(ctx: unknown, texte: string, genre: string): void {
  try {
    if (!ctx || typeof ctx !== "object") return;
    const candidat = ctx as { hasUI?: unknown; ui?: { notify?: unknown } };
    if (candidat.hasUI !== true) return;
    if (typeof candidat.ui?.notify !== "function") return;
    (candidat.ui.notify as (t: string, k?: string) => void).call(candidat.ui, texte, genre);
  } catch {
    // L'UI d'avertissement est elle-même indisponible. Rien à faire de plus :
    // il n'existe pas de canal pour signaler que le canal ne marche pas.
  }
}

/**
 * Dire que la journalisation n'a pas eu lieu.
 *
 * **Il n'y a pas de drapeau « une fois par session ».** Il y en a eu un, et sa
 * suppression ne faisait échouer aucun test : la fermeture consomme la session —
 * `sessionStartTime` repasse à zéro dans un `finally` — si bien qu'une seconde
 * fermeture sort avant d'arriver ici. Le drapeau garantissait donc ce que la
 * consommation garantissait déjà, sans qu'aucune contre-épreuve puisse le
 * distinguer. Une garde infalsifiable est décorative, même quand elle protège
 * une propriété vraie.
 *
 * La propriété réellement tenue est plus étroite, et c'est celle que le README
 * annonce : une fermeture **tente** de signaler l'indisponibilité ; la session
 * étant consommée, la même session n'en produit pas de seconde. Si l'UI est
 * elle-même indisponible, l'erreur reste non bloquante — « tente » et non
 * « avertit », parce que la livraison n'est pas garantissable.
 */
function avertirJournalIndisponible(ctx: unknown, motif: string): void {
  notifierSansJeter(ctx, `journal indisponible : ${motif}`, "warning");
}

// ---------------------------------------------------------------------------
// Mémoire portable (phase 4) — préparation hors de l'arbre, désactivée par défaut
// ---------------------------------------------------------------------------

/**
 * Le répertoire de configuration de pi, pour lire `projectMemory.enabled`. Même variable que pi.
 */
function agentDir(): string {
  return process.env["PI_CODING_AGENT_DIR"] ?? join(homedir(), ".pi", "agent");
}

/**
 * Préparer le brouillon de mémoire, sans jamais écrire dans l'arbre ni faire échouer la session.
 *
 * Désactivé par défaut : sans `projectMemory.enabled === true` (ou la variable de recette
 * `PI_PROJECT_MEMORY=1`), rien n'est fait et rien n'est dit. Un report se dit ; une préparation se dit,
 * avec la commande d'examen. La publication n'est jamais déclenchée d'ici.
 */
function preparerMemoire(
  ctx: unknown,
  cwd: string,
  declencheur: "compaction" | "fermeture" | "fin-de-run",
  entrees: unknown[],
): void {
  try {
    if (!cwd || !ecrivainActif(agentDir())) return;
    const rc = releverContexte(cwd);
    if (!rc.ok) {
      notifierSansJeter(ctx, `mémoire : rien préparé (${rc.raison})`, "warning");
      return;
    }
    const r = preparer(rc.contexte, { declencheur, entrees });
    if (!r.ok) {
      notifierSansJeter(ctx, `mémoire : préparation reportée (${r.raison}) ; le brouillon existant est conservé`, "warning");
      return;
    }
    if (r.etat === "prepare") {
      const props = r.propositions.length
        ? ` ; propositions à confirmer : ${r.propositions.join(" ; ")}`
        : "";
      notifierSansJeter(
        ctx,
        `mémoire : brouillon ${r.version} préparé (${r.chemins.join(", ")}) ; ` +
          `examiner avec bin/publier-memoire examiner <dépôt>${props}`,
        "info",
      );
    }
  } catch (e) {
    notifierSansJeter(ctx, `mémoire : préparation impossible (${e instanceof Error ? e.message : String(e)})`, "warning");
  }
}

/** Au démarrage : dire qu'un brouillon non publié existe, à jour ou périmé. Ne publie jamais. */
function signalerBrouillon(ctx: unknown, cwd: string): void {
  try {
    if (!cwd || !ecrivainActif(agentDir())) return;
    const rc = releverContexte(cwd);
    if (!rc.ok) return;
    const e = etatDuBrouillon(rc.contexte);
    if (!e.present || e.publie) return;
    notifierSansJeter(
      ctx,
      `mémoire : brouillon ${e.version} non publié, ${e.etat} (base ${e.base.slice(0, 12)}) ; ` +
        "récupérable par bin/publier-memoire examiner <dépôt>",
      e.etat === "à jour" ? "info" : "warning",
    );
  } catch {
    // jamais bloquant
  }
}

/** La taille cumulée des registres d'intégration : un changement signale qu'un run a pu intégrer. */
function tailleRegistres(racine: string): number {
  try {
    const dir = join(racine, ".pi-subagent-runs");
    let n = 0;
    for (const f of readdirSync(dir)) if (f.endsWith("-integrations.jsonl")) n += statSync(join(dir, f)).size;
    return n;
  } catch {
    return 0;
  }
}

// ---------------------------------------------------------------------------
// Extension entry point
// ---------------------------------------------------------------------------

export default function (pi: ExtensionAPI): void {
  // Session-scoped state — reset at each session_start
  let sessionStartTime = 0;
  let sessionBranch = "";
  let sessionName = "";
  let sessionCwd = "";
  let hasNamed = false;
  /** Taille des registres d'intégration au dernier relevé, pour repérer une fin de run intégré. */
  let registres = -1;

  // -------------------------------------------------------------------------
  // session_start
  // -------------------------------------------------------------------------
  pi.on("session_start", async (event, ctx) => {
    /*
     * L'état de session repart de zéro ici : une seconde session dans le même
     * processus ne doit rien hériter de la première.
     *
     * `hasNamed` est la seule exception, et elle est délibérée. Sur une reprise,
     * il ne revient pas à `false` mais à `true` : la session existante **possède
     * déjà son nom**, et c'est un fait durable, pas un compteur de passage. Le
     * remettre à zéro rendait la session reprise renommable au premier prompt
     * suivant, ce que le README interdit — et le test de reprise ne le voyait
     * pas, parce qu'il ne vérifiait que la fermeture.
     */
    sessionStartTime = 0;
    sessionBranch = "";
    sessionName = "";
    sessionCwd = "";
    hasNamed = false;

    if (event.reason === "resume") {
      hasNamed = true;
      signalerBrouillon(ctx, ctx.cwd);
      return;
    }

    sessionStartTime = Date.now();
    sessionCwd = ctx.cwd;

    try {
      // git-launch: outside-recovery
      // Nommage de session, asynchrone, hors de toute fenêtre de reconstruction.
      const result = await pi.exec("git", ["branch", "--show-current"], {
        cwd: sessionCwd,
        timeout: 5_000,
      });
      const branch = result.stdout.trim();
      if (result.code === 0 && branch) {
        sessionBranch = branch;
      }
    } catch {
      // Not a git repo, git not installed, or timeout — silently skip
    }

    signalerBrouillon(ctx, sessionCwd);
  });

  // -------------------------------------------------------------------------
  // before_agent_start — name the session on the first user message
  // -------------------------------------------------------------------------
  pi.on("before_agent_start", (event, ctx) => {
    if (hasNamed) return;
    hasNamed = true;

    try {
      const prompt = (event as Record<string, unknown>)["prompt"] as string | undefined;
      const msgPart = prompt ? truncate(prompt, 40) : "(new session)";
      sessionName = sessionBranch ? `${sessionBranch} — ${msgPart}` : msgPart;

      pi.setSessionName(sessionName);

      if (ctx.hasUI) {
        ctx.ui.setStatus("journal", `📓 ${sessionName}`);
      }
    } catch {
      // Never surface naming errors
    }
  });

  // -------------------------------------------------------------------------
  // Mémoire portable : compaction et fin de run intégré préparent le brouillon
  // -------------------------------------------------------------------------
  pi.on("session_before_compact", (_event, ctx) => {
    try {
      preparerMemoire(ctx, ctx.cwd, "compaction", ctx.sessionManager.getEntries() as unknown[]);
    } catch {
      // Une compaction ne dépend jamais de la mémoire.
    }
    return undefined;
  });

  pi.on("turn_end", (_event, ctx) => {
    try {
      if (!ecrivainActif(agentDir())) return;
      const rc = releverContexte(ctx.cwd);
      if (!rc.ok) return;
      const t = tailleRegistres(rc.contexte.racine);
      const avant = registres;
      registres = t;
      // Premier relevé : référence. Ensuite, un registre qui a grandi et plus aucun run ouvert.
      if (avant < 0 || t === avant) return;
      if (runOuvert(rc.contexte).length > 0) {
        registres = avant;
        return;
      }
      preparerMemoire(ctx, ctx.cwd, "fin-de-run", ctx.sessionManager.getEntries() as unknown[]);
    } catch {
      // jamais bloquant
    }
  });

  // -------------------------------------------------------------------------
  // session_shutdown
  // -------------------------------------------------------------------------
  pi.on("session_shutdown", async (_event, ctx) => {
    // La mémoire d'abord, indépendante du journal : une erreur de l'un ne prive pas l'autre.
    try {
      preparerMemoire(ctx, ctx.cwd ?? sessionCwd, "fermeture", ctx.sessionManager.getEntries() as unknown[]);
    } catch {
      // jamais bloquant
    }
    try {
      // If session_start never ran (e.g., "resume" reason), nothing to log
      if (sessionStartTime === 0) return;

      const durationMs = Date.now() - sessionStartTime;
      const entries = ctx.sessionManager.getEntries() as unknown[];
      const info = extractSessionInfo(entries);

      const rawName = sessionName || info.firstUserMessage || "(unnamed session)";
      const name = truncate(rawName, 60);

      const entry = buildJournalEntry(
        new Date(sessionStartTime),
        name,
        sessionBranch,
        durationMs,
        info,
      );

      const echec = await appendJournal(entry);

      if (!echec) {
        // Même primitive que l'avertissement : une UI qui jette ici ferait
        // tomber la fermeture dans le `catch` extérieur, qui annoncerait alors
        // un journal indisponible alors qu'il vient d'être écrit.
        notifierSansJeter(ctx, "Session logged to journal.md", "info");
      } else {
        avertirJournalIndisponible(ctx, echec);
      }
    } catch (e) {
      /*
       * Tout ce qui empêche la journalisation se dit, pas seulement l'écriture.
       *
       * Ce `catch` était vide : une erreur dans `getEntries()`, dans
       * `extractSessionInfo` ou dans la construction de l'entrée supprimait la
       * trace entière sans un mot. L'écriture, elle, était déjà visible — d'où
       * l'illusion que le point était clos.
       *
       * Le silence reste acceptable là où il n'empêche rien : la détection de
       * branche est une métadonnée facultative, et le nommage a son repli. Ici,
       * rien n'est écrit du tout.
       */
      avertirJournalIndisponible(ctx, e instanceof Error ? e.message : String(e));
    } finally {
      // Une fermeture consomme la session : une seconde ne rejournalise pas.
      sessionStartTime = 0;
    }
  });
}
