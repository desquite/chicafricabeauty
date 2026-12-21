import { NextResponse } from "next/server";
import { traiterListeAttente } from "@/lib/liste-attente";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Liste d'attente, toutes les 5 minutes (pg_cron) : expire les propositions
 * sans réponse et propose chaque créneau libéré à la première de sa file.
 */
export async function GET(requete: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ erreur: "CRON_SECRET non configuré : route désactivée." }, { status: 503 });
  }
  if (requete.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ erreur: "Non autorisé" }, { status: 401 });
  }
  try {
    return NextResponse.json({ resultats: await traiterListeAttente() });
  } catch (e) {
    return NextResponse.json({ erreur: e instanceof Error ? e.message : "Erreur inattendue" }, { status: 500 });
  }
}
