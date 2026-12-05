/**
 * Phase 5, étape 1 — `parentArtifact` et skills effectivement injectées.
 *
 * P5-L1 à P5-L4 : la règle de lignée, sur des séquences de délégations.
 * P5-S1 à P5-S3 : le relevé des skills au point d'injection, sur un vrai
 *   `buildSpawnPlan` et un dossier de skills jetable.
 * P5-H1, P5-H2 : la lecture des artefacts historiques, sans les nouveaux champs.
 * P5-A1 : l'artefact écrit par `dispatch` porte la forme, le parent et les skills (lecture du source).
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";

import { FORME_ARTEFACT, lireLignee, NON_RELEVE, parentArtifactDe, type Lien } from "../subagent-only/lignee.ts";
import { buildSpawnPlan } from "../subagent-only/spawn-args.ts";
import type { AgentDefinition } from "../subagent-only/agents.ts";

type Preuve = (t: TestContext) => Promise<void> | void;
function couverture(id: string, titre: string, fn: Preuve): void {
  test(`L0 COUV ${id} — ${titre}`, fn);
}
function propriete(vrai: boolean, message: string): void {
  assert.ok(vrai, `PROPRIÉTÉ — ${message}`);
}
function precondition(vrai: boolean, message: string): void {
  assert.ok(vrai, `PRÉCONDITION — ${message}`);
}

const ICI = dirname(fileURLToPath(import.meta.url));
const RACINE = join(ICI, "..");
const jetables: string[] = [];
test.after(() => { for (const d of jetables) rmSync(d, { recursive: true, force: true }); });

const ecriture = (role: string, artifact: string | undefined, changed: string[]): Lien =>
  ({ role, readOnly: false, produced: true, changedFiles: changed, ...(artifact ? { artifact } : {}) });
const revue = (artifact: string, verdict: string): Lien =>
  ({ role: "reviewer", readOnly: true, produced: true, changedFiles: [], artifact, verdict });
const scout = (artifact: string): Lien => ({ role: "scout", readOnly: true, produced: true, changedFiles: [], artifact });

couverture("P5-L1", "un reviewer répond au dernier writer qui a changé l'arbre, pas à un scout ni à un writer sans écriture", () => {
  const vue = [ecriture("worker", "r-01-worker.json", ["a.py"]), scout("r-02-scout.json"), ecriture("worker", "r-03-worker.json", [])];
  propriete(parentArtifactDe("reviewer", true, vue) === "r-01-worker.json", "le parent est r-01-worker.json");
});

couverture("P5-L2", "une revue après une écriture inline de l'orchestrateur a un parent nul, jamais inventé", () => {
  const vue = [ecriture("worker", "r-01-worker.json", ["a.py"]), ecriture("orchestrator", undefined, ["b.py"])];
  propriete(parentArtifactDe("reviewer", true, vue) === null, "parent nul après une écriture inline");
  propriete(parentArtifactDe("reviewer", true, []) === null, "parent nul sans écriture");
});

couverture("P5-L3", "un writer relancé répond à la revue non approuvée qui le précède immédiatement", () => {
  for (const v of ["needs_rework", "blocked"]) {
    propriete(parentArtifactDe("worker", false, [ecriture("worker", "r-01-worker.json", ["a.py"]), revue("r-02-reviewer.json", v)]) === "r-02-reviewer.json",
      `${v} : le parent est la revue`);
  }
  propriete(parentArtifactDe("worker", false, [revue("r-02-reviewer.json", "approved")]) === null, "approved : parent nul");
  propriete(parentArtifactDe("worker", false, [revue("r-02-reviewer.json", "needs_rework"), scout("r-03-scout.json")]) === null,
    "une revue qui n'est pas la dernière délégation n'est pas le parent");
});

couverture("P5-L4", "un rôle en lecture autre que reviewer n'a pas de parent", () => {
  propriete(parentArtifactDe("scout", true, [ecriture("worker", "r-01-worker.json", ["a.py"])]) === null, "scout : parent nul");
});

function dossierSkills(): { agentDir: string; longue: string; courte: string } {
  const agentDir = mkdtempSync(join(tmpdir(), "p5-lignee-"));
  jetables.push(agentDir);
  const longue = "---\nname: python-engineering\ndescription: d\n---\n\n# Corps\n\nTexte long.\n\n## Review delta\n\n| Sévérité | Cas |\n|---|---|\n| HIGH | x |\n";
  const courte = "---\nname: vide\ndescription: d\n---\n";
  for (const [nom, texte] of [["python-engineering", longue], ["vide", courte]] as const) {
    mkdirSync(join(agentDir, ".agents", "skills", nom), { recursive: true });
    writeFileSync(join(agentDir, ".agents", "skills", nom, "SKILL.md"), texte);
  }
  return { agentDir, longue, courte };
}

function reviewer(skills: string[]): AgentDefinition {
  return {
    name: "reviewer", description: "", model: "anthropic/claude-sonnet-5", fallbackModels: [], tools: ["read", "ls", "submit"],
    extensions: [], skills, mechanism: [], sliceMode: "full", keepTranscript: true, prompt: "rôle", body: "", path: "/dev/null",
    contextFiles: false, projectBrief: false, session: "ephemeral", maxTurns: 10, timeoutMs: 60_000,
  } as unknown as AgentDefinition;
}

const sha = (t: string) => createHash("sha256").update(t, "utf8").digest("hex");

couverture("P5-S1", "chaque skill relevée porte l'empreinte exacte de la tranche passée à pi et celle de son fichier source", () => {
  const { agentDir, longue } = dossierSkills();
  const ctx = { agentDir, selfDir: join(RACINE, "subagent-only"), runId: "r", cwd: agentDir };
  const plan = buildSpawnPlan(reviewer(["python-engineering"]), "juger", ctx as never);
  precondition(plan.skillsInjectees.length === 1, "une skill relevée");
  const s = plan.skillsInjectees[0];
  const tranches = plan.args.filter((_, i) => i > 0 && plan.args[i - 1] === "--append-system-prompt");
  propriete(tranches.some((t) => sha(t) === s.sha256), "l'empreinte relevée est celle d'un texte réellement passé à pi");
  propriete(s.source_sha256 === sha(longue), "l'empreinte source est celle du SKILL.md");
  propriete(s.name === "python-engineering" && s.role === "domain" && s.mode === "full", "nom, rôle et mode");
  propriete(s.octets > 0 && s.tokens === Math.round((tranches.find((t) => sha(t) === s.sha256)!.length / 4) * 0.82), "octets et tokens");
});

couverture("P5-S2", "une skill déclarée dont la tranche est vide n'est pas injectée, donc absente du relevé", () => {
  const { agentDir } = dossierSkills();
  const ctx = { agentDir, selfDir: join(RACINE, "subagent-only"), runId: "r", cwd: agentDir };
  const plan = buildSpawnPlan(reviewer(["python-engineering", "vide"]), "juger", ctx as never);
  propriete(plan.skillsInjectees.map((s) => s.name).join(",") === "python-engineering", "seule la skill injectée est relevée");
});

couverture("P5-S3", "la variante d'une skill change l'empreinte source relevée : la concision se vérifie sur l'artefact", () => {
  const a = dossierSkills();
  const ctx = { agentDir: a.agentDir, selfDir: join(RACINE, "subagent-only"), runId: "r", cwd: a.agentDir };
  const avant = buildSpawnPlan(reviewer(["python-engineering"]), "juger", ctx as never).skillsInjectees[0];
  writeFileSync(join(a.agentDir, ".agents", "skills", "python-engineering", "SKILL.md"), a.longue.replace("Texte long.", "Court."));
  const apres = buildSpawnPlan(reviewer(["python-engineering"]), "juger", ctx as never).skillsInjectees[0];
  propriete(avant.source_sha256 !== apres.source_sha256 && apres.tokens < avant.tokens, "empreinte source différente, tokens en baisse");
});

couverture("P5-H1", "un artefact historique sans forme ni lignée se lit sans erreur, champs non relevés", () => {
  const ancien = { runId: "192ebd", role: "reviewer", model: "anthropic/claude-sonnet-5", task: "t", injectedTokens: 4850 };
  const l = lireLignee(ancien);
  propriete(l.forme === 1 && l.parentArtifact === NON_RELEVE && l.skills === NON_RELEVE, "forme 1, parent et skills non relevés");
  const n = lireLignee({ forme: FORME_ARTEFACT, parentArtifact: null, skills: [] });
  propriete(n.forme === 2 && n.parentArtifact === null && Array.isArray(n.skills), "forme 2 : parent nul et liste vide restent tels quels");
  propriete(lireLignee(null).forme === 1 && lireLignee("x").parentArtifact === NON_RELEVE, "une valeur qui n'est pas un objet se lit aussi");
});

couverture("P5-H2", "les artefacts historiques de la suite se lisent tous, sans lignée inventée", () => {
  const dossier = join(RACINE, "tests", "fixtures");
  const vus: string[] = [];
  const parcourir = (d: string): void => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) parcourir(p);
      else if (/-\d\d-[a-z-]+\.json$/.test(e.name)) vus.push(p);
    }
  };
  parcourir(dossier);
  precondition(vus.length >= 10, `au moins dix artefacts historiques (${vus.length})`);
  for (const p of vus) {
    const l = lireLignee(JSON.parse(readFileSync(p, "utf-8")));
    propriete(l.forme === 1 ? l.parentArtifact === NON_RELEVE && l.skills === NON_RELEVE : true, `${p} : rien d'inventé`);
  }
});

couverture("P5-A1", "l'artefact écrit par dispatch porte forme, parent et skills relevées par le plan", () => {
  const src = readFileSync(join(RACINE, "subagent-only", "dispatch.ts"), "utf-8");
  propriete(src.includes("forme: FORME_ARTEFACT,") && src.includes("parentArtifact: opts.parentArtifact ?? null,")
    && src.includes("skills: plan.skillsInjectees,"), "les trois champs sont écrits");
  const ext = readFileSync(join(RACINE, "extensions", "subagent", "index.ts"), "utf-8");
  propriete((ext.match(/parentArtifactDe\(/g) ?? []).length === 2, "les deux chemins de délégation dérivent le parent");
});
