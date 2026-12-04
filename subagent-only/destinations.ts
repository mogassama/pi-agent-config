/**
 * destinations — la destination réelle d'une écriture, vérifiée avant toute écriture (phase 4,
 * correction de l'ajournement du 4-12, point 2).
 *
 * Deux règles, une par sorte de destination :
 *
 *   dans l'arbre    publication de `.agents/memory/`, sorties de `bin/generer-harnais`. Chaque
 *                   composant existant entre la racine et la destination est un répertoire réel
 *                   (jamais un lien) ; le chemin réel du parent est exactement celui attendu sous la
 *                   racine réelle ; la destination est absente, ou un fichier ordinaire à lien unique
 *                   (un fichier à liens multiples écrirait aussi ailleurs) — ou, pour un lien attendu,
 *                   un lien symbolique.
 *   hors de l'arbre le candidat du brief. Le chemin réel (liens résolus sur la partie existante) n'est
 *                   ni la racine réelle ni dessous ; la destination est absente ou un fichier ordinaire
 *                   à lien unique.
 *
 * Aucune de ces fonctions n'écrit. Le refus se décide avant la première écriture du lot.
 */

import { lstatSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

export type Verdict = { ok: true } | { ok: false; raison: string };

function lst(p: string) {
  try {
    return lstatSync(p);
  } catch {
    return null;
  }
}

function reel(p: string): string {
  return realpathSync(p);
}

/** Le chemin réel d'un chemin dont une partie peut ne pas exister : partie existante résolue, reste ajouté. */
export function cheminReel(p: string): string {
  const abs = resolve(p);
  const reste: string[] = [];
  let cur = abs;
  for (;;) {
    if (lst(cur)) return join(reel(cur), ...reste.reverse());
    const parent = dirname(cur);
    if (parent === cur) return abs;
    reste.push(basename(cur));
    cur = parent;
  }
}

const dedans = (p: string, racine: string) => p === racine || p.startsWith(`${racine}${sep}`);

/**
 * Destination `rel` sous `racine` : parents réels, aucune sortie de la racine, fichier final sûr.
 * `lien` : la destination attendue est un lien symbolique (sortie `.claude/skills/<nom>`).
 */
export function destinationDansArbre(racine: string, rel: string, opts: { lien?: boolean } = {}): Verdict {
  if (isAbsolute(rel) || rel.split(/[\\/]/).some((s) => s === ".." || s === "" || s === ".")) {
    return { ok: false, raison: `${rel} : chemin non canonique` };
  }
  let racineReelle: string;
  try {
    racineReelle = reel(racine);
  } catch {
    return { ok: false, raison: "racine illisible" };
  }
  const segments = rel.split("/");
  let cur = racineReelle;
  for (const s of segments.slice(0, -1)) {
    cur = join(cur, s);
    const st = lst(cur);
    if (!st) continue; // sera créé : ses parents réels sont vérifiés
    if (st.isSymbolicLink()) return { ok: false, raison: `${relative(racineReelle, cur)} : lien symbolique sur le chemin de ${rel}` };
    if (!st.isDirectory()) return { ok: false, raison: `${relative(racineReelle, cur)} : pas un répertoire` };
  }
  const parentExistant = (() => {
    let p = dirname(join(racineReelle, rel));
    while (!lst(p)) p = dirname(p);
    return p;
  })();
  if (!dedans(reel(parentExistant), racineReelle)) return { ok: false, raison: `${rel} : destination réelle hors de la racine` };
  const fin = lst(join(racineReelle, rel));
  if (!fin) return { ok: true };
  if (opts.lien) {
    if (fin.isSymbolicLink()) return { ok: true };
    if (fin.isFile() && fin.nlink === 1) return { ok: true };
    return { ok: false, raison: `${rel} : ni lien ni fichier ordinaire` };
  }
  if (fin.isSymbolicLink()) return { ok: false, raison: `${rel} : lien symbolique` };
  if (!fin.isFile()) return { ok: false, raison: `${rel} : pas un fichier ordinaire` };
  if (fin.nlink !== 1) return { ok: false, raison: `${rel} : fichier à ${fin.nlink} liens` };
  return { ok: true };
}

/** Destination `fichier` qui doit rester hors de `racine` (chemins réels comparés). */
export function destinationHorsArbre(fichier: string, racine: string): Verdict {
  let racineReelle: string;
  try {
    racineReelle = reel(racine);
  } catch {
    return { ok: false, raison: "racine illisible" };
  }
  const r = cheminReel(fichier);
  if (dedans(r, racineReelle)) return { ok: false, raison: "destination réelle dans l'arbre de travail" };
  const fin = lst(fichier);
  if (!fin) return { ok: true };
  if (fin.isSymbolicLink()) return { ok: false, raison: "la destination est un lien symbolique" };
  if (!fin.isFile()) return { ok: false, raison: "la destination n'est pas un fichier ordinaire" };
  if (fin.nlink !== 1) return { ok: false, raison: `la destination a ${fin.nlink} liens` };
  return { ok: true };
}
