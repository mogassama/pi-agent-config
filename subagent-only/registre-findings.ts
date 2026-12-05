/**
 * Phase 5, étape 2 — le registre de findings du banc.
 *
 * Un fichier JSONL en ajout seul, hors dépôt, sous le dossier de résultats d'une
 * campagne. Il suit un finding de sa levée à sa clôture. C'est un registre
 * consultable, pas une porte : aucune intégration, aucun crochet, aucune garde de
 * pi ne le lit (plan v2 de la phase 5, § 1). Seul le banc écrit.
 *
 * Ajout seul, vérifiable : chaque ligne porte `precedent`, le SHA-256 de tous les
 * octets qui la précèdent. Une ligne réécrite ou retirée au milieu casse la chaîne.
 * Une troncature de la fin ne se voit qu'avec un sceau extérieur : `verifier`
 * compare alors l'empreinte du fichier à celle que le banc a consignée.
 *
 * États et transitions (toutes les autres sont refusées, sans retour arrière) :
 *
 *   levé ──juge──▶ classé (reference | hors_reference | non_admissible)
 *   classé ──décision──▶ jugé-confirmé | jugé-rejeté
 *   jugé-confirmé ──banc──▶ clos   (correction liée ET vérification identifiées)
 *
 * `non_admissible` (LOW, ou confiance `possible`) et `jugé-rejeté` sont finals.
 * Un finding `hors_reference` n'est jugé que par Sol ; un finding `reference`
 * peut l'être par Opus ou par Sol. La fin d'une campagne ne clôt aucun finding.
 */
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";

export type Etat = "levé" | "classé" | "jugé-confirmé" | "jugé-rejeté" | "clos";
export type Classe = "reference" | "hors_reference" | "non_admissible";
export type Auteur = "juge" | "opus" | "sol" | "banc";

export interface Levee {
  type: "levée";
  id: string;
  passage: string;
  harnais: string;
  cas: string;
  /** Artefact ou transcription source ; sous pi, le nom de l'artefact du reviewer. */
  source: string;
  /** Sous pi, la lignée de l'artefact (étape 1) ; `non relevé` pour un artefact historique. */
  parentArtifact: string | null;
  severite: string;
  confiance: string;
  localisation: string;
  texte_sha256: string;
  at: string;
  auteur: Auteur;
  precedent: string;
}

export interface Transition {
  type: "transition";
  id: string;
  de: Etat;
  vers: Etat;
  at: string;
  auteur: Auteur;
  motif: string;
  classe?: Classe;
  correction?: string;
  verification?: string;
  precedent: string;
}

export type Evenement = Levee | Transition;

export interface Suivi {
  etat: Etat;
  classe?: Classe;
  levee: Levee;
  historique: Transition[];
}

export interface Lecture {
  evenements: Evenement[];
  findings: Map<string, Suivi>;
  erreurs: string[];
  empreinte: string;
}

const sha = (b: string | Buffer) => createHash("sha256").update(b).digest("hex");

/** Relit le registre, vérifie la chaîne et rejoue les transitions. Ne lève jamais : les défauts vont dans `erreurs`. */
export function lire(chemin: string, sceau?: string): Lecture {
  const findings = new Map<string, Suivi>();
  const evenements: Evenement[] = [];
  const erreurs: string[] = [];
  const brut = existsSync(chemin) ? readFileSync(chemin) : Buffer.alloc(0);
  const empreinte = sha(brut);
  if (sceau !== undefined && sceau !== empreinte) erreurs.push(`sceau : le registre ne correspond plus à l'empreinte consignée (${empreinte})`);
  const texte = brut.toString("utf8");
  if (texte.length > 0 && !texte.endsWith("\n")) erreurs.push("dernière ligne incomplète");
  let decalage = 0;
  texte.split("\n").forEach((ligne, i) => {
    if (ligne === "") return;
    const attendu = sha(Buffer.from(texte.slice(0, decalage), "utf8"));
    decalage += ligne.length + 1;
    let e: Evenement;
    try { e = JSON.parse(ligne) as Evenement; } catch { erreurs.push(`ligne ${i + 1} illisible`); return; }
    if (e.precedent !== attendu) { erreurs.push(`ligne ${i + 1} : chaîne rompue (réécriture ou retrait)`); return; }
    const refus = appliquer(findings, e);
    if (refus) erreurs.push(`ligne ${i + 1} : ${refus}`);
    else evenements.push(e);
  });
  return { evenements, findings, erreurs, empreinte };
}

/** La règle des transitions. `null` si l'événement est recevable, le motif du refus sinon. */
function appliquer(findings: Map<string, Suivi>, e: Evenement): string | null {
  if (e.type === "levée") {
    if (findings.has(e.id)) return `${e.id} déjà levé`;
    if (e.auteur !== "banc") return `levée par ${e.auteur} : seul le banc lève`;
    findings.set(e.id, { etat: "levé", levee: e, historique: [] });
    return null;
  }
  if (e.type !== "transition") return "type d'événement inconnu";
  const f = findings.get(e.id);
  if (!f) return `${e.id} inconnu`;
  if (e.de !== f.etat) return `${e.id} : état ${f.etat}, transition déclarée depuis ${e.de}`;
  if (!e.motif || !e.motif.trim()) return `${e.id} : motif absent`;
  const refus = refusTransition(f, e);
  if (refus) return `${e.id} : ${refus}`;
  f.etat = e.vers;
  if (e.vers === "classé") f.classe = e.classe;
  f.historique.push(e);
  return null;
}

function refusTransition(f: Suivi, e: Transition): string | null {
  switch (`${f.etat}→${e.vers}`) {
    case "levé→classé":
      if (e.auteur !== "juge") return "seul le juge classe";
      if (!e.classe || !["reference", "hors_reference", "non_admissible"].includes(e.classe)) return "classe absente ou inconnue";
      return null;
    case "classé→jugé-confirmé":
    case "classé→jugé-rejeté":
      if (f.classe === "non_admissible") return "un finding non admissible n'est pas jugé";
      if (f.classe === "hors_reference" && e.auteur !== "sol") return "un finding hors référence n'est jugé que par Sol";
      if (e.auteur !== "sol" && e.auteur !== "opus") return `jugement par ${e.auteur} refusé`;
      return null;
    case "jugé-confirmé→clos":
      if (e.auteur !== "banc") return "seul le banc clôt";
      if (!e.correction?.trim()) return "clôture sans correction liée";
      if (!e.verification?.trim()) return "clôture sans vérification de la correction";
      return null;
    default:
      return `transition ${f.etat} → ${e.vers} refusée`;
  }
}

/**
 * Ajoute un événement s'il est recevable sur le registre tel qu'il est. Rend
 * l'empreinte du registre après écriture (le sceau que le banc consigne), ou le refus.
 */
export function ajouter(
  chemin: string,
  e: Omit<Levee, "precedent"> | Omit<Transition, "precedent">,
  sceau?: string,
): { ok: true; empreinte: string } | { ok: false; refus: string } {
  const l = lire(chemin, sceau);
  if (l.erreurs.length > 0) return { ok: false, refus: `registre non intègre : ${l.erreurs.join(" ; ")}` };
  const complet = { ...e, precedent: l.empreinte } as Evenement;
  const copie = new Map([...l.findings].map(([k, v]) => [k, { ...v, historique: [...v.historique] }]));
  const refus = appliquer(copie, complet);
  if (refus) return { ok: false, refus };
  appendFileSync(chemin, JSON.stringify(complet) + "\n", "utf8");
  return { ok: true, empreinte: sha(readFileSync(chemin)) };
}

/** Empreinte d'un texte de finding, pour ne jamais recopier le texte lui-même. */
export function empreinteTexte(texte: string): string {
  return sha(Buffer.from(texte, "utf8"));
}
