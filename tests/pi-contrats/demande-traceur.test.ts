/**
 * Adaptation T2, option (a) : le traceur attribue chaque demande vue par son crochet `resolve`. Programme synthétique
 * lancé par le Node qui exécute ce test, avec `--import trace-resolution.mjs` ; aucun pi.
 *
 *   node --experimental-strip-types --test tests/pi-contrats/demande-traceur.test.ts
 *
 * Attendus : un `require()` et un `import` sont de nature « autre » ; un `require.resolve` fait depuis un fichier
 * donné est, si Node le fait passer par les crochets (Node ≥ 26 ici), de nature « require.resolve » avec ce fichier
 * pour appelant ; sous Node 22.22.0, `require.resolve` ne passe pas par les crochets et n'est donc pas tracé.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ICI_CONTRATS } from "./harnais.ts";

test("T2 (a) : nature et appelant des demandes tracées", () => {
  const d = realpathSync(mkdtempSync(join(tmpdir(), "demande-")));
  writeFileSync(join(d, "faux-jiti.cjs"), 'const { createRequire } = require("node:module");\nmodule.exports = (depuis, spec) => { try { return createRequire(depuis).resolve(spec); } catch (e) { return e.code; } };\n');
  writeFileSync(join(d, "z.mjs"), "export const z = 1;\n");
  writeFileSync(join(d, "cible.ts"), "x\n");
  writeFileSync(join(d, "main.mjs"), 'import { createRequire } from "node:module";\nconst fj = createRequire(import.meta.url)("./faux-jiti.cjs");\nfj(import.meta.url, "./cible.js");\nfj(import.meta.url, "./cible.ts");\nawait import("./z.mjs");\n');
  const trace = join(d, "trace.jsonl");
  const r = spawnSync(process.execPath, ["--import", join(ICI_CONTRATS, "trace-resolution.mjs"), join(d, "main.mjs")], { cwd: d, env: { PATH: process.env.PATH ?? "", PI_CONTRATS_TRACE: trace }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const ev = readFileSync(trace, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e) => e.t === "resolve" || e.t === "resolve-echec");
  const de = (spec: string) => ev.filter((e) => e.spec === spec);
  assert.deepEqual(de("./faux-jiti.cjs").map((e) => e.demande.nature), ["autre"], "require() : autre");
  assert.deepEqual(de("./z.mjs").map((e) => e.demande.nature), ["autre"], "import : autre");
  const majeur = Number(process.versions.node.split(".")[0]);
  const requetes = [...de("./cible.js"), ...de("./cible.ts")];
  if (majeur >= 26) {
    assert.deepEqual(requetes.map((e) => [e.t, e.demande.nature, e.demande.appelant]), [
      ["resolve-echec", "require.resolve", join(d, "faux-jiti.cjs")],
      ["resolve", "require.resolve", join(d, "faux-jiti.cjs")],
    ]);
  } else {
    assert.deepEqual(requetes, [], `Node ${process.versions.node} : require.resolve hors des crochets`);
  }
});
