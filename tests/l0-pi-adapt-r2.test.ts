/**
 * l0-pi-adapt-r2 — R2 (Q-A3) : provenance des outils natifs de lecture, deux formes exactes.
 *
 *   PI-ADAPT-R2-formes        E-R2.1 : les deux formes observées sont admises pour read, grep, find et ls ;
 *                              tout le reste est refusé — autre nom, nom hors liste, autre source,
 *                              sourceInfo absent, liste absente, et au moins quatorze formes trompeuses.
 *   PI-ADAPT-R2-observations  E-R2.2 : les relevés getAllTools de D1 sous pi 1.7.0 (fixture déclarée avec
 *                              sa provenance) : read, grep, find et ls natifs ; un read redéfini par une
 *                              extension reste refusé ; bash et write restent hors liste.
 *
 * La forme 0.86.0 reste la référence du contrat brut C3 (tests/pi-contrats/scenarios.ts), inchangé.
 * Le cas « liste levante » relève de l'appelant (extensions/subagent/index.ts) : PI-ADAPT-N3, cas 6b.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { OUTILS_LECTURE_NATIFS, SOURCE_NATIVE, cheminNatif, cheminsNatifs, provenanceNativeLecture, type OutilConnu } from "../subagent-only/pi-adapt.ts";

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

const outil = (name: string, source: unknown, path: unknown): OutilConnu => ({ name, sourceInfo: { source: source as string, path: path as string } });
const verdict = (nom: string, tous: readonly OutilConnu[] | undefined): boolean => provenanceNativeLecture(nom, tous);

/** Formes trompeuses du chemin, demandées pour read avec la source native : toutes refusées. */
const TROMPEUSES: readonly string[] = [
  "builtin:read ", " builtin:read", "<builtin:read", "builtin:read>", "<<builtin:read>>", "builtin::read",
  "BUILTIN:read", "builtin:READ", "builtin:read/x", "builtin:read\n", "npm:builtin:read",
  "builtin:reаd", "builtin:", "", "<builtin:read> ", "builtin:read\u0000", "Builtin:read", "<BUILTIN:read>",
];

couverture("PI-ADAPT-R2-formes", "provenanceNativeLecture admet exactement les deux formes natives pour read, grep, find et ls, et refuse toute autre forme", () => {
  precondition(OUTILS_LECTURE_NATIFS.join() === "read,grep,find,ls", `liste des outils de lecture natifs : ${OUTILS_LECTURE_NATIFS.join()}`);
  precondition(SOURCE_NATIVE === "builtin" && cheminNatif("read") === "<builtin:read>", "forme de référence 0.86.0 inchangée");
  precondition(TROMPEUSES.length >= 14 && new Set(TROMPEUSES).size === TROMPEUSES.length, "au moins quatorze formes trompeuses distinctes");
  const ecarts: string[] = [];
  const attendre = (cas: string, obtenu: boolean, attendu: boolean) => { if (obtenu !== attendu) ecarts.push(`${cas} : attendu ${attendu}, obtenu ${obtenu}`); };
  for (const nom of ["read", "grep", "find", "ls"]) {
    const formes = cheminsNatifs(nom);
    attendre(`${nom} : deux formes déclarées, dans l'ordre`, formes.length === 2 && formes[0] === `<builtin:${nom}>` && formes[1] === `builtin:${nom}`, true);
    attendre(`${nom} <builtin:${nom}>`, verdict(nom, [outil(nom, "builtin", `<builtin:${nom}>`)]), true);
    attendre(`${nom} builtin:${nom}`, verdict(nom, [outil(nom, "builtin", `builtin:${nom}`)]), true);
  }
  // Forme exacte d'un autre nom.
  attendre("read demandé, builtin:grep", verdict("read", [outil("read", "builtin", "builtin:grep")]), false);
  attendre("read demandé, <builtin:grep>", verdict("read", [outil("read", "builtin", "<builtin:grep>")]), false);
  // Nom hors liste, forme exacte.
  attendre("bash, builtin:bash", verdict("bash", [outil("bash", "builtin", "builtin:bash")]), false);
  attendre("write, <builtin:write>", verdict("write", [outil("write", "builtin", "<builtin:write>")]), false);
  // Autre source, chemin exact.
  for (const source of ["cli", "extension", "Builtin", "builtin ", "", undefined, null, 1]) {
    for (const chemin of ["<builtin:read>", "builtin:read"]) attendre(`source ${JSON.stringify(source)}, ${chemin}`, verdict("read", [outil("read", source, chemin)]), false);
  }
  // sourceInfo absent, chemin non textuel, liste absente ou vide, outil absent de la liste.
  attendre("sourceInfo absent", verdict("read", [{ name: "read" }]), false);
  for (const chemin of [undefined, null, 0, ["builtin:read"]]) attendre(`chemin ${JSON.stringify(chemin)}`, verdict("read", [outil("read", "builtin", chemin)]), false);
  attendre("liste absente", verdict("read", undefined), false);
  attendre("liste vide", verdict("read", []), false);
  attendre("read absent, grep natif présent", verdict("read", [outil("grep", "builtin", "builtin:grep")]), false);
  // Formes trompeuses.
  for (const chemin of TROMPEUSES) attendre(`trompeuse ${JSON.stringify(chemin)}`, verdict("read", [outil("read", "builtin", chemin)]), false);
  propriete(ecarts.length === 0, `R2 : ${ecarts.length} écart(s)\n${ecarts.join("\n")}`);
});

const FIXTURE = "tests/fixtures/pi-adapt/getalltools-1.7.0-d1.json";

couverture("PI-ADAPT-R2-observations", "les outils de lecture relevés sous pi 1.7.0 dans D1 sont natifs, un read redéfini par une extension reste refusé", () => {
  const f = JSON.parse(readFileSync(join(import.meta.dirname, "..", FIXTURE), "utf8"));
  precondition(f.provenance?.campagne?.startsWith("D1") && Object.keys(f.releves ?? {}).join() === "socle,C4.1,C3.2", "fixture D1 déclarée : socle, C4.1, C3.2");
  const ecarts: string[] = [];
  const attendre = (cas: string, obtenu: boolean, attendu: boolean) => { if (obtenu !== attendu) ecarts.push(`${cas} : attendu ${attendu}, obtenu ${obtenu}`); };
  for (const releve of ["socle", "C4.1"]) {
    const tous: OutilConnu[] = f.releves[releve];
    precondition(tous.some((o) => o.name === "read" && o.sourceInfo?.path === "builtin:read"), `${releve} : read relevé sous la forme builtin:read`);
    for (const nom of ["read", "grep", "find", "ls"]) attendre(`${releve} ${nom}`, verdict(nom, tous), true);
    for (const o of tous.filter((x) => !OUTILS_LECTURE_NATIFS.includes(x.name))) attendre(`${releve} ${o.name} (hors liste)`, verdict(o.name, tous), false);
  }
  const redefini: OutilConnu[] = f.releves["C3.2"];
  precondition(redefini.find((o) => o.name === "read")?.sourceInfo?.source === "cli", "C3.2 : read redéfini par une extension (source cli)");
  attendre("C3.2 read redéfini", verdict("read", redefini), false);
  for (const nom of ["grep", "find", "ls"]) attendre(`C3.2 ${nom}`, verdict(nom, redefini), true);
  propriete(ecarts.length === 0, `E-R2.2 : ${ecarts.length} écart(s)\n${ecarts.join("\n")}`);
});
