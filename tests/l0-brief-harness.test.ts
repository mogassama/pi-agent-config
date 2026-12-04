/**
 * l0-brief-harness.test.ts — phase 4 : la révision unique de `pi-project-brief` (six points de
 * solidité du 24-11, plan v2 adjugé, prescriptions de Sol du 4-12 sur Q-P4-4 et Q-P4-6).
 *
 * Harnais : l'extension est chargée sous le chargeur de substitution, avec un faux `pi` dont `exec`
 * lance vraiment bash et git dans des dépôts jetables. Aucun appel de modèle : l'écriture du candidat
 * par le modèle est jouée en écrivant le fichier puis en émettant l'événement `tool_result`.
 *
 * Mutants : tests/l0-mutants.json, entrées « P4-BR ».
 */
import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { spawnSync } from "node:child_process";
import { existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { cleDeContexte } from "../extensions/pi-session-journal/memoire.ts";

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

const jetables: string[] = [];
test.after(() => {
  for (const d of jetables) rmSync(d, { recursive: true, force: true });
});

const MODULE = "../extensions/pi-project-brief/index.ts";
const octets = (s: string) => Buffer.byteLength(s, "utf-8");

function g(cwd: string, ...args: string[]): string {
  const p = spawnSync("git", args, { cwd, encoding: "utf-8" });
  if (p.status !== 0) throw new Error(`git ${args.join(" ")} : ${p.stderr}`);
  return p.stdout;
}

function jetable(prefixe: string): string {
  const d = realpathSync(mkdtempSync(join(tmpdir(), prefixe)));
  jetables.push(d);
  return d;
}

function depot(): string {
  const r = jetable("p4-brief-");
  g(r, "init", "-q", "-b", "main");
  g(r, "config", "user.email", "bac@local");
  g(r, "config", "user.name", "bac");
  g(r, "config", "core.hooksPath", join(r, ".git", "hooks-epreuve"));
  writeFileSync(join(r, "README.md"), "# Projet\n\nUn pipeline.\n");
  writeFileSync(join(r, "pyproject.toml"), "[project]\nname = \"x\"\n");
  g(r, "add", "-A");
  g(r, "commit", "-q", "-m", "base");
  return r;
}

const statusVide = (r: string) => g(r, "status", "--porcelain=v1", "--untracked-files=all").trim() === "";
const exclude = (r: string) => (existsSync(join(r, ".git", "info", "exclude")) ? readFileSync(join(r, ".git", "info", "exclude"), "utf-8") : null);
const cacheDe = (r: string, branche = "main") => join(r, ".git", "pi-brief", cleDeContexte(realpathSync(join(r, ".git")), branche));

/** Une session sous un réglage donné. Chaque appel recharge le module : les réglages se lisent au chargement. */
async function session(cwd: string, reglages: Record<string, unknown> = {}, env: Record<string, string | undefined> = {}) {
  const agent = jetable("p4-brief-agent-");
  writeFileSync(join(agent, "settings.json"), JSON.stringify({ projectBrief: reglages }));
  const avant: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries({ PI_CODING_AGENT_DIR: agent, ...env })) {
    avant[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  const module = await import(`${MODULE}?r=${Math.random()}`);
  const h = new Map<string, (...a: unknown[]) => unknown>();
  const commandes = new Map<string, { handler: (a: string, c: unknown) => Promise<void> }>();
  const messages: string[] = [];
  const dits: string[] = [];
  const pi = {
    on: (n: string, f: (...a: unknown[]) => unknown) => h.set(n, f),
    registerCommand: (n: string, c: { handler: (a: string, c: unknown) => Promise<void> }) => commandes.set(n, c),
    sendUserMessage: (m: string) => messages.push(m),
    exec: async (cmd: string, args: string[], o: { cwd?: string } = {}) => {
      const p = spawnSync(cmd, args, { cwd: o.cwd ?? cwd, encoding: "utf-8" });
      return { stdout: p.stdout ?? "", stderr: p.stderr ?? "", code: p.status ?? 1 };
    },
  };
  module.default(pi);
  const ctx = {
    cwd,
    hasUI: true,
    ui: {
      notify: (t: string) => dits.push(t),
      select: async () => "Not now",
    },
  };
  const restaurer = () => {
    for (const [k, v] of Object.entries(avant)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };
  return {
    module,
    ctx,
    messages,
    dits,
    restaurer,
    demarrer: () => h.get("session_start")!({ reason: "startup" }, ctx),
    injecter: async () => (await h.get("before_agent_start")!({ systemPrompt: "SYSTEME" }, ctx)) as { systemPrompt: string } | undefined,
    brief: (arg = "") => commandes.get("brief")!.handler(arg, ctx),
    ecrire: async (chemin: string, contenu: string) => {
      writeFileSync(chemin, contenu);
      return (await h.get("tool_result")!(
        { toolName: "write", isError: false, input: { path: chemin }, content: [{ type: "text", text: "ok" }] },
        ctx,
      )) as { content: Array<{ text: string }> } | undefined;
    },
  };
}

/** Le chemin du candidat, lu dans l'instruction envoyée au modèle. */
const candidatDe = (instruction: string) => /to `([^`]+)` using the `write` tool/.exec(instruction)?.[1] ?? "";

/** Génère et adopte un brief dans `r`, puis rend la session. */
async function generer(r: string, contenu: string, reglages: Record<string, unknown> = {}) {
  const s = await session(r, reglages);
  await s.demarrer();
  await s.brief("refresh");
  const c = candidatDe(s.messages.at(-1) ?? "");
  precondition(c !== "", "l'instruction nomme un candidat");
  const res = await s.ecrire(c, contenu);
  return { s, c, res };
}

// ============================================================================ bloc injecté

couverture("P4-BR1", "le bloc injecté tient 3 000 octets et 40 lignes, séparateur, en-tête et marqueur compris", async () => {
  const s = await session(depot());
  s.restaurer();
  const { composerBloc, SEPARATEUR, BLOC_OCTETS_MAX } = s.module as typeof import("../extensions/pi-project-brief/index.ts");
  const taille = (corps: string) => octets(SEPARATEUR + composerBloc(corps, false).bloc);
  const fixe = taille("");
  for (const cible of [2999, 3000, 3001]) {
    const corps = "a".repeat(cible - fixe);
    const r = composerBloc(corps, false);
    const t = octets(SEPARATEUR + r.bloc);
    if (cible <= BLOC_OCTETS_MAX) propriete(!r.tronque && t === cible, `${cible} octets : non tronqué`);
    else propriete(r.tronque && t <= BLOC_OCTETS_MAX && r.bloc.includes("brief tronqué"), `${cible} octets : tronqué, marqué, borné`);
  }
  const lignes = (n: number) => Array.from({ length: n }, (_, i) => `l${i}`).join("\n");
  const fixeL = composerBloc("x", false).bloc.split("\n").length - 1;
  for (const cible of [39, 40, 41]) {
    const r = composerBloc(lignes(cible - fixeL), false);
    const n = r.bloc.split("\n").length;
    if (cible <= 40) propriete(!r.tronque && n === cible, `${cible} lignes : non tronqué`);
    else propriete(r.tronque && n <= 40 && r.bloc.includes("brief tronqué"), `${cible} lignes : tronqué à 40 au plus`);
  }
  const m = composerBloc("𝄞".repeat(1000), false);
  propriete(octets(SEPARATEUR + m.bloc) <= BLOC_OCTETS_MAX, "multioctets : borné");
  propriete(!m.bloc.includes("�") && Buffer.from(m.bloc, "utf-8").toString("utf-8") === m.bloc, "aucun caractère de 4 octets coupé");
});

couverture("P4-BR2", "le bloc injecté ne porte aucune ligne de .forge/ et signale la péremption seulement si elle existe", async () => {
  const s = await session(depot());
  s.restaurer();
  const { composerBloc, PERIME, INDICE } = s.module as typeof import("../extensions/pi-project-brief/index.ts");
  const r = composerBloc("Orientation.\nVoir .forge/DRIFT.md pour l'intention.\nTests : pytest.\n", false);
  propriete(!r.bloc.includes(".forge") && r.forge === 1, ".forge/ retiré du texte injecté");
  propriete(r.bloc.includes(INDICE) && !r.bloc.includes(PERIME), "indice présent, pas de péremption");
  propriete(composerBloc("x\n", true).bloc.includes(PERIME), "péremption signalée");
});

// ============================================================================ génération et adoption

couverture("P4-BR3", "génération : rien dans l'arbre, exclude intact, candidat hors arbre adopté dans le cache", async () => {
  const r = depot();
  const ex = exclude(r);
  const { s, c } = await generer(r, "# Brief\n\nOrientation.\n");
  s.restaurer();
  propriete(!c.startsWith(r), "le candidat est hors de l'arbre");
  propriete(statusVide(r) && !existsSync(join(r, ".pi")), "rien dans l'arbre");
  propriete(exclude(r) === ex, ".git/info/exclude intact");
  propriete(existsSync(join(cacheDe(r), "BRIEF.md")) && existsSync(join(cacheDe(r), "digest.md")), "cache et digest adoptés hors de l'arbre");
  const meta = JSON.parse(readFileSync(join(cacheDe(r), "meta.json"), "utf-8"));
  propriete(meta.commit === g(r, "rev-parse", "HEAD").trim() && typeof meta.treeHash === "string", "faits dérivés dans les métadonnées");
});

couverture("P4-BR4", "un candidat de 41 lignes est tronqué à 40 avec la note ; une écriture ailleurs est ignorée", async () => {
  const r = depot();
  const quarante = Array.from({ length: 40 }, (_, i) => `BRIEF-${i + 1}`).join("\n");
  const { s, c, res } = await generer(r, `${quarante}\nBRIEF-41`);
  propriete(readFileSync(c, "utf-8") === `${quarante}\n`, "candidat tronqué à 40 lignes");
  propriete(!!res && res.content.some((b) => /Truncated to 40 lines/.test(b.text)), "note de troncature rendue");
  const autre = join(jetable("p4-brief-autre-"), "BRIEF.md");
  const r2 = await s.ecrire(autre, "x\n".repeat(60));
  s.restaurer();
  propriete(r2 === undefined && readFileSync(autre, "utf-8") === "x\n".repeat(60), "une écriture hors candidat n'est pas touchée");
});

couverture("P4-BR5", "session suivante : le cache est injecté au premier tour, borné, puis péremption au changement de commit", async () => {
  const r = depot();
  (await generer(r, "# Brief\n\nMARQUEUR-P4\n")).s.restaurer();
  const a = await session(r);
  await a.demarrer();
  const p = await a.injecter();
  const p2 = await a.injecter();
  a.restaurer();
  propriete(!!p && p.systemPrompt.includes("## Project brief\n\n# Brief\n\nMARQUEUR-P4\n"), "injecté au premier tour");
  propriete(p2 === undefined, "une seule injection");
  writeFileSync(join(r, "x.py"), "x = 1\n");
  g(r, "add", "x.py");
  g(r, "commit", "-q", "-m", "avance");
  const b = await session(r);
  await b.demarrer();
  const q = await b.injecter();
  b.restaurer();
  propriete(!!q && q.systemPrompt.includes("Généré sur un autre commit"), "péremption signalée au changement de commit");
});

couverture("P4-BR6", "le cache est isolé par worktree et par branche", async () => {
  const r = depot();
  (await generer(r, "# Brief A\n\nMARQUEUR-A\n")).s.restaurer();
  g(r, "branch", "autre");
  const w = join(realpathSync(tmpdir()), `p4-brief-wt-${process.pid}-${Date.now()}`);
  jetables.push(w);
  g(r, "worktree", "add", "-q", w, "autre");
  const b = await session(w);
  await b.demarrer();
  const p = await b.injecter();
  b.restaurer();
  propriete(p === undefined, "le brief de main n'est pas injecté dans le worktree de la branche autre");
});

couverture("P4-BR7", "un ancien .pi/BRIEF.md non suivi est conservé, signalé, et n'est plus injecté", async () => {
  const r = depot();
  mkdirSync(join(r, ".pi"));
  writeFileSync(join(r, ".pi", "BRIEF.md"), "ANCIEN-BRIEF\n");
  writeFileSync(join(r, ".git", "info", "exclude"), "# pi-project-brief\n.pi/\n");
  const s = await session(r);
  await s.demarrer();
  const p = await s.injecter();
  s.restaurer();
  propriete(p === undefined, "l'ancien brief n'est pas injecté");
  propriete(s.dits.some((d) => /earlier \.pi\/BRIEF\.md is kept/.test(d)), "il est signalé");
  propriete(readFileSync(join(r, ".pi", "BRIEF.md"), "utf-8") === "ANCIEN-BRIEF\n", "il est conservé");
  propriete(exclude(r) === "# pi-project-brief\n.pi/\n", "la ligne d'exclusion existante est intacte");
});

couverture("P4-BR8", "commitBrief : la copie versionnée est injectée, jamais écrite ; un diff est laissé à Mo", async () => {
  const r = depot();
  mkdirSync(join(r, ".pi"));
  writeFileSync(join(r, ".pi", "BRIEF.md"), "VERSIONNE\n");
  g(r, "add", ".pi/BRIEF.md");
  g(r, "commit", "-q", "-m", "brief versionné");
  const a = await session(r, { commitBrief: true });
  await a.demarrer();
  const p = await a.injecter();
  a.restaurer();
  propriete(!!p && p.systemPrompt.includes("VERSIONNE"), "la copie versionnée est injectée");
  const { s } = await generer(r, "# Nouveau\n\nCANDIDAT\n", { commitBrief: true });
  s.restaurer();
  propriete(readFileSync(join(r, ".pi", "BRIEF.md"), "utf-8") === "VERSIONNE\n" && statusVide(r), "la copie versionnée n'est pas écrite");
  const diff = readFileSync(join(cacheDe(r), "BRIEF.diff"), "utf-8");
  propriete(diff.includes("-VERSIONNE") && diff.includes("+CANDIDAT"), "le diff est laissé hors de l'arbre");
  const b = await session(r, { commitBrief: true });
  await b.demarrer();
  const q = await b.injecter();
  b.restaurer();
  propriete(!!q && q.systemPrompt.includes("VERSIONNE") && !q.systemPrompt.includes("CANDIDAT"), "toujours la copie versionnée, bornée");
});

couverture("P4-BR9", ".forge/ est exclu du parcours et du digest, y compris sous commitBrief", async () => {
  for (const reglages of [{}, { commitBrief: true }]) {
    const r = depot();
    mkdirSync(join(r, ".forge"));
    writeFileSync(join(r, ".forge", "DRIFT.md"), "intention\n");
    writeFileSync(join(r, ".forge", "plan.csv"), "a,b\n");
    writeFileSync(join(r, "README.md"), "# Projet\n\nVoir .forge/DRIFT.md.\n");
    g(r, "add", "-A");
    g(r, "commit", "-q", "-m", "forge .forge");
    const s = await session(r, reglages);
    await s.demarrer();
    await s.brief("refresh");
    s.restaurer();
    const digest = readFileSync(join(cacheDe(r), "digest.md"), "utf-8");
    propriete(!digest.includes(".forge") && !digest.includes("DRIFT"), `digest sans .forge (${JSON.stringify(reglages)})`);
  }
});

couverture("P4-BR10", "hors contexte de travail (HEAD détaché), /brief est indisponible et n'écrit rien", async () => {
  const r = depot();
  g(r, "checkout", "-q", "--detach");
  const s = await session(r);
  await s.demarrer();
  await s.brief("refresh");
  s.restaurer();
  propriete(s.dits.some((d) => /unavailable here/.test(d)) && s.messages.length === 0, "indisponible, dit");
  propriete(!existsSync(join(r, ".git", "pi-brief")) && statusVide(r), "rien écrit");
});

// ============================================================================ corrections de l'ajournement du 4-12

couverture("P4-BR11", "candidateDir dont la destination réelle est dans l'arbre : refusé avant écriture, rien dans l'arbre", async () => {
  const r = depot();
  const ailleurs = jetable("p4-brief-lien-");
  // Le dossier configuré est hors de l'arbre par son nom, mais un lien le mène dans l'arbre.
  mkdirSync(join(r, "dans-l-arbre"));
  writeFileSync(join(r, ".gitignore"), "dans-l-arbre/\n");
  g(r, "add", ".gitignore");
  g(r, "commit", "-q", "-m", "ignore");
  symlinkSync(join(r, "dans-l-arbre"), join(ailleurs, "candidats"));
  const s = await session(r, { candidateDir: join(ailleurs, "candidats") });
  await s.demarrer();
  await s.brief("refresh");
  const c = candidatDe(s.messages.at(-1) ?? "");
  s.restaurer();
  propriete(c !== "" && !c.startsWith(join(ailleurs, "candidats")), "le dossier configuré est refusé : le candidat est un temporaire de session");
  // Le modèle écrit malgré tout au chemin configuré : l'écriture n'est pas adoptée et rien n'est écrit par l'extension.
  const res = await s.ecrire(join(ailleurs, "candidats", "BRIEF.md"), Array.from({ length: 60 }, (_, i) => `L${i}`).join("\n"));
  propriete(res === undefined && !existsSync(join(cacheDe(r), "BRIEF.md")), "écriture au chemin refusé : ni troncature ni adoption");
  propriete(readFileSync(join(r, "dans-l-arbre", "BRIEF.md"), "utf-8").split("\n").length === 60, "le fichier n'est pas réécrit par l'extension");
});

couverture("P4-BR13", "candidat à liens multiples au chemin de session : ni troncature au travers, ni adoption", async () => {
  const r = depot();
  const ailleurs = jetable("p4-brief-lien-");
  const s2 = await session(r);
  await s2.demarrer();
  await s2.brief("refresh");
  const c2 = candidatDe(s2.messages.at(-1) ?? "");
  const temoin = join(ailleurs, "temoin.md");
  writeFileSync(temoin, Array.from({ length: 60 }, (_, i) => `T${i}`).join("\n"));
  linkSync(temoin, c2);
  const res2 = (await (async () => {
    const out = await s2.ecrire(c2, Array.from({ length: 60 }, (_, i) => `T${i}`).join("\n"));
    return out;
  })());
  s2.restaurer();
  propriete(res2 === undefined && readFileSync(temoin, "utf-8").split("\n").length === 60, "fichier à liens multiples : rien réécrit au travers");
  propriete(!existsSync(join(cacheDe(r), "BRIEF.md")), "candidat refusé : pas d'adoption");
});

couverture("P4-BR12", "/brief sans argument : le message envoyé est borné et sans .forge/, préambule et commitBrief compris", async () => {
  const long = [
    "# Brief",
    "Voir .forge/DRIFT.md pour l'intention.",
    ...Array.from({ length: 80 }, (_, i) => `Ligne ${i} ${"é".repeat(60)}`),
  ].join("\n");
  for (const reglages of [{}, { commitBrief: true }]) {
    const r = depot();
    if (reglages.commitBrief) {
      mkdirSync(join(r, ".pi"));
      writeFileSync(join(r, ".pi", "BRIEF.md"), `${long}\n`);
      g(r, "add", ".pi/BRIEF.md");
      g(r, "commit", "-q", "-m", "brief versionné");
    } else {
      mkdirSync(cacheDe(r), { recursive: true });
      writeFileSync(join(cacheDe(r), "BRIEF.md"), `${long}\n`);
    }
    const s = await session(r, reglages);
    await s.demarrer();
    await s.brief("");
    s.restaurer();
    const m = s.messages.at(-1) ?? "";
    precondition(m.startsWith("Current project brief"), `message envoyé (${JSON.stringify(reglages)})`);
    propriete(octets(m) <= 3000 && m.split("\n").length <= 40, `message borné à 3 000 octets et 40 lignes, préambule compris (${JSON.stringify(reglages)})`);
    propriete(!m.includes(".forge") && m.includes("brief tronqué"), `aucune ligne .forge/, troncature marquée (${JSON.stringify(reglages)})`);
  }
});
