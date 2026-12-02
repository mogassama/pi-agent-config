/**
 * Substitut de `subagent-only/identite-pi.ts` pour les harnais : hors de pi, aucun chargeur réel. Par
 * défaut, l'installation est établie ; un test pose `globalThis.__PI_IDENTITE_STUB` pour simuler un
 * refus, et le retire ensuite. Chaque appel est compté
 * (`globalThis.__PI_IDENTITE_APPELS`), pour établir qu'aucune entrée protégée ne réemploie un succès antérieur. Jamais chargé en production (seul le résolveur du harnais y mène).
 */
export function etablirIdentitePi(_o: unknown) {
  const g = globalThis as { __PI_IDENTITE_APPELS?: number };
  g.__PI_IDENTITE_APPELS = (g.__PI_IDENTITE_APPELS ?? 0) + 1;
  const s = (globalThis as { __PI_IDENTITE_STUB?: unknown }).__PI_IDENTITE_STUB;
  return s ?? { ok: true, racine: "<harnais>", version: "0.86.0", paquets: 0, fichiers: 0, transformations: [] };
}
