// Quel décor les pages publiques (RDV, boutique) portent-elles aujourd'hui ?
// Noël en décembre, la nouvelle année en janvier, rien le reste du temps.

export type Fete = { nom: "noel" } | { nom: "nouvel-an"; annee: number };

/** Heure d'Abidjan = UTC. */
export function feteDuMoment(maintenant: Date = new Date()): Fete | null {
  const mois = maintenant.getUTCMonth();
  if (mois === 11) return { nom: "noel" };
  if (mois === 0) return { nom: "nouvel-an", annee: maintenant.getUTCFullYear() };
  return null;
}
