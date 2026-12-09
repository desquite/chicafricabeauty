"use server";

import type { EtatAcompte, ResultatInitiation } from "@/lib/acompte";
import { OPERATEURS, paiementConfigure, type Operateur } from "@/lib/afribapay";
import { etatPaiementCommande, initierPaiementCommande, ORDER_ID_COMMANDE } from "@/lib/paiement-commande";
import { chiffresIvoiriens } from "@/lib/reservation";
import { createAdminClient } from "@/lib/supabase/admin";

export type ResultatCommande = { ok: true; lien: string } | { ok: false; erreur: string };

/**
 * Crée la commande (stock réservé) et renvoie la page de la commande, où la
 * cliente paie par AfribaPay : opérateur, numéro, code Orange si besoin.
 */
export async function passerCommande(s: {
  lignes: { produit: string; quantite: number }[];
  nom: string;
  telephone: string;
  commune: string;
  adresse: string;
  note: string;
}): Promise<ResultatCommande> {
  if (!paiementConfigure()) {
    return { ok: false, erreur: "Le paiement en ligne n'est pas encore ouvert. Écrivez-nous sur WhatsApp pour commander." };
  }
  const nom = s.nom.trim();
  const telephone = chiffresIvoiriens(s.telephone);
  if (nom.length < 2) return { ok: false, erreur: "Indiquez votre prénom et votre nom." };
  if (!telephone) return { ok: false, erreur: "Le numéro doit compter 10 chiffres, par exemple 07 00 00 00 00." };
  if (!s.commune.trim()) return { ok: false, erreur: "Choisissez votre commune." };
  if (s.adresse.trim().length < 4) return { ok: false, erreur: "Indiquez le quartier et un point de repère pour le livreur." };
  const lignes = s.lignes.filter((l) => typeof l.produit === "string" && Number.isInteger(l.quantite) && l.quantite > 0);
  if (!lignes.length) return { ok: false, erreur: "Votre panier est vide." };

  const { data, error } = await createAdminClient().rpc("creer_commande", {
    p_nom: nom.slice(0, 120),
    p_telephone: telephone,
    p_commune: s.commune.trim().slice(0, 60),
    p_adresse: s.adresse.trim().slice(0, 500),
    p_note: s.note.trim().slice(0, 300),
    // L'opérateur se choisit au paiement ; il est noté quand celui-ci réussit.
    p_operateur: null,
    p_lignes: lignes,
  });
  const c = data as { id?: string; code?: string; erreur?: string; produit?: string } | null;
  if (error || !c) return { ok: false, erreur: "La commande n'a pas pu être enregistrée. Réessayez dans un instant." };
  if (c.erreur === "stock") {
    return { ok: false, erreur: `Il ne reste plus assez de « ${c.produit} ». Ajustez la quantité dans votre panier.` };
  }
  if (c.erreur || !c.id || !c.code) {
    return { ok: false, erreur: "La commande n'a pas pu être enregistrée. Vérifiez votre panier." };
  }
  return { ok: true, lien: `/boutique/commande/${c.code}` };
}

const CODE = /^[0-9a-f]{18}$/;

/** Actions publiques : tout ce qu'elles reçoivent vient d'un navigateur inconnu. */
export async function payerCommande(saisie: {
  code: string;
  operateur: string;
  telephone: string;
  otp: string;
}): Promise<ResultatInitiation> {
  if (!CODE.test(saisie.code)) return { ok: false, erreur: "Commande introuvable." };
  if (!OPERATEURS.includes(saisie.operateur as Operateur)) {
    return { ok: false, erreur: "Choisissez votre opérateur Mobile Money." };
  }
  const telephone = chiffresIvoiriens(saisie.telephone);
  if (!telephone) return { ok: false, erreur: "Le numéro qui paie doit compter 10 chiffres." };
  const otp = saisie.otp.replace(/\D/g, "");
  if (saisie.operateur === "orange" && !/^\d{4,8}$/.test(otp)) {
    return { ok: false, erreur: "Indiquez le code de paiement Orange Money reçu sur votre téléphone." };
  }
  return initierPaiementCommande({
    code: saisie.code,
    operateur: saisie.operateur as Operateur,
    telephone,
    otp: saisie.operateur === "orange" ? otp : undefined,
  });
}

export async function suivrePaiementCommande(orderId: string): Promise<EtatAcompte | null> {
  if (!ORDER_ID_COMMANDE.test(orderId)) return null;
  return etatPaiementCommande(orderId);
}
