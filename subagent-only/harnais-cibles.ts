/**
 * harnais-cibles — ce que les autres harnais reçoivent des sources canoniques `.agents/` (phase 4, B5).
 *
 * Pur et déterministe : à sources égales, mêmes octets. `bin/generer-harnais` écrit ; le mode
 * `--verifier`, les tests et `/check-config` comparent. Aucune écriture hors des sorties désignées, et
 * aucune hors du dépôt donné : ni `~/.claude`, ni `~/.codex`, ni `~/.agents`.
 *
 * Formats vérifiés sur la documentation officielle des éditeurs le 4-12-2026 (références dans
 * `REFERENCES_FORMATS`), et seulement eux :
 *
 *   Claude Code   `.claude/skills/<nom>` : lien vers `.agents/skills/<nom>` (dossier lié admis, lu une
 *                 fois) ; `.claude/agents/<rôle>.md` : frontmatter `name`, `description`, `tools`
 *                 (liste séparée par des virgules) ; `model` omis, donc hérité.
 *   Codex         skills : lus nativement dans `.agents/skills` du dépôt — rien à générer ;
 *                 `.codex/agents/<rôle>.toml` : `name`, `description`, `developer_instructions`
 *                 requis ; `features.shell_tool = false` pour un rôle sans shell. Le bac à sable n'est
 *                 pas réglable par agent : la lecture seule d'un rôle n'est PAS exprimable ici.
 *   OpenCode      skills : lus nativement dans `.agents/skills` — rien à générer ;
 *                 `.opencode/agents/<rôle>.md` : `description`, `mode: subagent`, `permissions` en
 *                 règles `action/resource/effect` (`edit` et `shell` refusés selon les outils du rôle).
 *
 * Ce qui ne se traduit pas, et qui est dit plutôt que deviné : les modèles (identifiants pi sans
 * correspondance), les extensions pi, le plafond de tours, l'outil `submit` et son enveloppe.
 */
import { constants, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { destinationDansArbre } from "./destinations.ts";
import { dossierRoles, dossierSkills } from "./emplacements.ts";

interface Role {
  name: string;
  description: string;
  tools: string[];
}

/**
 * Le frontmatter d'un rôle, réduit aux trois champs traduits. Lu ici plutôt que par `agents.ts`, dont
 * les imports `.js` ne se chargent pas sous Node seul : le générateur doit tourner sans chargeur.
 * Un champ requis absent ou illisible refuse, plutôt que de générer un rôle incomplet.
 */
export function lireRole(fichier: string): Role {
  const texte = readFileSync(fichier, "utf-8");
  const m = /^---\n([\s\S]*?)\n---/.exec(texte);
  if (!m) throw new Error(`${fichier} : frontmatter absent`);
  const champ = (k: string) => new RegExp(`^${k}:\\s*(.*)$`, "m").exec(m[1])?.[1]?.trim();
  const name = champ("name");
  const description = champ("description");
  const outils = champ("tools");
  if (!name || !description || outils === undefined) throw new Error(`${fichier} : name, description ou tools absent`);
  const l = /^\[(.*)\]$/.exec(outils);
  if (!l) throw new Error(`${fichier} : tools n'est pas une liste [a, b]`);
  return { name, description, tools: l[1].split(",").map((x) => x.trim()).filter(Boolean) };
}

export const REFERENCES_FORMATS = {
  "claude-skills": "code.claude.com/docs/en/skills — emplacement projet .claude/skills/<nom>/SKILL.md, dossiers liés admis",
  "claude-agents": "code.claude.com/docs/en/sub-agents — name et description requis, tools en liste, champ inconnu ignoré",
  "codex-skills": "developers.openai.com/codex/skills — Codex lit .agents/skills du dépôt",
  "codex-agents": "developers.openai.com/codex/subagents — .codex/agents/<nom>.toml, name, description, developer_instructions",
  "opencode-skills": "opencode.ai/docs/skills — OpenCode lit .agents/skills du projet",
  "opencode-agents": "opencode.ai/docs/agents — .opencode/agents/<nom>.md, description, mode, permissions",
} as const;

/** Les seuls préfixes où le générateur écrit, relatifs à la racine du dépôt. */
export const SORTIES_DESIGNEES = [".claude/skills", ".claude/agents", ".codex/agents", ".opencode/agents"] as const;

export type Cible =
  | { genre: "lien"; chemin: string; vers: string }
  | { genre: "fichier"; chemin: string; contenu: string };

const ENTETE = (source: string) => `généré par bin/generer-harnais depuis ${source} — ne pas éditer à la main`;

const OUTILS_CLAUDE: Record<string, string> = {
  read: "Read",
  grep: "Grep",
  find: "Glob",
  ls: "Glob",
  bash: "Bash",
  edit: "Edit",
  write: "Write",
};

function corpsDuRole(fichier: string): string {
  const texte = readFileSync(fichier, "utf-8");
  const m = /^---\n[\s\S]*?\n---\n?/.exec(texte);
  return (m ? texte.slice(m[0].length) : texte).replace(/^\n+/, "");
}

const yamlChaine = (s: string) => JSON.stringify(s);
const tomlChaine = (s: string) => JSON.stringify(s);
/** Chaîne TOML multiligne littérale ; refusée si le texte contient le délimiteur. */
function tomlLitteral(s: string): string {
  if (s.includes("'''")) throw new Error("instructions contenant ''' : non représentables en chaîne TOML littérale");
  return `'''\n${s}'''`;
}

export function cibles(racine: string): Cible[] {
  const out: Cible[] = [];
  const skills = dossierSkills(racine);
  for (const nom of readdirSync(skills).sort()) {
    if (!existsSync(join(skills, nom, "SKILL.md"))) continue;
    out.push({ genre: "lien", chemin: `.claude/skills/${nom}`, vers: `../../.agents/skills/${nom}` });
  }
  const dr = dossierRoles(racine);
  const roles = readdirSync(dr).filter((f) => f.endsWith(".md")).sort().map((f) => ({ f, r: lireRole(join(dr, f)) }));
  for (const { f, r } of roles) {
    const source = `.agents/agents/${f}`;
    const corps = corpsDuRole(join(dr, f));
    const outils = [...new Set(r.tools.map((t) => OUTILS_CLAUDE[t]).filter((t): t is string => !!t))];
    const ecrit = r.tools.includes("edit") || r.tools.includes("write");
    const shell = r.tools.includes("bash");

    out.push({
      genre: "fichier",
      chemin: `.claude/agents/${r.name}.md`,
      contenu:
        `---\nname: ${r.name}\ndescription: ${yamlChaine(r.description)}\n` +
        (outils.length ? `tools: ${outils.join(", ")}\n` : "") +
        `---\n\n<!-- ${ENTETE(source)} -->\n\n${corps}`,
    });
    out.push({
      genre: "fichier",
      chemin: `.codex/agents/${r.name}.toml`,
      contenu:
        `# ${ENTETE(source)}\n# Bac à sable hérité de la session parente : la lecture seule n'est pas réglable par agent.\n` +
        `name = ${tomlChaine(r.name)}\ndescription = ${tomlChaine(r.description)}\n` +
        `developer_instructions = ${tomlLitteral(corps)}\n` +
        (shell ? "" : `\n[features]\nshell_tool = false\n`),
    });
    const perms: string[] = [];
    if (!ecrit) perms.push("  - action: edit\n    resource: \"*\"\n    effect: deny");
    if (!shell) perms.push("  - action: shell\n    resource: \"*\"\n    effect: deny");
    out.push({
      genre: "fichier",
      chemin: `.opencode/agents/${r.name}.md`,
      contenu:
        `---\ndescription: ${yamlChaine(r.description)}\nmode: subagent\n` +
        (perms.length ? `permissions:\n${perms.join("\n")}\n` : "") +
        `---\n\n<!-- ${ENTETE(source)} -->\n\n${corps}`,
    });
  }
  for (const c of out) {
    if (!SORTIES_DESIGNEES.some((p) => c.chemin.startsWith(`${p}/`)) || c.chemin.includes("..")) {
      throw new Error(`cible hors des sorties désignées : ${c.chemin}`);
    }
  }
  return out;
}

/**
 * Écrit les sorties désignées. Toutes les destinations réelles sont vérifiées AVANT la première
 * écriture (parents réels sous la racine, aucun lien sur le chemin, fichier final ordinaire à lien
 * unique, ou lien attendu) : un seul refus, et rien n'est écrit.
 */
export function ecrireSorties(racine: string): { ok: true; ecrites: number } | { ok: false; refus: string[] } {
  const liste = cibles(racine);
  const refus: string[] = [];
  for (const c of liste) {
    const v = destinationDansArbre(racine, c.chemin, { lien: c.genre === "lien" });
    if (!v.ok) refus.push(v.raison);
  }
  if (refus.length > 0) return { ok: false, refus };
  for (const c of liste) {
    const p = join(racine, c.chemin);
    mkdirSync(dirname(p), { recursive: true });
    if (c.genre === "lien") {
      let present = false;
      try {
        present = lstatSync(p).isSymbolicLink() && readlinkSync(p) === c.vers;
      } catch {
        present = false;
      }
      if (!present) {
        // Une sortie désignée est remplacée par le générateur, et rien d'autre ne l'est.
        rmSync(p, { force: true, recursive: false });
        symlinkSync(c.vers, p);
      }
    } else {
      // O_NOFOLLOW : un lien posé entre la vérification et l'écriture fait échouer l'écriture.
      writeFileSync(p, c.contenu, { encoding: "utf-8", flag: constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_NOFOLLOW });
    }
  }
  return { ok: true, ecrites: liste.length };
}

export interface Ecart {
  chemin: string;
  motif: "absent" | "différent" | "orphelin" | "genre";
}

/** Ce qui, sur disque, diffère de ce que les sources donneraient. Ne modifie rien. */
export function ecarts(racine: string): Ecart[] {
  const attendues = cibles(racine);
  const r: Ecart[] = [];
  const connus = new Set(attendues.map((c) => c.chemin));
  for (const c of attendues) {
    const p = join(racine, c.chemin);
    let st;
    try {
      st = lstatSync(p);
    } catch {
      r.push({ chemin: c.chemin, motif: "absent" });
      continue;
    }
    if (c.genre === "lien") {
      if (!st.isSymbolicLink()) r.push({ chemin: c.chemin, motif: "genre" });
      else if (readlinkSync(p) !== c.vers) r.push({ chemin: c.chemin, motif: "différent" });
    } else if (!st.isFile()) r.push({ chemin: c.chemin, motif: "genre" });
    else if (readFileSync(p, "utf-8") !== c.contenu) r.push({ chemin: c.chemin, motif: "différent" });
  }
  for (const d of SORTIES_DESIGNEES) {
    const dir = join(racine, d);
    if (!existsSync(dir)) continue;
    for (const n of readdirSync(dir).sort()) {
      const chemin = `${d}/${n}`;
      if (!connus.has(chemin)) r.push({ chemin, motif: "orphelin" });
    }
  }
  return r;
}
