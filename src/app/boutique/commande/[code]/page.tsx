import { notFound } from "next/navigation";
import { codeUssdOrange } from "@/lib/afribapay";
import { lireCommande, rapprocherCommande } from "@/lib/boutique";
import { rapprocherEssaisCommande } from "@/lib/paiement-commande";
import Suivi from "./suivi";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ma commande — Chic Africa Beauty", robots: { index: false } };

/**
 * Page de paiement puis de suivi d'une commande. Tant qu'elle n'est pas
 * payée, les essais AfribaPay en attente sont relus chez AfribaPay (les
 * anciennes commandes Jèko, chez Jèko) : seul ce statut fait foi.
 */
export default async function PageCommande({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let commande = await lireCommande(code);
  if (!commande) notFound();
  if (!commande.payee_le) {
    if (commande.jeko_id) await rapprocherCommande(commande);
    else await rapprocherEssaisCommande(commande.id);
    commande = (await lireCommande(code)) ?? commande;
  }
  const ussdOrange = commande.statut === "en_attente" ? await codeUssdOrange() : null;
  return <Suivi commande={commande} ussdOrange={ussdOrange} />;
}
