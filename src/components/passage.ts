"use client";

import { useEffect, useState } from "react";

const PREMIER_PASSAGE_MS = 5_000;
const INTERVALLE_MS = 3 * 60_000;

/**
 * Rythme des animations de fête : une première fois quelques secondes après
 * l'arrivée, puis une fois toutes les 3 minutes. Rend le numéro du passage en
 * cours (0 = aucun), qui sert de clé pour relancer l'animation. Rien ne passe
 * si la cliente a demandé à réduire les animations.
 */
export function usePassage(dureeMs: number): number {
  const [passage, setPassage] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let n = 0;
    let fin: ReturnType<typeof setTimeout> | undefined;
    const lancer = () => {
      n += 1;
      setPassage(n);
      clearTimeout(fin);
      fin = setTimeout(() => setPassage(0), dureeMs);
    };
    const premier = setTimeout(lancer, PREMIER_PASSAGE_MS);
    const suivants = setInterval(lancer, INTERVALLE_MS);
    return () => {
      clearTimeout(premier);
      clearInterval(suivants);
      clearTimeout(fin);
    };
  }, [dureeMs]);

  return passage;
}
