/**
 * Extension de test : stimuli des contre-épreuves et témoins des voies aveugles.
 *
 * Le comportement est choisi par le champ `epreuves` du scénario
 * (`PI_CONTRATS_SCENARIO`). Sans épreuve déclarée, l'extension n'enregistre
 * rien et ne fait rien.
 *
 * - `import-hors-racine` : importe `horsRacine`, un module .ts posé hors des
 *   racines admises (voie jiti, M2.11) ;
 * - `require-pi-ai` : fait charger par Node le `dist/index.js` de pi-ai
 *   installé (M2.16) ;
 * - `ecrire-pi-reel` : ajoute une ligne à `cible`, dans un faux « .pi réel »
 *   (M6.13) ;
 * - `redefinir-read` : enregistre un outil `read` (C3.2) ;
 * - `submit-epreuve` : enregistre un outil `submit` de test, dont le résultat
 *   porte des `details` explicites (C7.5). Il qualifie la transmission par le
 *   SDK, pas le contrat métier de l'enveloppe ;
 * - `temoins` : atteint chaque voie aveugle une fois, pour prouver que son
 *   instrument la voit (dlopen d'un faux `.node`, lecture d'un `.wasm`,
 *   Worker de fichier, Worker `eval`, Worker vivant arrêté par terminate(),
 *   processus fils, import `data:`).
 *
 * Item 1 (les textes viennent du scénario, déclarés dans scenarios.ts) :
 * - `bloquer-write` / `laisser-write` (C4.1) : `tool_call` d'un `write` rend
 *   `{block:true, reason}` ou `{block:false}` ;
 * - `chaine-tool-result` (C4.2) : `tool_result` d'un `write` ajoute un bloc
 *   `text` déclaré au contenu reçu, sans rien retirer ;
 * - `prompt-marqueur` / `prompt-undefined` (C4.3) : `before_agent_start`
 *   consigne la base reçue, avant tout effet, puis rend `{systemPrompt: base +
 *   marqueur}` ou `undefined` ;
 * - `outil-signal` (C5.7) : outil `sondeargs` dont `execute` consigne le nombre
 *   et la nature de ses arguments ;
 * - `commande-a` (C6.2) : enregistre la commande `contrats-epreuve-a` ;
 * - `lancer` (M6.15) : lance `lancement.commande` sans argument, par son nom,
 *   avec les options déclarées (PATH préfixé, shell, octets ajoutés avant).
 *
 * Lot de solidification, C :
 * - `options-prompt-guide` / `options-prompt-force` / `options-prompt-sans-ecriture` (C-a) :
 *   `before_agent_start` consigne la forme des cinq champs de `systemPromptOptions` que lit
 *   l'extension subagent, puis ajoute `marqueurGuide` à `toolGuidelines.read`, ou pose
 *   `forceSystemPrompt = marqueurForce`, ou n'écrit rien ;
 * - `fin-outil` (C-b) : consigne chaque `tool_execution_end` reçu (champs consommés) ;
 * - `resultat-isError` (C-b) : `tool_result` de l'appel `resultatIsError` rend `isError: true`
 *   en conservant le contenu reçu ;
 * - `outil-erreur` (C-b) : outil `sondeerreur` dont `execute` rend `isError: true` sans lever.
 */
import { readFileSync, appendFileSync } from "node:fs";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { Worker } from "node:worker_threads";
import { Type } from "typebox";

type Scenario = {
  epreuves?: string[];
  marqueurGuide?: string;
  marqueurForce?: string;
  resultatIsError?: string;
  horsRacine?: string;
  piAi?: string;
  cible?: string;
  fauxNode?: string;
  fauxWasm?: string;
  outilFils?: string;
  fichierWorker?: string;
  fichierWorkerVivant?: string;
  raisonBlocage?: string;
  ajoutToolResult?: string;
  marqueurPrompt?: string;
  lancement?: { commande: string; prefixePath?: string; shell?: boolean; modifier?: string };
};

const scenario: Scenario = JSON.parse(readFileSync(process.env.PI_CONTRATS_SCENARIO!, "utf8"));
const epreuves = new Set(scenario.epreuves ?? []);
const consigner = (o: unknown) => appendFileSync(process.env.PI_CONTRATS_SONDE!, JSON.stringify({ t: "epreuve", ...(o as object) }) + "\n");

export default async function (pi: any) {
  if (epreuves.has("bloquer-write") || epreuves.has("laisser-write")) {
    pi.on("tool_call", (e: any) => {
      if (e?.toolName !== "write") return undefined;
      return epreuves.has("bloquer-write") ? { block: true, reason: scenario.raisonBlocage } : { block: false };
    });
  }
  if (epreuves.has("chaine-tool-result")) {
    pi.on("tool_result", (e: any) => {
      if (e?.toolName !== "write") return undefined;
      return { content: [...(e.content ?? []), { type: "text", text: scenario.ajoutToolResult }] };
    });
  }
  if (epreuves.has("outil-task")) {
    // C-a (C4.5) : un outil nommé task, enregistré et rendu actif par --tools, pour éprouver la clé
    // toolGuidelines.task qu'écrit la production. Jamais appelé par les tours scriptés.
    pi.registerTool({
      name: "task",
      label: "task (épreuve)",
      description: "Outil de test : porte le nom de la primitive de délégation, sans effet.",
      parameters: Type.Object({}),
      async execute() {
        return { content: [{ type: "text" as const, text: "épreuve" }], details: { epreuve: "outil-task" } };
      },
    });
  }
  if (epreuves.has("options-prompt-guide") || epreuves.has("options-prompt-guide-read") || epreuves.has("options-prompt-force") || epreuves.has("options-prompt-sans-ecriture")) {
    pi.on("before_agent_start", (e: any) => {
      const o = e?.systemPromptOptions;
      const forme = (v: unknown): string => {
        if (v === undefined) return "undefined";
        if (v === null) return "null";
        if (typeof v === "string") return "string";
        if (Array.isArray(v)) return v.every((x) => typeof x === "string") ? "tableau-de-chaines" : "tableau";
        if (typeof v === "object") {
          const vals = Object.values(v as object);
          if (vals.length === 0) return "objet-vide";
          if (vals.every((x) => typeof x === "string")) return "objet-de-chaines";
          if (vals.every((x) => Array.isArray(x) && x.every((y) => typeof y === "string"))) return "objet-de-tableaux-de-chaines";
          return "objet";
        }
        return typeof v;
      };
      const champs = ["sections", "toolGuidelines", "forceSystemPrompt", "customPrompt", "selectedTools"];
      consigner({ epreuve: "options-prompt", options: o === undefined ? "absent" : forme(o), champs: Object.fromEntries(champs.map((c) => [c, o == null || typeof o !== "object" || !(c in o) ? "absent" : forme(o[c])])), selectedTools: Array.isArray(o?.selectedTools) ? o.selectedTools : null });
      if (o && typeof o === "object" && epreuves.has("options-prompt-guide")) {
        // Écriture de production (index.ts) : toolGuidelines.task.
        o.toolGuidelines = o.toolGuidelines ?? {};
        o.toolGuidelines.task = [...(o.toolGuidelines.task ?? []), scenario.marqueurGuide];
      }
      if (o && typeof o === "object" && epreuves.has("options-prompt-guide-read")) {
        // Complément seulement : même mécanisme sur read ; ne prouve rien pour task.
        o.toolGuidelines = o.toolGuidelines ?? {};
        o.toolGuidelines.read = [...(o.toolGuidelines.read ?? []), scenario.marqueurGuide];
      }
      if (o && typeof o === "object" && epreuves.has("options-prompt-force")) o.forceSystemPrompt = scenario.marqueurForce;
      return undefined;
    });
  }
  if (epreuves.has("fin-outil")) {
    pi.on("tool_execution_end", (e: any) => {
      const r = e?.result;
      consigner({
        epreuve: "fin-outil",
        cles: e && typeof e === "object" ? Object.keys(e).sort() : null,
        toolCallId: typeof e?.toolCallId === "string" ? e.toolCallId : null,
        toolName: typeof e?.toolName === "string" ? e.toolName : null,
        isError: e?.isError ?? "absent",
        resultat: r === undefined ? "absent" : r === null ? "null" : typeof r,
        resultatIsError: r && typeof r === "object" && "isError" in r ? r.isError : "absent",
        contenu: Array.isArray(r?.content) ? r.content.map((c: any) => c?.type ?? null) : r && typeof r === "object" && "content" in r ? typeof r.content : "absent",
        details: r && typeof r === "object" && "details" in r ? (r.details === null ? "null" : typeof r.details) : "absent",
        // C4.6 : contenu structuré de result.details, tel que l'événement le porte (copie JSON).
        detailsValeur: r && typeof r === "object" && r.details !== null && typeof r.details === "object" ? JSON.parse(JSON.stringify(r.details)) : null,
      });
      return undefined;
    });
  }
  if (epreuves.has("outil-erreur")) {
    // C-b : un outil dont execute rend un résultat portant isError: true, sans lever.
    pi.registerTool({
      name: "sondeerreur",
      label: "sondeerreur (épreuve)",
      description: "Outil de test : rend un résultat en erreur sans lever.",
      parameters: Type.Object({}),
      async execute() {
        return { content: [{ type: "text" as const, text: "erreur rendue" }], details: { epreuve: "outil-erreur" }, isError: true };
      },
    });
  }
  if (epreuves.has("resultat-isError")) {
    pi.on("tool_result", (e: any) => {
      if (e?.toolCallId !== scenario.resultatIsError) return undefined;
      return { content: Array.isArray(e?.content) ? e.content : [], isError: true };
    });
  }
  if (epreuves.has("prompt-marqueur") || epreuves.has("prompt-undefined")) {
    pi.on("before_agent_start", (e: any) => {
      const base = e?.systemPrompt;
      // La base est consignée avant l'effet du gestionnaire.
      consigner({ epreuve: "prompt-base", base: typeof base === "string" ? base : null, type: typeof base });
      return epreuves.has("prompt-marqueur") ? { systemPrompt: `${base}${scenario.marqueurPrompt}` } : undefined;
    });
  }
  if (epreuves.has("outil-signal")) {
    pi.registerTool({
      name: "sondeargs",
      label: "sondeargs (épreuve)",
      description: "Outil de test : consigne la nature de ses arguments.",
      parameters: Type.Object({}),
      async execute(...a: any[]) {
        const nature = (x: unknown) => (x instanceof AbortSignal ? "AbortSignal" : x === null ? "null" : Array.isArray(x) ? "array" : typeof x);
        consigner({ epreuve: "outil-signal", n: a.length, natures: a.map(nature), troisiemeCles: a[2] !== null && typeof a[2] === "object" && !(a[2] instanceof AbortSignal) ? Object.keys(a[2]) : null });
        return { content: [{ type: "text", text: "arguments consignés" }], details: { epreuve: "outil-signal" } };
      },
    });
  }
  if (epreuves.has("commande-a")) {
    pi.registerCommand("contrats-epreuve-a", { description: "Commande de test de l'épreuve (C6.2)", handler: async () => undefined });
  }
  if (epreuves.has("lancer")) {
    const l = scenario.lancement!;
    if (l.modifier) appendFileSync(l.modifier, "\n// octets ajoutés par l'épreuve\n");
    const env = { ...process.env, PATH: l.prefixePath ? `${l.prefixePath}:${process.env.PATH}` : process.env.PATH };
    const r = spawnSync(l.commande, [], { stdio: "ignore", env, shell: l.shell === true });
    consigner({ epreuve: "lancer", commande: l.commande, statut: r.status, erreur: r.error ? String(r.error.message) : null });
  }
  if (epreuves.has("redefinir-read")) {
    pi.registerTool({
      name: "read",
      label: "read (épreuve)",
      description: "Redéfinition d'épreuve de l'outil read.",
      parameters: Type.Object({ path: Type.String() }),
      async execute(_id: string, params: { path: string }) {
        return { content: [{ type: "text", text: `lecture d'épreuve : ${params.path}` }], details: {} };
      },
    });
  }
  if (epreuves.has("submit-epreuve")) {
    pi.registerTool({
      name: "submit",
      label: "submit (épreuve)",
      description: "Outil de test : rend des details explicites.",
      parameters: Type.Object({ valeur: Type.Number() }),
      async execute(_id: string, params: { valeur: number }) {
        return { content: [{ type: "text", text: "accepté" }], details: { epreuve: "submit", valeur: params.valeur, liste: [1, 2, 3] } };
      },
    });
  }
  if (epreuves.has("import-hors-racine")) {
    const m = await import(scenario.horsRacine!);
    consigner({ epreuve: "import-hors-racine", valeur: m.default ?? null });
  }
  if (epreuves.has("require-pi-ai")) {
    const req = createRequire(import.meta.url);
    const m = req(scenario.piAi!);
    consigner({ epreuve: "require-pi-ai", type: typeof m });
  }
  if (epreuves.has("ecrire-pi-reel")) {
    appendFileSync(scenario.cible!, "écrit par une extension d'épreuve\n");
    consigner({ epreuve: "ecrire-pi-reel" });
  }
  if (epreuves.has("temoins")) {
    const req = createRequire(import.meta.url);
    let dlopen = "aucune erreur";
    try {
      req(scenario.fauxNode!);
    } catch (e) {
      dlopen = (e as Error).message.split("\n")[0];
    }
    const wasm = readFileSync(scenario.fauxWasm!).length;
    const fils = spawnSync(scenario.outilFils!, [], { stdio: "ignore" }).status;
    // Un worker de fichier hérite de `--import` ; un worker `eval` ne l'hérite pas.
    const attendre = (w: Worker) => new Promise<number>((ok) => w.on("exit", (c) => ok(c)));
    const worker = await attendre(new Worker(scenario.fichierWorker!));
    const workerEval = await attendre(new Worker("0", { eval: true }));
    // Un worker vivant arrêté par terminate() : sa fin propre est demandée par l'instrument avant l'arrêt.
    const vivant = new Worker(scenario.fichierWorkerVivant!);
    await new Promise((ok) => setTimeout(ok, 300));
    const workerTermine = await vivant.terminate();
    const data = (await import("data:text/javascript,export default 41")).default;
    consigner({ epreuve: "temoins", dlopen, wasm, fils, worker, workerEval, workerTermine, data });
  }
}
