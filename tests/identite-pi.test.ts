/**
 * O1-4 (C-e) — l'établissement de l'identité de l'installation de pi, sur de fausses installations.
 *
 * Le module réel (`subagent-only/identite-pi.ts`), sans substitut : une installation conforme est établie ;
 * toute altération — dépendance changée avec le point d'entrée intact, fichier ou paquet en plus, paquet
 * absent, version, lien — est refusée ; un chemin qui ne désigne pas le chargeur réel est refusé ;
 * l'identité absente, altérée ou d'une autre version est refusée.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { etablirIdentitePi, racineDuChargeur, verifierIdentitePi, type IdentitePi } from "../subagent-only/identite-pi.ts";

const PAQUET = "@earendil-works/pi-coding-agent";
const sha = (b: Buffer | string) => createHash("sha256").update(b).digest("hex");
const plateforme = `${process.platform}-${process.arch}`;
const autre = process.platform === "linux" ? "darwin" : "linux";

function ecrire(f: string, c: string): void {
  mkdirSync(join(f, ".."), { recursive: true });
  writeFileSync(f, c);
}

/** Fausse installation globale : racine, une dépendance, esbuild et deux binaires de plateforme. */
function installation(): string {
  const r = join(realpathSync(mkdtempSync(join(tmpdir(), "idpi-"))), "lib", "node_modules", "@earendil-works", "pi-coding-agent");
  ecrire(join(r, "package.json"), JSON.stringify({ name: PAQUET, version: "0.86.0", bin: { pi: "dist/cli.js" } }));
  ecrire(join(r, "dist", "cli.js"), "// entrée\n");
  ecrire(join(r, "dist", "chunks", "a.js"), "// chunk\n");
  ecrire(join(r, "node_modules", "dep", "package.json"), JSON.stringify({ name: "dep", version: "1.0.0" }));
  ecrire(join(r, "node_modules", "dep", "index.js"), "module.exports = 1;\n");
  ecrire(join(r, "node_modules", "esbuild", "package.json"), JSON.stringify({ name: "esbuild", version: "0.1.0" }));
  ecrire(join(r, "node_modules", "esbuild", "bin", "esbuild"), "#!/usr/bin/env node\n// shim\n");
  ecrire(join(r, "node_modules", "@esbuild", plateforme, "package.json"), JSON.stringify({ name: `@esbuild/${plateforme}`, version: "0.1.0" }));
  ecrire(join(r, "node_modules", "@esbuild", plateforme, "bin", "esbuild"), "BINAIRE-NATIF\n");
  return r;
}

function fichiersDe(d: string, exclure: string[] = []): Record<string, string> {
  const out: Record<string, string> = {};
  const marcher = (x: string) => {
    for (const e of readdirSync(x).sort()) {
      const p = join(x, e);
      const rel = relative(d, p).split(sep).join("/");
      if (rel === "node_modules" || exclure.includes(rel)) continue;
      if (statSync(p).isDirectory()) marcher(p);
      else out[rel] = sha(readFileSync(p));
    }
  };
  marcher(d);
  return out;
}

/** Identité dérivée de l'installation saine (avec un paquet optionnel d'une autre plateforme, absent). */
function identiteDe(r: string): IdentitePi {
  const p = (cle: string, nom: string, version: string, opt?: { os?: string[]; cpu?: string[] }) => ({ nom, version, archive: { sha256: "0".repeat(64) }, fichiers: fichiersDe(cle === "" ? r : join(r, cle)), ...(opt ? { optionnel_plateforme: opt } : {}) });
  return {
    schema: 1,
    paquet: PAQUET,
    version: "0.86.0",
    entree: "dist/cli.js",
    engines: ">=20.0.0",
    paquets: {
      "": p("", PAQUET, "0.86.0"),
      "node_modules/dep": p("node_modules/dep", "dep", "1.0.0"),
      "node_modules/esbuild": p("node_modules/esbuild", "esbuild", "0.1.0"),
      [`node_modules/@esbuild/${plateforme}`]: p(`node_modules/@esbuild/${plateforme}`, `@esbuild/${plateforme}`, "0.1.0", { os: [process.platform], cpu: [process.arch] }),
      [`node_modules/@esbuild/${autre}-x64`]: { nom: `@esbuild/${autre}-x64`, version: "0.1.0", archive: { sha256: "0".repeat(64) }, fichiers: { "package.json": "x" }, optionnel_plateforme: { os: [autre], cpu: ["x64"] } },
    },
  };
}

const pileDans = (r: string) => `Error\n    at charger (file://${r}/dist/chunks/a.js:10:3)\n    at autre (/ailleurs/b.js:1:1)`;

function cas(alterer: (r: string, id: IdentitePi) => void) {
  const r = installation();
  const id = identiteDe(r);
  alterer(r, id);
  return verifierIdentitePi(r, id);
}

test("C-e : une installation conforme est établie", () => {
  const e = cas(() => {});
  assert.equal(e.ok, true, JSON.stringify(e));
});

test("C-e : une dépendance altérée, point d'entrée intact, est refusée", () => {
  const e = cas((r) => writeFileSync(join(r, "node_modules", "dep", "index.js"), "module.exports = 2;\n"));
  assert.equal(e.ok, false);
  assert.match((e as { raison: string }).raison, /fichier différent de l'identité : node_modules\/dep\/index\.js/);
});

test("C-e : un fichier en plus, un paquet en plus, un paquet absent, une version sont refusés", () => {
  const plus = cas((r) => writeFileSync(join(r, "dist", "nouveau.js"), "x"));
  assert.match((plus as { raison: string }).raison, /fichier hors identité : dist\/nouveau\.js/);
  const paquet = cas((r) => ecrire(join(r, "node_modules", "intrus", "package.json"), "{}"));
  assert.match((paquet as { raison: string }).raison, /paquet installé hors identité : node_modules\/intrus/);
  const absent = cas((r) => rmSync(join(r, "node_modules", "dep"), { recursive: true }));
  assert.match((absent as { raison: string }).raison, /paquet requis absent : node_modules\/dep/);
  const version = cas((r) => writeFileSync(join(r, "node_modules", "dep", "package.json"), JSON.stringify({ name: "dep", version: "1.0.1" })));
  assert.equal(version.ok, false);
});

test("C-e : un fichier requis remplacé par un lien est refusé", () => {
  const e = cas((r) => {
    const f = join(r, "dist", "chunks", "a.js");
    const cible = join(r, "..", "a-copie.js");
    writeFileSync(cible, readFileSync(f));
    rmSync(f);
    symlinkSync(cible, f);
  });
  assert.match((e as { raison: string }).raison, /lié ou hors de son paquet/);
});

test("C-e : transformation esbuild — admise vers le binaire vérifié de la plateforme, refusée sinon", () => {
  const ok = cas((r) => {
    const f = join(r, "node_modules", "esbuild", "bin", "esbuild");
    writeFileSync(f, "BINAIRE-NATIF\n");
    chmodSync(f, 0o755);
  });
  assert.equal(ok.ok, true, JSON.stringify(ok));
  assert.deepEqual((ok as { transformations: string[] }).transformations.length, 1);
  const ko = cas((r) => writeFileSync(join(r, "node_modules", "esbuild", "bin", "esbuild"), "AUTRE\n"));
  assert.equal(ko.ok, false);
});

test("C-e : un paquet optionnel absent n'est admis que s'il est exclu de cette plateforme", () => {
  const ko = cas((r) => rmSync(join(r, "node_modules", "@esbuild", plateforme), { recursive: true }));
  assert.match((ko as { raison: string }).raison, /paquet optionnel .* absent sur une plateforme non exclue/);
});

test("C-e : le chargeur réel — un chemin qui ne le désigne pas est refusé", () => {
  const a = installation();
  const b = installation();
  const cli = join(a, "dist", "cli.js");
  assert.deepEqual(racineDuChargeur(cli, pileDans(a), PAQUET), { racine: a });
  // Script principal dans A, mais aucune frame du chargement dans A (le chargeur est ailleurs).
  assert.match((racineDuChargeur(cli, pileDans(b), PAQUET) as { raison: string }).raison, /chargeur réel non établi/);
  // Script principal hors de tout paquet pi.
  const hors = join(realpathSync(mkdtempSync(join(tmpdir(), "idpi-hors-"))), "main.js");
  writeFileSync(hors, "");
  assert.match((racineDuChargeur(hors, pileDans(a), PAQUET) as { raison: string }).raison, /n'appartient à aucun paquet/);
  assert.match((racineDuChargeur(undefined, pileDans(a), PAQUET) as { raison: string }).raison, /inconnu/);
});

test("C-e : l'identité épinglée — absente, altérée ou d'une autre version, l'établissement est refusé", () => {
  const r = installation();
  const id = identiteDe(r);
  const d = realpathSync(mkdtempSync(join(tmpdir(), "idpi-id-")));
  const f = join(d, "identite.json");
  writeFileSync(f, JSON.stringify(id));
  const h = sha(readFileSync(f));
  const base = { argv1: join(r, "dist", "cli.js"), pile: pileDans(r), paquet: PAQUET };
  assert.equal(etablirIdentitePi({ ...base, identite: { chemin: f, sha256: h, version: "0.86.0" } }).ok, true);
  assert.match((etablirIdentitePi({ ...base, identite: { chemin: join(d, "absente.json"), sha256: h, version: "0.86.0" } }) as { raison: string }).raison, /absente/);
  assert.match((etablirIdentitePi({ ...base, identite: { chemin: f, sha256: "1".repeat(64), version: "0.86.0" } }) as { raison: string }).raison, /altérée/);
  assert.match((etablirIdentitePi({ ...base, identite: { chemin: f, sha256: h, version: "1.7.0" } }) as { raison: string }).raison, /version qualifiée/);
  // Pile sans frame dans l'installation : refus, même identité intacte.
  assert.equal(etablirIdentitePi({ ...base, pile: pileDans("/ailleurs"), identite: { chemin: f, sha256: h, version: "0.86.0" } }).ok, false);
});

test("C-e : un node_modules imbriqué hors du collecteur — paquet ou fichier isolé — est refusé", () => {
  const sain = cas(() => {});
  assert.equal(sain.ok, true, JSON.stringify(sain));
  const ajouts: Array<[string, (r: string) => void, RegExp]> = [
    ["paquet sous dist/node_modules", (r) => ecrire(join(r, "dist", "node_modules", "intrus", "package.json"), "{}"), /fichier hors identité : dist\/node_modules\/intrus\/package\.json/],
    ["fichier isolé sous dist/node_modules", (r) => ecrire(join(r, "dist", "node_modules", "x.js"), "x"), /fichier hors identité : dist\/node_modules\/x\.js/],
    ["paquet sous lib/node_modules d'une dépendance", (r) => ecrire(join(r, "node_modules", "dep", "lib", "node_modules", "intrus", "index.js"), "x"), /fichier hors identité : node_modules\/dep\/lib\/node_modules\/intrus\/index\.js/],
    ["fichier isolé sous lib/node_modules d'une dépendance", (r) => ecrire(join(r, "node_modules", "dep", "lib", "node_modules", "y.js"), "y"), /fichier hors identité : node_modules\/dep\/lib\/node_modules\/y\.js/],
  ];
  for (const [nom, alterer, motif] of ajouts) {
    const e = cas(alterer);
    assert.equal(e.ok, false, nom);
    assert.match((e as { raison: string }).raison, motif, nom);
  }
});

test("C-e : aucun succès réemployé — dans le même processus, une altération après un premier établissement est refusée", () => {
  const prepare = () => {
    const r = installation();
    const id = identiteDe(r);
    const d = realpathSync(mkdtempSync(join(tmpdir(), "idpi-id-")));
    const f = join(d, "identite.json");
    writeFileSync(f, JSON.stringify(id));
    return { r, o: { argv1: join(r, "dist", "cli.js"), pile: pileDans(r), paquet: PAQUET, identite: { chemin: f, sha256: sha(readFileSync(f)), version: "0.86.0" } } };
  };
  const alterations: Array<[string, (r: string) => void, RegExp]> = [
    ["dépendance altérée, entrée intacte", (r) => writeFileSync(join(r, "node_modules", "dep", "index.js"), "module.exports = 2;\n"), /fichier différent de l'identité : node_modules\/dep\/index\.js/],
    ["fichier ajouté", (r) => writeFileSync(join(r, "dist", "nouveau.js"), "x"), /fichier hors identité : dist\/nouveau\.js/],
    ["paquet ajouté", (r) => ecrire(join(r, "node_modules", "intrus", "package.json"), "{}"), /paquet installé hors identité : node_modules\/intrus/],
  ];
  for (const [nom, alterer, motif] of alterations) {
    const { r, o } = prepare();
    const premier = etablirIdentitePi(o);
    assert.equal(premier.ok, true, `${nom} : premier établissement ${JSON.stringify(premier)}`);
    alterer(r);
    const second = etablirIdentitePi(o);
    assert.equal(second.ok, false, `${nom} : le second établissement doit refuser`);
    assert.match((second as { raison: string }).raison, motif, nom);
  }
});
