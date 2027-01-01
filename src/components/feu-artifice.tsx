"use client";

import type { CSSProperties } from "react";
import { usePassage } from "./passage";

// Petit feu d'artifice doré en haut de l'écran, pour la nouvelle année.

const DUREE_MS = 6_000;

/** Position (en % de la largeur, en px), rayon, couleur et départ de chaque gerbe. */
const GERBES = [
  { x: 24, y: 95, rayon: 62, couleurs: ["#c89b3c", "#e3bf66"], depart: 0 },
  { x: 74, y: 70, rayon: 70, couleurs: ["#b3262e", "#d9b45f"], depart: 0.9 },
  { x: 48, y: 120, rayon: 78, couleurs: ["#a8603f", "#c89b3c"], depart: 1.8 },
  { x: 84, y: 135, rayon: 52, couleurs: ["#c89b3c", "#e3bf66"], depart: 2.7 },
  { x: 16, y: 65, rayon: 56, couleurs: ["#b3262e", "#c89b3c"], depart: 3.2 },
];

const ECLATS = 14;
const MONTEE_S = 0.6;

export function FeuArtifice() {
  const passage = usePassage(DUREE_MS);
  if (!passage) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-30 h-64 overflow-hidden" aria-hidden="true">
      {GERBES.map((g, i) => (
        <div key={`${passage}-${i}`} className="absolute" style={{ left: `${g.x}%`, top: g.y }}>
          <span
            className="feu-fusee absolute -left-px h-4 w-0.5 rounded-full"
            style={{ background: g.couleurs[0], animationDelay: `${g.depart}s` }}
          />
          {[1, 0.55].flatMap((part, couronne) =>
            Array.from({ length: ECLATS }, (_, k) => {
              const angle = ((k + couronne / 2) / ECLATS) * 2 * Math.PI;
              const style = {
                "--dx": `${Math.cos(angle) * g.rayon * part}px`,
                "--dy": `${Math.sin(angle) * g.rayon * part}px`,
                background: g.couleurs[couronne],
                animationDelay: `${g.depart + MONTEE_S}s`,
              } as CSSProperties;
              return <span key={`${couronne}-${k}`} className="feu-eclat absolute -top-[3px] -left-[3px] h-1.5 w-1.5 rounded-full" style={style} />;
            }),
          )}
        </div>
      ))}
    </div>
  );
}
