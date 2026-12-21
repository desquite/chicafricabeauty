"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { confirmerCreneau, renoncerCreneau } from "./actions";

export default function Choix({ jeton, mode }: { jeton: string; mode: "proposee" | "en_attente" }) {
  const router = useRouter();
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  const confirmer = () =>
    demarrer(async () => {
      setErreur(null);
      const r = await confirmerCreneau(jeton);
      if (!r.ok) {
        setErreur(r.erreur);
        router.refresh();
        return;
      }
      // Acompte à régler : la page du rendez-vous propose le paiement.
      if (r.acompteRequis) router.push(`/a/${r.code}`);
      else router.refresh();
    });

  const renoncer = () =>
    demarrer(async () => {
      await renoncerCreneau(jeton);
      router.refresh();
    });

  return (
    <div className="flex w-full flex-col gap-3">
      {mode === "proposee" && (
        <button
          type="button"
          disabled={enCours}
          onClick={confirmer}
          className="h-14 w-full rounded-2xl bg-brand-600 text-base font-bold text-white disabled:opacity-60"
        >
          {enCours ? "Réservation…" : "Confirmer ce rendez-vous"}
        </button>
      )}
      <button
        type="button"
        disabled={enCours}
        onClick={renoncer}
        className="h-12 w-full rounded-2xl border border-brand-300 text-sm font-semibold text-brand-700 disabled:opacity-60"
      >
        {mode === "proposee" ? "Je ne suis plus disponible" : "Quitter la liste d'attente"}
      </button>
      {erreur && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{erreur}</p>}
    </div>
  );
}
