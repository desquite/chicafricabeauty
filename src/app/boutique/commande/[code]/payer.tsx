"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { SuiviPaiement, usePaiement } from "@/app/rdv/paiement";
import { payerCommande, suivrePaiementCommande } from "../../actions";

/**
 * Paiement de la commande par Mobile Money (AfribaPay), comme l'acompte :
 * opérateur, numéro qui paie, code Orange si besoin. Une fois réussi, la
 * page se recharge et montre la commande payée.
 */
export default function PayerCommande({
  code,
  montant,
  ussdOrange,
  telephone,
}: {
  code: string;
  montant: number;
  ussdOrange: string | null;
  telephone: string;
}) {
  const router = useRouter();
  const paiement = usePaiement(telephone, { payer: payerCommande, suivre: suivrePaiementCommande });
  const reussi = paiement.paiement?.etat === "reussi";

  useEffect(() => {
    if (reussi) router.refresh();
  }, [reussi, router]);

  return (
    <SuiviPaiement
      code={code}
      montant={montant}
      ussdOrange={ussdOrange}
      p={paiement}
      invitation="Choisissez votre opérateur Mobile Money pour régler la commande."
      libelle="Commande"
      note="pour vos produits (la livraison se règle au livreur)"
    />
  );
}
