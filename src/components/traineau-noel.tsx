"use client";

import { useEffect, useState } from "react";

// Le traîneau du Père Noël traverse le haut de l'écran : une première fois
// quelques secondes après l'arrivée, puis une fois toutes les 3 minutes.
// Rien ne passe si la cliente a demandé à réduire les animations.

const PREMIER_PASSAGE_MS = 5_000;
const INTERVALLE_MS = 3 * 60_000;
const DUREE_MS = 7_000;

export function TraineauNoel() {
  // Numéro du passage en cours (0 = aucun) : il sert de clé pour relancer l'animation.
  const [passage, setPassage] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let n = 0;
    let fin: ReturnType<typeof setTimeout> | undefined;
    const lancer = () => {
      n += 1;
      setPassage(n);
      clearTimeout(fin);
      fin = setTimeout(() => setPassage(0), DUREE_MS);
    };
    const premier = setTimeout(lancer, PREMIER_PASSAGE_MS);
    const suivants = setInterval(lancer, INTERVALLE_MS);
    return () => {
      clearTimeout(premier);
      clearInterval(suivants);
      clearTimeout(fin);
    };
  }, []);

  if (!passage) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-30 h-24 overflow-hidden" aria-hidden="true">
      <div key={passage} className="noel-traineau absolute top-0 left-0">
        <DessinTraineau />
      </div>
    </div>
  );
}

function Renne({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      {/* bois */}
      <path d="M33 6 l-3 -6 M33 6 l3 -5 M31 3 l-3 -1 M36 3 l3 -1" stroke="#7a3b2e" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      {/* tête et cou */}
      <path d="M28 18 Q30 8 34 7 Q39 8 38 12 Q35 12 33 14 Q32 18 31 21 Z" fill="#a8603f" />
      <circle cx="38.5" cy="11" r="1.6" fill="#b3262e" />
      {/* corps */}
      <ellipse cx="18" cy="22" rx="13" ry="6" fill="#a8603f" />
      {/* pattes en course */}
      <path d="M9 26 l-5 7 M13 27 l-2 8 M24 27 l6 6 M28 25 l8 4" stroke="#7a3b2e" strokeWidth="2" strokeLinecap="round" />
      <path d="M6 20 q-3 -2 -4 0" stroke="#7a3b2e" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </g>
  );
}

function DessinTraineau() {
  return (
    <svg width="300" height="80" viewBox="0 0 300 80" fill="none">
      {/* traînée d'étoiles */}
      {[
        [8, 40, 3],
        [22, 34, 2],
        [36, 46, 2.5],
        [52, 38, 1.8],
      ].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#d9b45f" className="noel-etoile" style={{ animationDelay: `${i * 0.3}s` }} />
      ))}
      {/* harnais */}
      <path d="M122 46 Q160 40 185 34 M185 34 Q215 30 236 30" stroke="#c89b3c" strokeWidth="1.3" />
      {/* traîneau */}
      <g transform="translate(62 18)">
        {/* Père Noël */}
        <circle cx="30" cy="8" r="6" fill="#f3d2b8" />
        <path d="M24 6 Q30 -6 38 4 L41 2" stroke="#b3262e" strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="42" cy="2" r="2.4" fill="#fff" />
        <path d="M25 10 Q30 18 35 10 Z" fill="#fff" />
        <path d="M20 26 Q22 12 30 12 Q38 12 40 26 Z" fill="#b3262e" />
        {/* hotte de cadeaux */}
        <path d="M4 26 Q2 10 14 8 Q20 14 18 26 Z" fill="#7a3b2e" />
        <rect x="8" y="2" width="7" height="7" rx="1" fill="#c89b3c" />
        {/* caisse */}
        <path d="M0 24 H52 Q58 24 58 30 Q58 38 50 38 H8 Q2 38 0 30 Z" fill="#b3262e" />
        <path d="M2 30 H56" stroke="#c89b3c" strokeWidth="1.5" />
        {/* patins */}
        <path d="M4 44 H56 Q64 44 64 36" stroke="#c89b3c" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M14 38 V44 M44 38 V44" stroke="#c89b3c" strokeWidth="2" />
      </g>
      {/* rennes */}
      <g transform="translate(150 18)">
        <Renne x={0} />
        <Renne x={48} />
      </g>
    </svg>
  );
}
