/**
 * l0-memoire-portable.test.ts — phase 4 : la mémoire portable, préparée hors de l'arbre et publiée
 * par un commit que Mo examine et autorise (plan v2 adjugé, prescriptions de Sol du 4-12).
 *
 * Chaque preuve monte de vrais dépôts git jetables. Rien n'est simulé de git ; seuls les gestes
 * concurrents (un fichier glissé entre deux étapes, un bail de run qui apparaît) passent par le
 * crochet d'épreuve de `publier`, que la production ne fournit jamais.
 *
 * Mutants : tests/l0-mutants.json, entrées « P4- ».
 */
import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  cleDeContexte,
  couperOctets,
  dernierBrouillon,
  ecrivainActif,
  ENTREE_OCTETS_MAX,
  etatDuBrouillon,
  formaterEntree,
  formaterHandoff,
  gitReel,
  HANDOFF_LIGNES_MAX,
  HANDOFF_OCTETS_MAX,
  idsPresents,
  MESSAGE_COMMIT,
  motifRefus,
  preparer,
  prendreVerrou,
  releverContexte,
  runOuvert,
  type Contexte,
} from "../extensions/pi-session-journal/memoire.ts";
import { CROCHETS_ADJUGES, examiner, publier } from "../extensions/pi-session-journal/publication.ts";
import { dirtyRoot } from "../subagent-only/integration.ts";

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

function g(cwd: string, ...args: string[]): string {
  const p = spawnSync("git", args, { cwd, encoding: "utf-8" });
  if (p.status !== 0) throw new Error(`git ${args.join(" ")} : ${p.stderr}`);
  return p.stdout;
}

/** Un dépôt jetable avec un premier commit, sur la branche `main`, sans crochet hérité. */
function depot(): string {
  const r = realpathSync(mkdtempSync(join(tmpdir(), "p4-memoire-")));
  jetables.push(r);
  g(r, "init", "-q", "-b", "main");
  g(r, "config", "user.email", "bac@local");
  g(r, "config", "user.name", "bac");
  g(r, "config", "core.hooksPath", join(r, ".git", "hooks-epreuve"));
  g(r, "config", "commit.gpgsign", "false");
  writeFileSync(join(r, "README.md"), "projet jetable\n");
  writeFileSync(join(r, ".gitignore"), ".pi-subagent-runs/\n");
  g(r, "add", "-A");
  g(r, "commit", "-q", "-m", "base");
  return r;
}

/**
 * La configuration pi de l'épreuve : ses crochets (copies de `git-hooks/` du dépôt) qualifient ceux des
 * dépôts jetables. Désignée par PI_CODING_AGENT_DIR, comme sur le Mac par ~/.pi/agent.
 */
const CONFIGURATION = (() => {
  const c = realpathSync(mkdtempSync(join(tmpdir(), "p4-configuration-")));
  jetables.push(c);
  mkdirSync(join(c, "git-hooks"));
  for (const n of ["pre-commit", "commit-msg", "reference-transaction", "pre-push"]) {
    copyFileSync(join(import.meta.dirname, "..", "git-hooks", n), join(c, "git-hooks", n));
    chmodSync(join(c, "git-hooks", n), 0o755);
  }
  return c;
})();
process.env["PI_CODING_AGENT_DIR"] = CONFIGURATION;

function crochet(r: string, nom: string, script?: string): void {
  const hooks = join(r, ".git", "hooks-epreuve");
  mkdirSync(hooks, { recursive: true });
  if (script === undefined) copyFileSync(join(CONFIGURATION, "git-hooks", nom), join(hooks, nom));
  else writeFileSync(join(hooks, nom), script);
  chmodSync(join(hooks, nom), 0o755);
}

function ctxDe(r: string): Contexte {
  const rc = releverContexte(r);
  if (!rc.ok) throw new Error(rc.raison);
  return rc.contexte;
}

const msg = (role: string, content: unknown, extra: Record<string, unknown> = {}) => ({
  type: "message",
  message: { role, content, ...extra },
});
const user = (t: string) => msg("user", [{ type: "text", text: t }]);
const assistant = (blocs: unknown[]) => msg("assistant", blocs);
const bash = (id: string, command: string) => ({ type: "toolCall", id, name: "bash", arguments: { command } });
const resultat = (id: string, texte: string, isError = false) =>
  msg("toolResult", [{ type: "text", text: texte }], { toolCallId: id, isError });

const SESSION = [
  user("Ajouter la validation des montants dans le module de rapprochement"),
  assistant([
    { type: "text", text: "Je commence par lire le module." },
    { type: "toolCall", id: "w1", name: "write", arguments: { path: "src/rapprochement.py" } },
    bash("b1", "python -m pytest"),
  ]),
  resultat("b1", "============================= 12 passed in 0.42s =============================="),
];

function statusVide(r: string): boolean {
  return g(r, "status", "--porcelain=v1", "--untracked-files=all").trim() === "";
}

function preparerSur(r: string, entrees: unknown[] = SESSION) {
  return preparer(ctxDe(r), { declencheur: "fermeture", entrees });
}

// ============================================================================ filtre

couverture("P4-F1", "tout champ publiable suspect est refusé, une commande slash ne l'est pas", () => {
  const refus: [string, string][] = [
    ["clé", "export OPENAI_API_KEY=sk-abcdefghijklmnopqrstuvwxyz012345"],
    ["clé déguisée en exemple", "example sk-abcdefghijklmnopqrstuvwxyz012345"],
    ["affectation", "password: hunter2hunter2"],
    ["porteur", "curl -H 'Authorization: Bearer abc'"],
    ["adresse web", "voir https://exemple.org/x"],
    ["courriel", "écrire à quelqu'un@domaine.fr"],
    ["dossier personnel", "lire ~/notes/plan.md"],
    ["chemin absolu", "ouvrir /Users/quelquun/projet"],
    ["chemin absolu temporaire", "cat /tmp/x/y"],
    ["identifiant de session", "session 0b6c3c2e-1f4a-4c1e-9a7d-2f8e9b1c0d3e"],
  ];
  for (const [quoi, champ] of refus) propriete(motifRefus(champ) !== null, `${quoi} doit être refusé : ${champ}`);
  for (const ok of ["utiliser /brief au démarrage", "tests/test_x.py", "python -m pytest tests"]) {
    propriete(motifRefus(ok) === null, `champ sain refusé : ${ok}`);
  }
});

couverture("P4-F2", "un secret hors des commandes n'atteint pas le brouillon, l'omission est comptée", () => {
  const r = depot();
  const res = preparerSur(r, [
    user("Corriger le jeton sk-abcdefghijklmnopqrstuvwxyz012345 dans la config"),
    assistant([{ type: "toolCall", id: "w", name: "write", arguments: { path: "/Users/quelquun/ailleurs/x.py" } }]),
    user("DÉCISION : garder https://interne.example/x comme source | RAISON : contrat"),
    user("DÉCISION : garder la table brute | RAISON : password=abcdefgh123"),
  ]);
  precondition(res.ok && res.etat === "prepare", "une préparation a lieu");
  const d = dernierBrouillon(ctxDe(r).dossier)!;
  const tout = readdirSync(d.dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => readFileSync(join(d.dir, f), "utf-8"))
    .join("\n");
  propriete(!tout.includes("sk-abcdef"), "le secret de l'objectif n'est pas publié");
  propriete(!tout.includes("/Users/"), "le chemin absolu n'est pas publié");
  propriete(!tout.includes("interne.example"), "l'adresse de la décision n'est pas publiée");
  propriete(!tout.includes("password"), "la raison suspecte n'est pas publiée");
  propriete(!tout.includes("garder la table brute"), "une décision dont la raison est refusée est omise en entier");
  propriete(Object.values(d.meta.omissions).reduce((a, b) => a + b, 0) >= 4, "les omissions sont comptées");
});

couverture("P4-F3", "l'objectif est filtré entier avant la troncature : aucun fragment d'une forme refusée", () => {
  const r = depot();
  const res = preparerSur(r, [user(`${"a".repeat(195)} https://interne.example/x`)]);
  precondition(res.ok && res.etat === "prepare", "une préparation a lieu");
  const d = dernierBrouillon(ctxDe(r).dossier)!;
  const h = readFileSync(join(d.dir, "HANDOFF.md"), "utf-8");
  propriete(!h.includes("aaaa") && !h.includes("htt") && h.includes("(omis par le filtre"), "objectif omis entier dans le brouillon final");
});

couverture("P4-F4", "la branche publiée dans HANDOFF passe le filtre", () => {
  const r = depot();
  g(r, "checkout", "-q", "-b", "fix/mo@domaine.fr");
  const res = preparerSur(r);
  precondition(res.ok && res.etat === "prepare", "une préparation a lieu");
  const d = dernierBrouillon(ctxDe(r).dossier)!;
  const h = readFileSync(join(d.dir, "HANDOFF.md"), "utf-8");
  propriete(!h.includes("domaine.fr") && h.includes("- Branche : (omise par le filtre)"), "branche omise dans le brouillon final");
});

// ============================================================================ bornes

couverture("P4-B1", "HANDOFF et une entrée de DECISIONS restent dans leurs bornes, sans couper un caractère", () => {
  const long = "é𝄞".repeat(4000);
  const h = formaterHandoff({
    objectif: long,
    attestees: Array.from({ length: 50 }, (_, i) => ({ unite: `u${i}`, commit: "a".repeat(40), run: "r" })),
    enAttente: Array.from({ length: 50 }, (_, i) => `p${i}`),
    fichiers: Array.from({ length: 200 }, (_, i) => `src/${"d".repeat(80)}/${i}.py`),
    commandes: ["python -m pytest tests"],
    branche: "main",
    base: "b".repeat(40),
    date: "2026-12-04T00:00:00Z",
    voirAussi: [],
  });
  propriete(Buffer.byteLength(h, "utf-8") <= HANDOFF_OCTETS_MAX, "HANDOFF ≤ 6 000 octets");
  propriete(h.split("\n").length - 1 <= HANDOFF_LIGNES_MAX, "HANDOFF ≤ 60 lignes");
  propriete(!h.includes("�") && Buffer.from(h, "utf-8").toString("utf-8") === h, "aucun caractère coupé");
  const e = formaterEntree({ id: "0123456789ab", date: "d", decision: long, raison: long, commit: "c".repeat(40), source: "émise par Mo" });
  propriete(Buffer.byteLength(e, "utf-8") <= ENTREE_OCTETS_MAX, "une entrée ≤ 500 octets");
  const c = couperOctets("a𝄞", 4);
  propriete(c === "a", "la coupe ne garde pas un fragment de caractère de 4 octets");
});

// ============================================================================ contexte, activation

couverture("P4-C1", "le contexte est propre au worktree et à la branche, HEAD détaché refuse", () => {
  const r = depot();
  const a = ctxDe(r);
  g(r, "branch", "autre");
  const w = join(realpathSync(tmpdir()), `p4-wt-${process.pid}-${Date.now()}`);
  jetables.push(w);
  g(r, "worktree", "add", "-q", w, "autre");
  const b = ctxDe(w);
  propriete(a.cle !== b.cle && a.dossier !== b.dossier, "deux worktrees ne partagent pas un brouillon");
  propriete(a.cle !== cleDeContexte(a.gitDir, "autre"), "deux branches ne partagent pas une clé");
  preparerSur(r);
  propriete(examiner(w).ok === false, "le brouillon d'un worktree n'est pas visible depuis l'autre");
  g(r, "checkout", "-q", "--detach");
  propriete(releverContexte(r).ok === false, "HEAD détaché : aucun contexte");
});

couverture("P4-A1", "l'écrivain est désactivé par défaut", () => {
  const d = realpathSync(mkdtempSync(join(tmpdir(), "p4-agent-")));
  jetables.push(d);
  propriete(ecrivainActif(d, {}) === false, "sans réglage : désactivé");
  writeFileSync(join(d, "settings.json"), JSON.stringify({ projectMemory: { enabled: "true" } }));
  propriete(ecrivainActif(d, {}) === false, "seul le booléen vrai active");
  writeFileSync(join(d, "settings.json"), JSON.stringify({ projectMemory: { enabled: true } }));
  propriete(ecrivainActif(d, {}) === true, "réglage explicite : activé");
  propriete(ecrivainActif(join(d, "absent"), { PI_PROJECT_MEMORY: "1" }) === true, "variable de recette : activé");
});

// ============================================================================ préparation

couverture("P4-P1", "la préparation n'écrit rien dans l'arbre et propose les trois fichiers", () => {
  const r = depot();
  const res = preparerSur(r);
  propriete(res.ok && res.etat === "prepare", "préparé");
  propriete(statusVide(r), "aucune écriture dans l'arbre");
  propriete(!existsSync(join(r, ".agents")), "pas de .agents dans l'arbre");
  propriete(dirtyRoot(r).length === 0, "la porte d'intégration voit une racine propre");
  const d = dernierBrouillon(ctxDe(r).dossier)!;
  propriete(
    JSON.stringify(d.meta.chemins.map((c) => c.chemin).sort()) ===
      JSON.stringify([".agents/memory/DECISIONS.md", ".agents/memory/HANDOFF.md", ".agents/memory/LEARNINGS.md"]),
    "trois chemins au premier ajout",
  );
  const h = readFileSync(join(d.dir, "HANDOFF.md"), "utf-8");
  propriete(h.includes("src/rapprochement.py") && h.includes("`python -m pytest`"), "fichier et commande de vérification");
  propriete(existsSync(join(d.dir, "diff.patch")), "le diff accompagne le brouillon");
});

couverture("P4-P2", "seule une commande de test réussie et de portée complète est retenue", () => {
  const r = depot();
  preparerSur(r, [
    user("objectif"),
    assistant([bash("a", "python -m pytest tests; true"), bash("b", "python -m pytest tests"), bash("c", "python -m pytest -k x tests"), bash("d", "ruff check .")]),
    resultat("a", "== 3 passed in 0.1s =="),
    resultat("b", "== 1 failed, 2 passed in 0.1s =="),
    resultat("c", "== 3 passed in 0.1s =="),
    resultat("d", "All checks passed!"),
  ]);
  const h = readFileSync(join(dernierBrouillon(ctxDe(r).dossier)!.dir, "HANDOFF.md"), "utf-8");
  propriete(h.includes("Aucune commande de vérification établie"), "aucune des quatre n'est retenue");
});

couverture("P4-P3", "un verrou tenu reporte la préparation sans rien écrire ni forcer", () => {
  const r = depot();
  const ctx = ctxDe(r);
  const v = prendreVerrou(ctx.dossier, "autre session");
  precondition(v.ok, "verrou pris par la première session");
  const res = preparerSur(r);
  propriete(!res.ok && res.etat === "reporte", "la seconde session reporte");
  propriete(dernierBrouillon(ctx.dossier) === null, "aucun brouillon écrit");
  propriete(existsSync(join(ctx.dossier, ".verrou")), "le verrou n'est pas forcé");
  if (v.ok) v.liberer();
  propriete(preparerSur(r).ok, "verrou libéré : la préparation reprend");
});

couverture("P4-P4", "deux préparations concurrentes : une seule prépare, l'autre reporte", async () => {
  const r = depot();
  const ctx = ctxDe(r);
  const script = `import { preparer, releverContexte } from ${JSON.stringify(join(import.meta.dirname, "..", "extensions", "pi-session-journal", "memoire.ts"))};
const rc = releverContexte(${JSON.stringify(r)});
const res = preparer(rc.contexte, { declencheur: "fermeture", entrees: ${JSON.stringify(SESSION)} });
console.log(JSON.stringify(res));`;
  const f = join(r, ".git", "concurrent.mts");
  writeFileSync(f, script);
  const v = prendreVerrou(ctx.dossier, "session A");
  precondition(v.ok, "A tient le verrou");
  const p = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", f], { encoding: "utf-8" });
  const b = JSON.parse(p.stdout.trim()) as { ok: boolean; etat: string };
  if (v.ok) v.liberer();
  propriete(!b.ok && b.etat === "reporte", "B, processus distinct, reporte pendant que A tient le verrou");
  propriete(dernierBrouillon(ctx.dossier) === null, "B n'a rien écrit");
});

couverture("P4-P5", "le démarrage signale un brouillon à jour, puis périmé ; l'examen refuse le périmé", () => {
  const r = depot();
  preparerSur(r);
  const e1 = etatDuBrouillon(ctxDe(r));
  propriete(e1.present && e1.etat === "à jour", "à jour sur la même base");
  writeFileSync(join(r, "autre.txt"), "x\n");
  g(r, "add", "autre.txt");
  g(r, "commit", "-q", "-m", "avance");
  const e2 = etatDuBrouillon(ctxDe(r));
  propriete(e2.present && e2.etat === "périmé", "périmé après un commit");
  const ex = examiner(r);
  propriete(!ex.ok && /périmé/.test(ex.raison), "l'examen refuse un brouillon périmé");
});

// ============================================================================ DECISIONS

couverture("P4-D1", "DECISIONS : Mo émet ou confirme, le modèle seul propose et n'est pas publié", () => {
  const r = depot();
  preparerSur(r, [
    user("DÉCISION : versionner la mémoire | RAISON : portabilité"),
    assistant([{ type: "text", text: "DÉCISION : supprimer le cache" }]),
  ]);
  const ctx = ctxDe(r);
  let d = dernierBrouillon(ctx.dossier)!;
  let dec = readFileSync(join(d.dir, "DECISIONS.md"), "utf-8");
  propriete(dec.includes("versionner la mémoire") && dec.includes("émise par Mo"), "la décision de Mo est publiable");
  propriete(!dec.includes("supprimer le cache"), "la ligne du modèle n'est pas publiable");
  const props = readFileSync(join(d.dir, "PROPOSITIONS.md"), "utf-8");
  const id = /- ([0-9a-f]{12}) — supprimer le cache/.exec(props)?.[1];
  precondition(id !== undefined, "la proposition est listée avec son identifiant");
  preparerSur(r, [user(`CONFIRMÉ : ${id}`)]);
  d = dernierBrouillon(ctx.dossier)!;
  dec = readFileSync(join(d.dir, "DECISIONS.md"), "utf-8");
  propriete(dec.includes("supprimer le cache") && dec.includes("confirmée par Mo"), "confirmée par Mo : publiable");
});

couverture("P4-D2", "une interruption suivie d'une reprise ne duplique aucune entrée", () => {
  const r = depot();
  const s = [user("DÉCISION : garder Polars | RAISON : volume")];
  preparerSur(r, s);
  preparerSur(r, [...s, user("autre chose")]);
  preparerSur(r, s);
  const d = dernierBrouillon(ctxDe(r).dossier)!;
  const dec = readFileSync(join(d.dir, "DECISIONS.md"), "utf-8");
  propriete((dec.match(/garder Polars/g) ?? []).length === 1, "une seule entrée");
  // Après publication, une nouvelle préparation ne la reprend pas.
  const ex = examiner(r);
  precondition(ex.ok, "examinable");
  if (ex.ok) precondition(publier(r, ex.empreinte).ok, "publié");
  preparerSur(r, [...s, user("encore")]);
  const d2 = dernierBrouillon(ctxDe(r).dossier)!;
  const dec2 = existsSync(join(d2.dir, "DECISIONS.md"))
    ? readFileSync(join(d2.dir, "DECISIONS.md"), "utf-8")
    : g(r, "show", "HEAD:.agents/memory/DECISIONS.md");
  propriete((dec2.match(/garder Polars/g) ?? []).length === 1, "toujours une seule entrée après publication");
  propriete(idsPresents(g(r, "show", "HEAD:.agents/memory/DECISIONS.md")).size === 1, "un identifiant publié");
});

couverture("P4-D3", "seule une intégration dont le commit est dans l'histoire est attestée", () => {
  const r = depot();
  const base = g(r, "rev-parse", "HEAD").trim();
  writeFileSync(join(r, "lane.txt"), "lane\n");
  g(r, "add", "lane.txt");
  g(r, "commit", "-q", "-m", "intégration");
  const integre = g(r, "rev-parse", "HEAD").trim();
  g(r, "checkout", "-q", "-b", "ailleurs", base);
  writeFileSync(join(r, "x.txt"), "x\n");
  g(r, "add", "x.txt");
  g(r, "commit", "-q", "-m", "hors histoire");
  const hors = g(r, "rev-parse", "HEAD").trim();
  g(r, "checkout", "-q", "main");
  mkdirSync(join(r, ".pi-subagent-runs"));
  const ev = (o: unknown) => JSON.stringify(o);
  writeFileSync(
    join(r, ".pi-subagent-runs", "run1-integrations.jsonl"),
    [
      ev({ event: "ATTEMPT_OPENED", id: "a1", work_unit: "unite-integree", seq: 1, p1: base, p2: base, conflicts: [], at: "t" }),
      ev({ event: "COMMITTED", id: "a1", commit: integre, tree: "t", at: "t" }),
      ev({ event: "ATTEMPT_OPENED", id: "a2", work_unit: "unite-hors", seq: 1, p1: base, p2: base, conflicts: [], at: "t" }),
      ev({ event: "COMMITTED", id: "a2", commit: hors, tree: "t", at: "t" }),
      ev({ event: "ATTEMPT_OPENED", id: "a3", work_unit: "unite-attente", seq: 1, p1: base, p2: base, conflicts: [], at: "t" }),
      "",
    ].join("\n"),
  );
  preparerSur(r, [user("objectif")]);
  const d = dernierBrouillon(ctxDe(r).dossier)!;
  const dec = readFileSync(join(d.dir, "DECISIONS.md"), "utf-8");
  const h = readFileSync(join(d.dir, "HANDOFF.md"), "utf-8");
  propriete(dec.includes("Lane unite-integree intégrée") && dec.includes("intégration attestée"), "l'intégration attestée est publiable");
  propriete(!dec.includes("unite-hors"), "un commit hors de l'histoire n'est pas attesté");
  propriete(h.includes("En attente : unite-attente"), "une tentative ouverte est en attente");
});

// ============================================================================ publication

function examinerOk(r: string) {
  const ex = examiner(r);
  if (!ex.ok) throw new Error(`examen refusé : ${ex.raison}`);
  return ex;
}

couverture("P4-X1", "publication nominale : commit exact, premier ajout, index hors périmètre préservé", () => {
  const r = depot();
  preparerSur(r);
  const base = g(r, "rev-parse", "HEAD").trim();
  const idxAvant = g(r, "ls-files", "-s");
  const ex = examinerOk(r);
  propriete(statusVide(r) && !existsSync(join(r, ".agents")), "l'examen n'écrit rien");
  const res = publier(r, ex.empreinte);
  propriete(res.ok, `publié (${res.arret?.motif ?? ""})`);
  propriete(g(r, "rev-parse", "HEAD^").trim() === base, "parent attendu");
  const commites = g(r, "diff-tree", "--no-commit-id", "-r", "--name-only", "HEAD^", "HEAD").trim().split("\n").sort();
  propriete(
    JSON.stringify(commites) === JSON.stringify(ex.objet.chemins.map((c) => c.chemin).sort()),
    "le commit porte exactement les chemins autorisés",
  );
  for (const c of ex.objet.chemins) {
    const [mode, , blob] = g(r, "ls-tree", "HEAD", "--", c.chemin).trim().split(/\s+/);
    propriete(mode === "100644" && blob === c.blob, `blob et mode committés : ${c.chemin}`);
  }
  const idxApres = g(r, "ls-files", "-s").split("\n").filter((l) => l && !l.includes(".agents/memory/")).join("\n");
  propriete(idxApres === idxAvant.trim(), "entrées d'index hors périmètre préservées");
  propriete(statusVide(r) && dirtyRoot(r).length === 0, "racine propre après publication");
  propriete(publier(r, ex.empreinte).ok === false, "une même empreinte ne publie pas deux fois");
});

couverture("P4-X2", "racine sale : publication refusée, rien appliqué, preuves conservées", () => {
  const r = depot();
  preparerSur(r);
  const ex = examinerOk(r);
  writeFileSync(join(r, "brouillon-perso.txt"), "x\n");
  const head = g(r, "rev-parse", "HEAD").trim();
  const res = publier(r, ex.empreinte);
  propriete(!res.ok && res.arret?.etape === "avant-application", "refus avant application");
  propriete(!existsSync(join(r, ".agents")), "rien n'est appliqué");
  propriete(g(r, "rev-parse", "HEAD").trim() === head, "aucun commit");
  propriete(res.preuves !== undefined && existsSync(join(res.preuves, "status-avant.txt")), "preuves conservées");
});

couverture("P4-X3", "l'empreinte lie le contenu : une autre empreinte ou un contenu changé est refusé", () => {
  const r = depot();
  preparerSur(r);
  const ex = examinerOk(r);
  propriete(publier(r, "0".repeat(64)).ok === false, "empreinte erronée refusée");
  // Même chemin, contenu changé dans le brouillon après examen.
  const d = dernierBrouillon(ctxDe(r).dossier)!;
  writeFileSync(join(d.dir, "HANDOFF.md"), "# HANDOFF\n\nautre contenu\n");
  const res = publier(r, ex.empreinte);
  propriete(!res.ok && !existsSync(join(r, ".agents")), "contenu changé sur le même chemin : refus, rien appliqué");
});

couverture("P4-X4", "l'empreinte lie les crochets : un crochet ajouté après examen est refusé", () => {
  const r = depot();
  preparerSur(r);
  const ex = examinerOk(r);
  // Même qualifié, un crochet absent de l'examen change l'objet autorisé.
  crochet(r, "pre-commit");
  const head = g(r, "rev-parse", "HEAD").trim();
  const res = publier(r, ex.empreinte);
  propriete(!res.ok && res.arret?.etape === "empreinte", "crochet non examiné : refus");
  propriete(g(r, "rev-parse", "HEAD").trim() === head && !existsSync(join(r, ".agents")), "HEAD au parent, rien appliqué");
});

couverture("P4-X5", "contenu changé sur le même chemin entre application et commit : arrêt avant commit", () => {
  const r = depot();
  preparerSur(r);
  const ex = examinerOk(r);
  const head = g(r, "rev-parse", "HEAD").trim();
  const res = publier(r, ex.empreinte, undefined, (etape, ctx) => {
    if (etape === "apres-application") writeFileSync(join(ctx.racine, ".agents/memory/HANDOFF.md"), "falsifié\n");
  });
  propriete(!res.ok && res.arret?.etape === "avant-commit", "arrêt avant le commit");
  propriete(g(r, "rev-parse", "HEAD").trim() === head, "aucun commit");
  propriete((res.retourArriere ?? []).some((l) => l.includes("ajout")), "retour arrière décrit, ajouts distingués");
});

couverture("P4-X6", "entrée hors périmètre introduite en cours d'opération : arrêt avant commit", () => {
  for (const etape of ["apres-application", "apres-indexation"] as const) {
    const r = depot();
    preparerSur(r);
    const ex = examinerOk(r);
    const head = g(r, "rev-parse", "HEAD").trim();
    const res = publier(r, ex.empreinte, undefined, (e, ctx) => {
      if (e !== etape) return;
      writeFileSync(join(ctx.racine, "intrus.txt"), "x\n");
      g(ctx.racine, "add", "intrus.txt");
    });
    propriete(!res.ok && g(r, "rev-parse", "HEAD").trim() === head, `intrus à l'étape ${etape} : aucun commit`);
  }
});

couverture("P4-X7", "un filtre applicable aux chemins publiés est refusé à l'examen, avant toute application", () => {
  const r = depot();
  writeFileSync(join(r, ".gitattributes"), ".agents/memory/*.md filter=majuscules\n");
  g(r, "config", "filter.majuscules.clean", "tr a-z A-Z");
  g(r, "config", "filter.majuscules.smudge", "cat");
  g(r, "add", ".gitattributes");
  g(r, "commit", "-q", "-m", "attributs");
  preparerSur(r);
  const ex = examiner(r);
  propriete(!ex.ok && /attribut filter=majuscules/.test(ex.raison), "filtre qualifié et refusé à l'examen");
  const head = g(r, "rev-parse", "HEAD").trim();
  const res = publier(r, "0".repeat(64));
  propriete(!res.ok && g(r, "rev-parse", "HEAD").trim() === head && !existsSync(join(r, ".agents")) && statusVide(r), "HEAD au parent, rien appliqué");
});

couverture("P4-X18", "un filtre apparu en cours d'opération change les blobs indexés : arrêt avant le commit", () => {
  const r = depot();
  g(r, "config", "filter.majuscules.clean", "tr a-z A-Z");
  g(r, "config", "filter.majuscules.smudge", "cat");
  preparerSur(r);
  const ex = examinerOk(r);
  const head = g(r, "rev-parse", "HEAD").trim();
  const res = publier(r, ex.empreinte, undefined, (etape, cx) => {
    if (etape !== "apres-application") return;
    mkdirSync(join(cx.gitDir, "info"), { recursive: true });
    writeFileSync(join(cx.gitDir, "info", "attributes"), ".agents/memory/*.md filter=majuscules\n");
  });
  propriete(!res.ok && res.arret?.etape === "apres-indexation", "blob indexé différent : arrêt");
  propriete(g(r, "rev-parse", "HEAD").trim() === head, "HEAD au parent");
});

couverture("P4-X8", "crochet qualifié en échec pendant le commit : arrêt, HEAD au parent, preuves et retour arrière", () => {
  const r = depot();
  crochet(r, "pre-commit");
  preparerSur(r);
  const ex = examinerOk(r);
  propriete(ex.objet.crochets.some((h) => h.nom === "pre-commit" && h.sequence && h.qualifie), "le crochet est qualifié dans l'examen");
  const head = g(r, "rev-parse", "HEAD").trim();
  // Le crochet pre-commit de la configuration refuse sous PI_SUBAGENT_ROLE : un échec réel, crochets actifs.
  process.env["PI_SUBAGENT_ROLE"] = "worker";
  let res;
  try {
    res = publier(r, ex.empreinte);
  } finally {
    delete process.env["PI_SUBAGENT_ROLE"];
  }
  propriete(!res.ok && res.arret?.etape === "avant-commit" && g(r, "rev-parse", "HEAD").trim() === head, "aucun commit, HEAD au parent");
  const sortie = res.preuves !== undefined && existsSync(join(res.preuves, "commit.txt"))
    ? readFileSync(join(res.preuves, "commit.txt"), "utf-8")
    : "";
  propriete(sortie.includes("refused by pre-commit"), "sortie du crochet conservée");
  propriete(existsSync(join(r, ".agents/memory/HANDOFF.md")), "aucune restauration automatique");
});

couverture("P4-X9", "un crochet de la séquence non qualifié est refusé à l'examen, avant toute application ; HEAD reste au parent", () => {
  const cas: [string, string][] = [
    ["pre-commit", "#!/bin/sh\necho x > ajoute-par-crochet.txt\ngit add ajoute-par-crochet.txt\n"],
    ["commit-msg", "#!/bin/sh\nexit 0\n"],
    ["post-commit", "#!/bin/sh\nexit 0\n"],
  ];
  for (const [nom, script] of cas) {
    const r = depot();
    crochet(r, nom, script);
    preparerSur(r);
    const ex = examiner(r);
    propriete(!ex.ok && ex.raison.includes("non qualifié") && ex.raison.includes(nom), `${nom} non qualifié : examen refusé`);
    const head = g(r, "rev-parse", "HEAD").trim();
    const res = publier(r, "0".repeat(64));
    propriete(
      !res.ok && g(r, "rev-parse", "HEAD").trim() === head && !existsSync(join(r, ".agents")) && !existsSync(join(r, "ajoute-par-crochet.txt")) && statusVide(r),
      `${nom} : HEAD au parent, rien appliqué, crochet jamais exécuté`,
    );
  }
  const r = depot();
  g(r, "config", "hook.lint.command", "true");
  g(r, "config", "hook.lint.event", "pre-commit");
  preparerSur(r);
  const ex = examiner(r);
  propriete(!ex.ok && /hook\.\*/.test(ex.raison), "crochet déclaré par configuration : examen refusé");
});

couverture("P4-X15", "crochets qualifiés de la configuration pi : publication conforme, crochets actifs", () => {
  const r = depot();
  for (const n of ["pre-commit", "commit-msg", "reference-transaction"]) crochet(r, n);
  preparerSur(r);
  const ex = examiner(r);
  propriete(ex.ok, `crochets identiques à la configuration : examen admis (${ex.ok ? "" : ex.raison})`);
  if (!ex.ok) return;
  propriete(ex.objet.crochets.filter((h) => h.sequence && h.qualifie).length === 3, "trois crochets de la séquence, qualifiés");
  const base = g(r, "rev-parse", "HEAD").trim();
  const res = publier(r, ex.empreinte);
  propriete(res.ok && g(r, "rev-parse", "HEAD^").trim() === base, `publié sous crochets actifs (${res.arret?.motif ?? ""})`);
  propriete(g(r, "log", "-1", "--format=%s").trim() === MESSAGE_COMMIT && statusVide(r), "message accepté par commit-msg, racine propre");
});

couverture("P4-X16", "fenêtre exclusive rompue (ajout à l'index après les contrôles) : écart constaté après le commit, retour soumis à décision", () => {
  const r = depot();
  preparerSur(r);
  const ex = examinerOk(r);
  const res = publier(r, ex.empreinte, undefined, (etape, cx) => {
    if (etape !== "avant-commit") return;
    writeFileSync(join(cx.racine, "intrus.txt"), "x\n");
    g(cx.racine, "add", "intrus.txt");
  });
  propriete(!res.ok && res.arret?.etape === "apres-commit", "écart constaté après le commit");
  propriete((res.retourArriere ?? []).some((l) => l.includes("décision distincte")), "retour arrière soumis à décision");
});

couverture("P4-X20", "référence locale divergente : un crochet égal à une copie locale modifiée n'est pas qualifié ; HEAD au parent", () => {
  // Une configuration locale (PI_CODING_AGENT_DIR) dont le pre-commit a changé, et le même crochet dans le dépôt :
  // les deux copies sont identiques, aucune n'est le crochet adjugé.
  const locale = realpathSync(mkdtempSync(join(tmpdir(), "p4-config-divergente-")));
  jetables.push(locale);
  mkdirSync(join(locale, "git-hooks"));
  const modifie = `${readFileSync(join(CONFIGURATION, "git-hooks", "pre-commit"), "utf-8")}\necho modifie > /dev/null\n`;
  writeFileSync(join(locale, "git-hooks", "pre-commit"), modifie);
  const r = depot();
  crochet(r, "pre-commit", modifie);
  preparerSur(r);
  const avant = process.env["PI_CODING_AGENT_DIR"];
  process.env["PI_CODING_AGENT_DIR"] = locale;
  try {
    const ex = examiner(r);
    propriete(!ex.ok && ex.raison.includes("non qualifié") && ex.raison.includes("pre-commit"), "crochet divergent de l'empreinte adjugée : examen refusé");
    const head = g(r, "rev-parse", "HEAD").trim();
    const res = publier(r, "0".repeat(64));
    propriete(!res.ok && g(r, "rev-parse", "HEAD").trim() === head && !existsSync(join(r, ".agents")), "HEAD au parent, rien appliqué");
  } finally {
    process.env["PI_CODING_AGENT_DIR"] = avant;
  }
});

couverture("P4-X21", "git ne permet pas de lire la configuration des crochets : l'examen échoue", () => {
  const r = depot();
  preparerSur(r);
  const sansChemin: typeof gitReel = (args, cwd) => (args[0] === "rev-parse" && args[1] === "--git-path" ? { code: 128, out: "", err: "fatal" } : gitReel(args, cwd));
  const ex1 = examiner(r, sansChemin);
  propriete(!ex1.ok && /chemin des crochets illisible/.test(ex1.raison), "chemin des crochets illisible : examen refusé");
  const configIllisible: typeof gitReel = (args, cwd) => (args[0] === "config" && args.includes("--get-regexp") ? { code: 3, out: "", err: "bad config" } : gitReel(args, cwd));
  const ex2 = examiner(r, configIllisible);
  propriete(!ex2.ok && /configuration des crochets illisible/.test(ex2.raison), "configuration illisible : examen refusé");
});

test("les empreintes adjugées des crochets sont celles de git-hooks/ du dépôt", () => {
  for (const [nom, s] of Object.entries(CROCHETS_ADJUGES)) {
    assert.equal(createHash("sha256").update(readFileSync(join(import.meta.dirname, "..", "git-hooks", nom))).digest("hex"), s, nom);
  }
});

couverture("P4-X17", "destination réelle hors du dépôt (lien sur le chemin) : examen refusé, rien écrit ailleurs", () => {
  const r = depot();
  const ailleurs = realpathSync(mkdtempSync(join(tmpdir(), "p4-ailleurs-")));
  jetables.push(ailleurs);
  symlinkSync(ailleurs, join(r, ".agents"));
  g(r, "add", ".agents");
  g(r, "commit", "-q", "-m", "lien");
  preparerSur(r);
  const ex = examiner(r);
  propriete(!ex.ok && /destination non sûre/.test(ex.raison), "lien sur le chemin : examen refusé");
  const res = publier(r, "0".repeat(64));
  propriete(!res.ok && readdirSync(ailleurs).length === 0, "rien écrit hors du dépôt");
});

couverture("P4-X19", "fichier publié devenu lié entre l'examen et l'application : arrêt avant application, rien écrit au travers", () => {
  const r = depot();
  mkdirSync(join(r, ".agents", "memory"), { recursive: true });
  writeFileSync(join(r, ".agents", "memory", "HANDOFF.md"), "# HANDOFF\n\nancien\n");
  g(r, "add", ".agents");
  g(r, "commit", "-q", "-m", "mémoire");
  preparerSur(r);
  const ex = examinerOk(r);
  precondition(ex.objet.chemins.some((c) => c.chemin === ".agents/memory/HANDOFF.md"), "HANDOFF est publié");
  const ailleurs = realpathSync(mkdtempSync(join(tmpdir(), "p4-ailleurs-")));
  jetables.push(ailleurs);
  const head = g(r, "rev-parse", "HEAD").trim();
  const res = publier(r, ex.empreinte, undefined, (etape, cx) => {
    if (etape === "avant-application") linkSync(join(cx.racine, ".agents/memory/HANDOFF.md"), join(ailleurs, "lie.md"));
  });
  propriete(!res.ok && res.arret?.etape === "avant-application" && /destination non sûre/.test(res.arret.motif), "arrêt avant application");
  propriete(readFileSync(join(ailleurs, "lie.md"), "utf-8") === "# HANDOFF\n\nancien\n" && g(r, "rev-parse", "HEAD").trim() === head, "rien écrit au travers, HEAD au parent");
});

couverture("P4-X10", "un run ouvert avant le commit arrête la publication ; la porte refuse pendant ce temps", () => {
  const r = depot();
  preparerSur(r);
  const ex = examinerOk(r);
  const head = g(r, "rev-parse", "HEAD").trim();
  let porte: string[] = [];
  const res = publier(r, ex.empreinte, undefined, (etape, ctx) => {
    if (etape === "apres-application") porte = dirtyRoot(ctx.racine);
    if (etape === "avant-commit") mkdirSync(join(ctx.racine, ".pi-subagent-runs", "run9.lease"), { recursive: true });
  });
  propriete(porte.length > 0, "fichiers appliqués : la porte d'intégration refuse");
  propriete(!res.ok && /run ouvert/.test(res.arret?.motif ?? ""), "run détecté : arrêt");
  propriete(g(r, "rev-parse", "HEAD").trim() === head, "aucun commit");
});

couverture("P4-X11", "un run ouvert, un contexte d'intégration ou une lane refusent la publication", () => {
  const cas: [string, (r: string, ctx: Contexte) => void][] = [
    ["bail", (r) => mkdirSync(join(r, ".pi-subagent-runs", "run1.lease"), { recursive: true })],
    ["intégration", (_r, ctx) => mkdirSync(join(ctx.communDir, "pi-integrations", "x"), { recursive: true })],
    ["lane", (r, ctx) => {
      g(r, "branch", "lane-1");
      mkdirSync(join(ctx.communDir, "pi-lanes"), { recursive: true });
      g(r, "worktree", "add", "-q", join(ctx.communDir, "pi-lanes", "l1"), "lane-1");
    }],
  ];
  for (const [nom, poser] of cas) {
    const r = depot();
    preparerSur(r);
    const ex = examinerOk(r);
    poser(r, ctxDe(r));
    propriete(runOuvert(ctxDe(r)).length > 0, `${nom} : run détecté`);
    const res = publier(r, ex.empreinte);
    propriete(!res.ok && !existsSync(join(r, ".agents")), `${nom} : refus, rien appliqué`);
  }
});

couverture("P4-X12", "verrou tenu : la publication est refusée", () => {
  const r = depot();
  preparerSur(r);
  const ex = examinerOk(r);
  const v = prendreVerrou(ctxDe(r).dossier, "préparation en cours");
  precondition(v.ok, "verrou pris");
  const res = publier(r, ex.empreinte);
  if (v.ok) v.liberer();
  propriete(!res.ok && !existsSync(join(r, ".agents")), "refus, rien appliqué");
});

couverture("P4-X13", "seconde publication : chemins déduits du diff effectif, préexistants distingués", () => {
  const r = depot();
  preparerSur(r);
  const ex1 = examinerOk(r);
  precondition(publier(r, ex1.empreinte).ok, "première publication");
  preparerSur(r, [user("DÉCISION : nouvelle règle | RAISON : test")]);
  const ex2 = examinerOk(r);
  const chemins = ex2.objet.chemins.map((c) => c.chemin).sort();
  propriete(!chemins.includes(".agents/memory/LEARNINGS.md"), "LEARNINGS inchangé n'est pas dans le commit");
  propriete(ex2.objet.chemins.every((c) => c.preexistant), "les chemins modifiés sont préexistants");
  const res = publier(r, ex2.empreinte);
  propriete(res.ok, "seconde publication");
  propriete(g(r, "show", "HEAD:.agents/memory/LEARNINGS.md") === g(r, "show", "HEAD^:.agents/memory/LEARNINGS.md"), "LEARNINGS jamais réécrit");
});

couverture("P4-X14", "enchaînement : intégration, préparation, publication autorisée, racine propre", () => {
  const r = depot();
  const base = g(r, "rev-parse", "HEAD").trim();
  writeFileSync(join(r, "module.py"), "x = 1\n");
  g(r, "add", "module.py");
  g(r, "commit", "-q", "-m", "intégration de lane");
  const c = g(r, "rev-parse", "HEAD").trim();
  mkdirSync(join(r, ".pi-subagent-runs"));
  writeFileSync(
    join(r, ".pi-subagent-runs", "run2-integrations.jsonl"),
    `${JSON.stringify({ event: "ATTEMPT_OPENED", id: "b1", work_unit: "u-module", seq: 1, p1: base, p2: base, conflicts: [], at: "t" })}\n` +
      `${JSON.stringify({ event: "COMMITTED", id: "b1", commit: c, tree: "t", at: "t" })}\n`,
  );
  propriete(dirtyRoot(r).length === 0, "après le run, la racine est propre");
  preparer(ctxDe(r), { declencheur: "fin-de-run", entrees: SESSION });
  propriete(dirtyRoot(r).length === 0, "la préparation ne salit pas la racine");
  const ex = examinerOk(r);
  propriete(publier(r, ex.empreinte).ok, "publication autorisée");
  propriete(dirtyRoot(r).length === 0, "la porte voit une racine propre après le commit dédié");
  propriete(g(r, "show", "HEAD:.agents/memory/DECISIONS.md").includes("Lane u-module intégrée"), "fait attesté publié");
});

// ============================================================================ câblage dans pi-session-journal

/**
 * Le module du journal, chargé une fois avec un journal et un répertoire de configuration jetables :
 * `JOURNAL_PATH` se fixe au chargement, et aucune épreuve ne doit écrire le vrai journal.
 */
async function journal() {
  const agent = realpathSync(mkdtempSync(join(tmpdir(), "p4-agent-")));
  jetables.push(agent);
  process.env["PI_JOURNAL_PATH"] = join(agent, "journal.md");
  process.env["PI_CODING_AGENT_DIR"] = agent;
  const module = await import("../extensions/pi-session-journal/index.ts");
  return { module, agent };
}

function monterJournal(module: { default: (pi: unknown) => void }, cwd: string, entrees: unknown[]) {
  const h = new Map<string, (...a: unknown[]) => unknown>();
  const dits: { texte: string; genre?: string }[] = [];
  module.default({
    on: (n: string, f: (...a: unknown[]) => unknown) => h.set(n, f),
    setSessionName: () => {},
    exec: async () => ({ stdout: "main", stderr: "", code: 0 }),
  });
  const ctx = {
    cwd,
    hasUI: true,
    ui: { notify: (texte: string, genre?: string) => dits.push({ texte, genre }), setStatus: () => {} },
    sessionManager: { getEntries: () => entrees },
  };
  return { h, ctx, dits };
}

couverture("P4-J1", "câblage : écrivain désactivé par défaut, la fermeture ne prépare rien", async () => {
  const { module } = await journal();
  delete process.env["PI_PROJECT_MEMORY"];
  const r = depot();
  const { h, ctx } = monterJournal(module, r, SESSION);
  await h.get("session_start")!({ reason: "startup" }, ctx);
  await h.get("session_shutdown")!({}, ctx);
  propriete(!existsSync(join(r, ".git", "pi-memory")), "aucun brouillon sans activation");
  propriete(statusVide(r), "arbre intact");
});

couverture("P4-J2", "câblage : la fermeture prépare, le démarrage suivant signale le brouillon", async () => {
  const { module } = await journal();
  process.env["PI_PROJECT_MEMORY"] = "1";
  try {
    const r = depot();
    const a = monterJournal(module, r, SESSION);
    await a.h.get("session_start")!({ reason: "startup" }, a.ctx);
    await a.h.get("session_shutdown")!({}, a.ctx);
    propriete(a.dits.some((d) => /brouillon 1 préparé/.test(d.texte)), "la préparation est dite");
    propriete(statusVide(r), "arbre intact");
    const b = monterJournal(module, r, []);
    await b.h.get("session_start")!({ reason: "startup" }, b.ctx);
    propriete(b.dits.some((d) => /brouillon 1 non publié, à jour/.test(d.texte)), "le démarrage signale le brouillon récupérable");
  } finally {
    delete process.env["PI_PROJECT_MEMORY"];
  }
});

couverture("P4-J3", "câblage : compaction et fin de run préparent, jamais pendant un run ouvert", async () => {
  const { module } = await journal();
  process.env["PI_PROJECT_MEMORY"] = "1";
  try {
    const r = depot();
    const a = monterJournal(module, r, SESSION);
    await a.h.get("session_before_compact")!({}, a.ctx);
    propriete(dernierBrouillon(ctxDe(r).dossier)?.meta.declencheur === "compaction", "la compaction prépare");
    mkdirSync(join(r, ".pi-subagent-runs"));
    const reg = join(r, ".pi-subagent-runs", "run3-integrations.jsonl");
    writeFileSync(reg, "");
    await a.h.get("turn_end")!({}, a.ctx); // référence
    mkdirSync(join(r, ".pi-subagent-runs", "run3.lease"));
    writeFileSync(reg, `${JSON.stringify({ event: "ATTEMPT_OPENED", id: "z", work_unit: "u", seq: 1, p1: "x", p2: "x", conflicts: [], at: "t" })}\n`);
    await a.h.get("turn_end")!({}, a.ctx);
    propriete(dernierBrouillon(ctxDe(r).dossier)?.meta.declencheur === "compaction", "run ouvert : pas de préparation");
    rmSync(join(r, ".pi-subagent-runs", "run3.lease"), { recursive: true });
    await a.h.get("turn_end")!({}, a.ctx);
    propriete(dernierBrouillon(ctxDe(r).dossier)?.meta.declencheur === "fin-de-run", "run fermé : la fin de run prépare");
    propriete(statusVide(r), "arbre intact");
  } finally {
    delete process.env["PI_PROJECT_MEMORY"];
  }
});

test("le message du commit dédié passe le crochet commit-msg du dépôt (Conventional Commits)", () => {
  const d = mkdtempSync(join(tmpdir(), "p4-message-"));
  try {
    writeFileSync(join(d, "MSG"), `${MESSAGE_COMMIT}\n`);
    const r = spawnSync(join(import.meta.dirname, "..", "git-hooks", "commit-msg"), [join(d, "MSG")], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.ok(MESSAGE_COMMIT.length <= 72);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});
