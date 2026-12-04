/**
 * l0-agents-dossier.test.ts — phase 4, B5 et B6 : les sources canoniques sous `.agents/`, la
 * génération limitée aux sorties désignées, et le contrôle de `.agents/memory/` dans les deux régimes.
 *
 * Mutants : tests/l0-mutants.json, entrées « P4-AG ».
 */
import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { cibles, ecarts, lireRole, SORTIES_DESIGNEES } from "../subagent-only/harnais-cibles.ts";
import { verifierMemoire, formaterHandoff, formaterEntree, EN_TETE_DECISIONS, EN_TETE_LEARNINGS } from "../extensions/pi-session-journal/memoire.ts";

type Preuve = (t: TestContext) => Promise<void> | void;
function couverture(id: string, titre: string, fn: Preuve): void {
  test(`L0 COUV ${id} — ${titre}`, fn);
}
function propriete(vrai: boolean, message: string): void {
  assert.ok(vrai, `PROPRIÉTÉ — ${message}`);
}

const REPO = join(import.meta.dirname, "..");
const jetables: string[] = [];
test.after(() => {
  for (const d of jetables) rmSync(d, { recursive: true, force: true });
});
const jetable = (p: string) => {
  const d = realpathSync(mkdtempSync(join(tmpdir(), p)));
  jetables.push(d);
  return d;
};

/** Une copie des seules sources que le générateur lit. */
function copieSources(): string {
  const d = jetable("p4-agents-");
  mkdirSync(join(d, ".agents"), { recursive: true });
  cpSync(join(REPO, ".agents", "skills"), join(d, ".agents", "skills"), { recursive: true });
  cpSync(join(REPO, ".agents", "agents"), join(d, ".agents", "agents"), { recursive: true });
  return d;
}

const generer = (racine: string, ...a: string[]) =>
  spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", join(REPO, "bin", "generer-harnais"), ...a, racine], { encoding: "utf-8" });

// ============================================================================ sources canoniques

couverture("P4-AG1", "les sources canoniques sont sous .agents/, les anciens emplacements ont disparu, pi les charge par settings", () => {
  propriete(existsSync(join(REPO, ".agents", "skills", "tdd", "SKILL.md")), "skills sous .agents/skills");
  propriete(existsSync(join(REPO, ".agents", "agents", "worker.md")), "rôles sous .agents/agents");
  propriete(!existsSync(join(REPO, "skills")) && !existsSync(join(REPO, "subagent-only", "agents")), "anciens emplacements absents");
  const s = JSON.parse(readFileSync(join(REPO, "settings.json"), "utf-8")) as { skills?: string[] };
  propriete(Array.isArray(s.skills) && s.skills.includes(".agents/skills"), "settings.json charge .agents/skills");
});

// ============================================================================ génération

couverture("P4-AG2", "les sorties versionnées sont exactement celles des sources : génération déterministe, aucun écart", () => {
  propriete(ecarts(REPO).length === 0, `aucun écart : ${JSON.stringify(ecarts(REPO).slice(0, 3))}`);
  const a = JSON.stringify(cibles(REPO));
  const b = JSON.stringify(cibles(REPO));
  propriete(a === b, "deux calculs, mêmes octets");
  const d = copieSources();
  propriete(generer(d).status === 0 && ecarts(d).length === 0, "une génération fraîche est conforme");
  for (const c of cibles(REPO)) {
    const p = join(d, c.chemin);
    if (c.genre === "lien") propriete(lstatSync(p).isSymbolicLink() && readlinkSync(p) === c.vers, `lien ${c.chemin}`);
    else propriete(readFileSync(p, "utf-8") === readFileSync(join(REPO, c.chemin), "utf-8"), `octets identiques : ${c.chemin}`);
  }
});

couverture("P4-AG3", "le générateur n'écrit que dans les sorties désignées et refuse un nom qui en sortirait", () => {
  for (const c of cibles(REPO)) {
    propriete(SORTIES_DESIGNEES.some((p) => c.chemin.startsWith(`${p}/`)) && !c.chemin.includes(".."), `cible désignée : ${c.chemin}`);
  }
  const d = copieSources();
  writeFileSync(join(d, ".agents", "agents", "evade.md"), "---\nname: ../../evade\ndescription: x\ntools: [read]\n---\n\ncorps\n");
  let refuse = false;
  try {
    cibles(d);
  } catch {
    refuse = true;
  }
  propriete(refuse, "un rôle dont le nom sortirait des sorties désignées est refusé");
  const r = generer(d);
  propriete(r.status === 2 && !existsSync(join(d, "evade.md")) && !existsSync(join(d, ".claude")), "rien n'est écrit");
});

couverture("P4-AG4", "la vérification compare sans écrire ; un orphelin est signalé, jamais supprimé", () => {
  const d = copieSources();
  generer(d);
  writeFileSync(join(d, ".claude", "agents", "orphelin.md"), "x\n");
  writeFileSync(join(d, ".claude", "agents", "worker.md"), "altéré\n");
  const r = generer(d, "--verifier");
  propriete(r.status === 1 && /orphelin\s+\.claude\/agents\/orphelin\.md/.test(r.stdout) && /différent\s+\.claude\/agents\/worker\.md/.test(r.stdout), "écarts signalés");
  propriete(readFileSync(join(d, ".claude", "agents", "worker.md"), "utf-8") === "altéré\n", "vérifier n'écrit rien");
  generer(d);
  propriete(existsSync(join(d, ".claude", "agents", "orphelin.md")), "l'orphelin n'est pas supprimé");
});

couverture("P4-AG5", "chaque cible traduit le rôle : outils, lecture seule et shell selon les outils du rôle", () => {
  const worker = lireRole(join(REPO, ".agents", "agents", "worker.md"));
  const reviewer = lireRole(join(REPO, ".agents", "agents", "reviewer.md"));
  precondition(worker.tools.includes("write") && !reviewer.tools.includes("write") && !reviewer.tools.includes("bash"), "worker écrit, reviewer non");
  // Le contenu calculé par le générateur, pas les fichiers versionnés : c'est la traduction qui est éprouvée.
  const calcule = new Map(cibles(REPO).flatMap((c) => (c.genre === "fichier" ? [[c.chemin, c.contenu] as const] : [])));
  const lire = (p: string) => calcule.get(p) ?? "";
  propriete(/^tools: .*Write/m.test(lire(".claude/agents/worker.md")) && !/Write|Edit|Bash/.test(/^tools: (.*)$/m.exec(lire(".claude/agents/reviewer.md"))?.[1] ?? ""), "Claude Code : outils traduits");
  propriete(/action: edit\n\s+resource: "\*"\n\s+effect: deny/.test(lire(".opencode/agents/reviewer.md")) && !/action: edit/.test(lire(".opencode/agents/worker.md")), "OpenCode : édition refusée au seul rôle sans écriture");
  propriete(/shell_tool = false/.test(lire(".codex/agents/reviewer.toml")) && !/shell_tool/.test(lire(".codex/agents/worker.toml")), "Codex : shell coupé au seul rôle sans shell");
  propriete(/^developer_instructions = '''/m.test(lire(".codex/agents/worker.toml")) && /^name = "worker"$/m.test(lire(".codex/agents/worker.toml")), "Codex : champs requis");
});
function precondition(vrai: boolean, message: string): void {
  assert.ok(vrai, `PRÉCONDITION — ${message}`);
}

// ============================================================================ contrôle de la mémoire (B6)

function depotMemoire(bundle: boolean, handoff: string, decisions = EN_TETE_DECISIONS): string {
  const d = jetable("p4-memchk-");
  mkdirSync(join(d, ".agents", "memory"), { recursive: true });
  writeFileSync(join(d, ".agents", "memory", "HANDOFF.md"), handoff);
  writeFileSync(join(d, ".agents", "memory", "DECISIONS.md"), decisions);
  writeFileSync(join(d, ".agents", "memory", "LEARNINGS.md"), EN_TETE_LEARNINGS);
  if (bundle) for (const f of ["INSTRUCTIONS.md", "ARCHITECTURE.md"]) writeFileSync(join(d, f), "x\n");
  return d;
}
const handoff = (voirAussi: string[]) =>
  formaterHandoff({ objectif: "o", attestees: [], enAttente: [], fichiers: [], commandes: [], branche: "main", base: "a".repeat(40), date: "d", voirAussi });

couverture("P4-AG6", "/check-config : forme de .agents/memory dans les deux régimes, bundle jamais en prérequis", () => {
  const avec = verifierMemoire(depotMemoire(true, handoff(["INSTRUCTIONS.md", "ARCHITECTURE.md"])));
  propriete(avec.present && avec.bloquants.length === 0 && avec.constats.some((c) => /avec bundle/.test(c)), "avec bundle : voir aussi admis");
  const sans = verifierMemoire(depotMemoire(false, handoff([])));
  propriete(sans.bloquants.length === 0 && sans.constats.some((c) => /sans bundle/.test(c)), "sans bundle : conforme");
  const fantome = verifierMemoire(depotMemoire(false, handoff(["INSTRUCTIONS.md"])));
  propriete(fantome.bloquants.some((b) => /absent du dépôt/.test(b)), "sans bundle : un voir aussi vers le bundle est refusé");
  const prerequis = verifierMemoire(depotMemoire(true, handoff([]).replace("## Objectif\n\no", "## Objectif\n\nlire INSTRUCTIONS.md d'abord")));
  propriete(prerequis.bloquants.some((b) => /hors de « Voir aussi »/.test(b)), "un fichier du bundle cité hors de voir aussi est refusé");
  const e = formaterEntree({ id: "0123456789ab", date: "d", decision: "x", raison: "y", commit: "c".repeat(40), source: "émise par Mo" });
  const doublon = verifierMemoire(depotMemoire(false, handoff([]), EN_TETE_DECISIONS + e + e));
  propriete(doublon.bloquants.some((b) => /en double/.test(b)), "identifiant en double refusé");
  const absent = jetable("p4-memchk-vide-");
  propriete(verifierMemoire(absent).present === false, "sans .agents/memory : rien n'est vérifié");
});

couverture("P4-AG7", "le générateur vérifie toutes les destinations réelles avant d'écrire : un lien ou un fichier lié refuse tout", () => {
  // Un répertoire de sortie qui est un lien vers l'extérieur.
  const d = copieSources();
  const ailleurs = jetable("p4-agents-ailleurs-");
  symlinkSync(ailleurs, join(d, ".codex"));
  const r = generer(d);
  propriete(r.status === 1 && /refus/.test(r.stderr) && /\.codex/.test(r.stderr), "refus, dit");
  propriete(readdirSync(ailleurs).length === 0, "rien écrit hors du dépôt");
  propriete(!existsSync(join(d, ".claude")) && !existsSync(join(d, ".opencode")), "aucune autre sortie écrite : le refus précède la première écriture");
  // Une sortie existante à liens multiples.
  const d2 = copieSources();
  const ailleurs2 = jetable("p4-agents-ailleurs-");
  mkdirSync(join(d2, ".opencode", "agents"), { recursive: true });
  writeFileSync(join(ailleurs2, "temoin.md"), "TEMOIN\n");
  linkSync(join(ailleurs2, "temoin.md"), join(d2, ".opencode", "agents", "worker.md"));
  const r2 = generer(d2);
  propriete(r2.status === 1 && readFileSync(join(ailleurs2, "temoin.md"), "utf-8") === "TEMOIN\n", "fichier lié : refus, rien réécrit au travers");
  propriete(!existsSync(join(d2, ".claude")), "aucune autre sortie écrite");
});
