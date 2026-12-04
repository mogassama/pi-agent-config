/**
 * bloc — the block `pi-project-brief` injects, pure and without any pi import (phase 4).
 *
 * Shared with the contract scenarios of `tests/pi-contrats/`, which must build the exact
 * expected block, and which cannot load a module importing the extension API.
 */

import { couperOctets } from "../pi-session-journal/memoire.ts";

export const BLOC_OCTETS_MAX = 3_000;
export const BLOC_LIGNES_MAX = 40;
const ENTETE = "## Project brief\n\n";
/** Separator placed before the block in the system prompt; counted in the byte bound. */
export const SEPARATEUR = "\n\n";
export const INDICE = "> Orientation à vérifier contre le dépôt : ce n'est pas l'état du code.";
export const PERIME = "> Généré sur un autre commit que HEAD : vérifier avant de s'y fier.";
export const MARQUE_TRONCATURE = "… (brief tronqué par pi-project-brief)";
export const FORGE = /(^|[^\w-])\.forge(\/|\b)/;

/**
 * Bounded composition shared by the injected block and the `/brief` message: `entete`, body, then the
 * fixed signals. The whole addition — `avant` (counted, not emitted), header, signals and truncation
 * marker included — holds in 3 000 UTF-8 bytes and 40 lines. Cut at line granularity first; a last
 * line that still does not fit is cut at a character boundary, never inside one. Lines that mention
 * `.forge/` are dropped before anything else.
 */
function composer(brief: string, perime: boolean, entete: string, avant: string): { texte: string; tronque: boolean; forge: number } {
  const corps = brief.replace(/\n+$/, "").split("\n");
  const gardees = corps.filter((l) => !FORGE.test(l));
  const forge = corps.length - gardees.length;
  const queue = [...(perime ? [PERIME] : []), INDICE];
  const assembler = (lignes: string[]) => `${entete}${lignes.join("\n")}\n\n${queue.join("\n")}`;
  const tient = (b: string) =>
    Buffer.byteLength(avant + b, "utf-8") <= BLOC_OCTETS_MAX && (avant + b).split("\n").length - avant.split("\n").length + 1 <= BLOC_LIGNES_MAX;
  const entier = assembler(gardees);
  if (tient(entier)) return { texte: entier, tronque: false, forge };
  // Largest prefix of lines that fits with the marker.
  let k = Math.min(gardees.length, BLOC_LIGNES_MAX);
  while (k > 0 && !tient(assembler([...gardees.slice(0, k), MARQUE_TRONCATURE]))) k--;
  let lignes = [...gardees.slice(0, k), MARQUE_TRONCATURE];
  // One more line, cut at a character boundary, if lines allow and bytes remain.
  if (k < gardees.length && tient(assembler([...gardees.slice(0, k), "", MARQUE_TRONCATURE]))) {
    const reste = BLOC_OCTETS_MAX - Buffer.byteLength(avant + assembler([...gardees.slice(0, k), "", MARQUE_TRONCATURE]), "utf-8");
    const coupe = couperOctets(gardees[k], reste);
    if (coupe.length > 0) lignes = [...gardees.slice(0, k), coupe, MARQUE_TRONCATURE];
  }
  return { texte: assembler(lignes), tronque: true, forge };
}

/** The block, as injected after the system prompt: the separator counts in the byte bound. */
export function composerBloc(brief: string, perime: boolean): { bloc: string; tronque: boolean; forge: number } {
  const r = composer(brief, perime, ENTETE, SEPARATEUR);
  return { bloc: r.texte, tronque: r.tronque, forge: r.forge };
}

/**
 * The `/brief` message, as sent to the model: preamble, header, body and signals, bounded as a
 * whole like the injected block, `.forge/` lines dropped — whichever copy it comes from (cache or,
 * under `commitBrief`, the versioned one).
 */
export function composerMessageBrief(brief: string, perime: boolean, preambule: string): { message: string; tronque: boolean; forge: number } {
  const r = composer(brief, perime, `${preambule}\n\n${ENTETE}`, "");
  return { message: r.texte, tronque: r.tronque, forge: r.forge };
}
