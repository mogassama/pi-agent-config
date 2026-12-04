/**
 * emplacements — où vivent les skills et les rôles dans le dépôt de configuration (phase 4, B5).
 *
 * Sources canoniques, alignées sur le suivi : `.agents/skills/<nom>/SKILL.md` et
 * `.agents/agents/<rôle>.md`. Elles viennent de `skills/` et de `subagent-only/agents/` par `git mv`,
 * histoire gardée. pi les charge par le tableau `skills` de `settings.json` (chemins relatifs au
 * répertoire de configuration) ; les autres harnais reçoivent des sorties générées par
 * `bin/generer-harnais`, jamais une copie tenue à la main.
 *
 * Un seul endroit pour ces deux chemins : un lecteur qui les recompose à la main est la façon dont un
 * déplacement se perd en silence.
 */
import { join } from "node:path";

export const DOSSIER_SKILLS = ".agents/skills";
export const DOSSIER_ROLES = ".agents/agents";

export const dossierSkills = (agentDir: string): string => join(agentDir, ".agents", "skills");
export const dossierRoles = (agentDir: string): string => join(agentDir, ".agents", "agents");
