/**
 * Phase 5, étape 1 — la lignée d'un artefact de délégation.
 *
 * Deux champs que l'artefact ne portait pas, et sans lesquels rien ne relie une
 * revue à la tâche qu'elle juge (CHANTIER § 7) :
 *
 * - `parentArtifact` : l'artefact de la délégation à laquelle celle-ci répond.
 *   Dérivé de la séquence des délégations, jamais demandé au modèle. Un reviewer
 *   répond au dernier writer qui a changé l'arbre ; un writer relancé répond à
 *   la revue non approuvée qui le précède immédiatement. Tout le reste : `null`.
 *   Une écriture inline de l'orchestrateur n'a pas d'artefact : le parent d'une
 *   revue qui la suit est `null`, pas un nom inventé.
 *
 * - `skills` : ce qui a été réellement injecté dans le prompt de l'enfant, relevé
 *   au point d'injection (`buildSpawnPlan`), avec l'empreinte du fichier source
 *   et celle de la tranche injectée. Une skill déclarée mais vide après
 *   découpage n'est pas injectée, donc absente.
 *
 * `FORME_ARTEFACT` numérote la forme : 2 porte les deux champs ; un artefact
 * sans `forme` est de forme 1 et se lit sans erreur, champs « non relevés ».
 */
import { createHash } from "node:crypto";

export const FORME_ARTEFACT = 2;
export const NON_RELEVE = "non relevé" as const;

export type RoleSkill = "mechanism" | "domain";

export interface SkillInjectee {
  name: string;
  /** Rôle de la skill dans le prompt : définitions de mécanisme ou barème de domaine. */
  role: RoleSkill;
  /** Mode de découpage appliqué (`full`, `authoring`…). */
  mode: string;
  /** SHA-256 du SKILL.md source, tel que lu au moment de l'injection. */
  source_sha256: string;
  /** SHA-256 de la tranche effectivement injectée. */
  sha256: string;
  /** Octets UTF-8 de la tranche injectée. */
  octets: number;
  /** Estimation en tokens, même règle que `estimatedInputTokens` du plan. */
  tokens: number;
}

export function sha256(texte: string): string {
  return createHash("sha256").update(texte, "utf8").digest("hex");
}

/** La règle d'estimation du plan, appliquée à une seule tranche. */
export function estimerTokens(caracteres: number): number {
  return Math.round((caracteres / 4) * 0.82);
}

export function skillInjectee(name: string, role: RoleSkill, mode: string, source: string, tranche: string): SkillInjectee {
  return {
    name,
    role,
    mode,
    source_sha256: sha256(source),
    sha256: sha256(tranche),
    octets: Buffer.byteLength(tranche, "utf8"),
    tokens: estimerTokens(tranche.length),
  };
}

/** Ce qu'il faut savoir d'une délégation passée pour en dériver la lignée. */
export interface Lien {
  /** Rôle d'enveloppe (`reviewer`, `worker`…), pas le nom de la variante. */
  role: string;
  readOnly: boolean;
  produced: boolean;
  changedFiles: readonly string[];
  /** Nom de fichier de l'artefact ; absent pour une écriture inline de l'orchestrateur. */
  artifact?: string;
  verdict?: string;
}

const REVUES_NON_APPROUVEES = new Set(["needs_rework", "blocked"]);

/**
 * Le parent d'une délégation sur le point de partir, lu dans la vue qu'elle
 * a sous les yeux (la lane pour un rôle de lane, la séquence entière sinon).
 */
export function parentArtifactDe(role: string, readOnly: boolean, vue: readonly Lien[]): string | null {
  if (role === "reviewer") {
    for (let i = vue.length - 1; i >= 0; i--) {
      const d = vue[i];
      if (!d.readOnly && d.changedFiles.length > 0) return d.artifact ?? null;
    }
    return null;
  }
  if (!readOnly) {
    const d = vue[vue.length - 1];
    if (d && d.role === "reviewer" && d.produced && d.verdict && REVUES_NON_APPROUVEES.has(d.verdict)) return d.artifact ?? null;
    return null;
  }
  return null;
}

export interface Lignee {
  forme: number;
  parentArtifact: string | null | typeof NON_RELEVE;
  skills: SkillInjectee[] | typeof NON_RELEVE;
}

/** Lecture tolérante : un artefact historique se lit sans erreur, et rien n'est inventé. */
export function lireLignee(artefact: unknown): Lignee {
  const a = (artefact && typeof artefact === "object" ? artefact : {}) as Record<string, unknown>;
  const forme = typeof a.forme === "number" ? a.forme : 1;
  const parent = Object.hasOwn(a, "parentArtifact")
    ? (typeof a.parentArtifact === "string" || a.parentArtifact === null ? (a.parentArtifact as string | null) : NON_RELEVE)
    : NON_RELEVE;
  const skills = Array.isArray(a.skills) ? (a.skills as SkillInjectee[]) : NON_RELEVE;
  return { forme, parentArtifact: parent, skills };
}
