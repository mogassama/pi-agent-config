/**
 * Adaptation T2, option (a) : témoin d'une exécution nominale (C6.2 par défaut, C2.9 pour l'arrêt H6) sous le Node qui l'exécute, avec l'instrument adapté et pi 0.86.0, puis
 * contre-épreuves sur la capture réelle (réanalyse de la trace altérée avec le contexte réel de l'exécution).
 *
 *   node --experimental-strip-types tests/pi-contrats/temoin-t2.ts <dossier neuf de conservation> [<id d'exécution nominale>]
 *
 * À lancer confiné, avec `PI_DIAG_STRACE` (journal réseau exigé, comme les campagnes), ou sous le surveillant du pilote
 * natif avec `PI_DIAG_RESEAU=mac-hors-ligne` et `PI_DIAG_HORS_LIGNE`. Une seule exécution.
 * Rend compte séparément de chaque résolution hors de l'installation (admise ou refusée, avec motif). Code 0 si et
 * seulement si C6.2 est conforme, journal réseau établi sans accès externe, et toutes les contre-épreuves conformes.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { admettreRequeteJiti, analyserCaptures, executer, lireReseau, type Brutes, type Constat } from "./harnais.ts";
import { EXECUTIONS_NOMINALES } from "./scenarios.ts";

const conserver = process.argv[2];
const idExecution = process.argv[3] ?? "C6.2";
if (!conserver || existsSync(conserver)) {
  console.error("usage : temoin-t2.ts <dossier neuf>");
  process.exit(9);
}
mkdirSync(conserver, { recursive: true });
const L: string[] = [];
const sortie = (code: number, resultat: object) => {
  writeFileSync(join(conserver, "temoin-t2.json"), JSON.stringify(resultat, null, 1) + "\n");
  writeFileSync(join(conserver, "temoin-t2.txt"), L.join("\n") + "\n");
  console.log(L.join("\n"));
  process.exit(code);
};
L.push(`TÉMOIN T2 (a) — ${idExecution} — node ${process.version} — ${new Date().toISOString()}`);
const j0 = lireReseau();
if (j0.etat !== "établi" || j0.externes.length) {
  L.push(`ARRÊT avant lancement : journal réseau ${j0.etat !== "établi" ? `non établi — ${j0.motif}` : `porteur d'accès externe (${j0.externes.length})`}`);
  sortie(1, { node: process.version, arret: L.at(-1), execute: false });
}
const x = EXECUTIONS_NOMINALES.find((e) => e.id === idExecution);
if (!x) {
  L.push(`ARRÊT : exécution ${idExecution} introuvable`);
  sortie(1, { node: process.version, arret: L.at(-1), execute: false });
}
const r = executer(x!, process.env.PATH ?? "", join(conserver, "conserve"));
const t = r.tentative;
const j1 = lireReseau();
const reseauOk = j1.etat === "établi" && j1.externes.length === 0 && j1.lignes >= (j0 as { lignes: number }).lignes;
L.push(`exécution : lancée ${t.lancee} ; code ${t.rc ?? "-"} ; conforme ${r.conforme} ; écarts ${r.ecarts.join(" ; ") || "aucun"}`);
for (const v of r.verdicts) L.push(`  ${v.clause} : ${v.etat} — ${v.detail.slice(0, 200)}`);
L.push(`constats : ${t.constats.map((c) => `${c.etat} ${c.id} — ${c.detail}`).join(" | ") || "aucun"}`);
L.push(`réseau : ${j1.etat !== "établi" ? `NON ÉTABLI — ${j1.motif}` : j1.mode === "mac-hors-ligne" ? `non observé par processus, état hors ligne contrôlé pendant la campagne : ${j1.lignes} attestation(s), dernière n° ${j1.derniere?.seq}` : `${j1.externes.length} hors boucle locale, ${j1.locales.length} boucle locale, ${j1.lignes} ligne(s)`}`);

// Chaque résolution hors de l'installation, séparément.
const ev: any[] = (t.brutes?.trace ?? "").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const hors = ev.filter((e) => e.t === "resolve" && typeof e.url === "string" && e.url.startsWith("file://") && !fileURLToPath(e.url).startsWith(t.pi!.racine + "/"));
const resolutions = hors.map((e) => ({ seq: e.seq, th: e.th, spec: e.spec, parent: e.parent, url: e.url, demande: e.demande ?? null, ...admettreRequeteJiti(e, ev, t.contexte!) }));
L.push(`résolutions hors de l'installation : ${resolutions.length}`);
for (const p of resolutions) L.push(`  n° ${p.seq} ${p.spec} → ${p.url} ; demande ${p.demande?.nature ?? "absente"} par ${p.demande?.appelant ?? "-"} : ${p.admis ? "ADMISE" : "REFUSÉE"} — ${p.motif}`);
L.push(`échecs de résolution : ${ev.filter((e) => e.t === "resolve-echec").length}`);

// Contre-épreuves sur la capture réelle : chaque altération doit maintenir le refus (constat trace-node-hors).
const contre: Array<{ id: string; conforme: boolean; detail: string }> = [];
if (t.brutes && t.contexte) {
  const reanalyser = (alterer: (e: any[]) => void, ctxAltere = t.contexte!): Constat[] => {
    const e = ev.map((y) => JSON.parse(JSON.stringify(y)));
    alterer(e);
    const b: Brutes = { ...t.brutes!, trace: e.map((y) => JSON.stringify(y)).join("\n") + "\n" };
    return analyserCaptures(b, ctxAltere).constats;
  };
  const attendre = (id: string, cs: Constat[], motif: RegExp) => {
    const ok = cs.some((c) => c.id === "trace-node-hors" && c.etat === "INVALIDE" && motif.test(c.detail));
    contre.push({ id, conforme: ok, detail: cs.filter((c) => c.id === "trace-node-hors").map((c) => c.detail).join(" | ").slice(0, 400) || "aucun constat trace-node-hors" });
  };
  const nominal = reanalyser(() => {});
  contre.push({ id: "réanalyse nominale : aucun constat trace-node-hors", conforme: !nominal.some((c) => c.id === "trace-node-hors"), detail: nominal.map((c) => c.id).join(", ") || "aucun constat" });
  const admise = resolutions.find((p) => p.admis);
  const cible = admise ? fileURLToPath(admise.url) : join(t.iso!.chemins.candidat, "subagent-only", "agents.ts");
  const ind = (e: any[]) => e.findIndex((y) => y.th === admise!.th && y.seq === admise!.seq);
  // Toutes les transpilations de la cible dans le fil de la requête (antérieures ou ultérieures, arrêt H6).
  const transpiles = (e: any[], c = cible, th = admise!.th) => e.map((y, k) => (y.t === "console" && typeof y.texte === "string" && y.texte.startsWith("[jiti] [transpile]") && y.texte.includes(` ${c} (`) && y.th === th ? k : -1)).filter((k) => k >= 0);
  if (admise) {
    attendre("attribution absente", reanalyser((e) => { delete e[ind(e)].demande; }), /demande non attribuée/);
    attendre("nature autre", reanalyser((e) => { e[ind(e)].demande.nature = "autre"; }), /nature autre/);
    attendre("appelant différent", reanalyser((e) => { e[ind(e)].demande.appelant = join(t.iso!.chemins.candidat, "subagent-only", "agents.ts"); }), /différent du jiti contrôlé/);
    attendre("cible hors frontière", reanalyser((e) => { e[ind(e)].url = `file://${join(t.iso!.chemins.candidat, "extensions", "subagent-footer", "index.ts")}`; }), /hors de la frontière subagent-only/);
    attendre("transpilation absente", reanalyser((e) => { for (const k of transpiles(e)) e[k].texte = "[jiti] [virtual] typebox"; }), /Aucune transpilation du fichier par le jiti contrôlé dans le même fil\./);
    attendre("transpilation non appariée", reanalyser((e) => { for (const k of transpiles(e)) e[k].texte = `[jiti] [transpile] [esm] ${join(t.iso!.chemins.candidat, "subagent-only", "pi-adapt.ts")} (1.0ms)`; }), /Aucune transpilation du fichier par le jiti contrôlé dans le même fil\./);
    // Requête admise sur transpilation seulement antérieure (arrêt H6), s'il en existe dans cette capture.
    const ant = resolutions.find((p) => p.admis && transpiles(ev, fileURLToPath(p.url), p.th).every((k) => ev[k].seq < p.seq));
    if (ant) {
      const c2 = fileURLToPath(ant.url);
      L.push(`requête visée (transpilation antérieure seulement) : fil ${ant.th} n° ${ant.seq} ${ant.spec} ; appariement : transpilation(s) n° ${transpiles(ev, c2, ant.th).map((k) => ev[k].seq).join(", ")} du même fichier, même fil ; ${ant.motif}`);
      attendre(`antérieure (fil ${ant.th} n° ${ant.seq}) : preuve de transpilation retirée dans ce fil`, reanalyser((e) => { for (const k of transpiles(e, c2, ant.th)) e[k].texte = "[jiti] [virtual] typebox"; }), /Aucune transpilation du fichier par le jiti contrôlé dans le même fil\./);
      attendre(`antérieure (fil ${ant.th} n° ${ant.seq}) : transpilation déplacée dans un autre fil`, reanalyser((e) => { for (const k of transpiles(e, c2, ant.th)) e[k].th = ant.th + 1; }), /Aucune transpilation du fichier par le jiti contrôlé dans le même fil\./);
      attendre(`antérieure (fil ${ant.th} n° ${ant.seq}) : load de la cible présent`, reanalyser((e) => { const k = e.findIndex((y) => y.t === "load" && y.th === 0); e[k].url = `file://${c2}`; }), /chargement par Node du même fichier/);
    } else L.push("aucune requête admise sur transpilation antérieure seulement dans cette capture");
    attendre("cible différente du manifeste", reanalyser(() => {}, { ...t.contexte!, manifesteCandidat: { ...t.contexte!.manifesteCandidat, [cible.split("/subagent-only/")[1]]: "0".repeat(64) } }), /différente du manifeste du candidat/);
    attendre("load du même fichier (refus de la requête)", reanalyser((e) => { const k = e.findIndex((y) => y.t === "load" && y.th === 0); e[k].url = `file://${cible}`; }), /exception de requête jiti refusée : chargement par Node du même fichier/);
  } else {
    L.push("aucune requête admise sous ce Node : contre-épreuves de l'exception sans objet sur cette capture (couvertes par requetes-jiti.test.ts)");
  }
  // La règle de chargement reste active, sous les deux Node : un load d'un fichier du candidat est invalidé.
  attendre("règle de chargement active", reanalyser((e) => { const k = e.findIndex((y) => y.t === "load" && y.th === 0); e[k].url = `file://${cible}`; }), /chargement par Node hors de l'installation contrôlée/);
}
L.push(`contre-épreuves sur la capture réelle : ${contre.filter((c) => c.conforme).length}/${contre.length} conformes`);
for (const c of contre) L.push(`  ${c.conforme ? "conforme" : "ÉCHEC"} — ${c.id} — ${c.detail}`);
const ok = r.conforme && reseauOk && contre.length > 0 && contre.every((c) => c.conforme);
L.push(`TÉMOIN T2 : ${ok ? "CONFORME" : "NON CONFORME"}`);
sortie(ok ? 0 : 1, { node: process.version, conforme: r.conforme, reseau: j1, constats: t.constats, resolutions, contreEpreuves: contre, resultat: ok ? "conforme" : "non conforme" });
