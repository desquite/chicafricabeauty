import "server-only";
import { randomBytes } from "node:crypto";
import type { EtatAcompte, ResultatInitiation } from "@/lib/acompte";
import { lancerPayin, statutPayin, type Operateur, type StatutAfriba } from "@/lib/afribapay";
import { adressePublique } from "@/lib/adresse";
import { annoncerCommande } from "@/lib/boutique";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Paiement d'une commande de la boutique par AfribaPay, sur la page de la
 * commande (/boutique/commande/<code>).
 *
 * Même prudence que pour l'acompte : une commande n'est payée que sur la
 * notification signée d'AfribaPay ou sur son API de statut, jamais sur la
 * parole du navigateur.
 */

/** Un essai encore en attente bloque un second envoi pendant ce délai. */
const DELAI_TENTATIVE_MS = 3 * 60_000;
const DELAI_AVANT_VERIFICATION_MS = 20_000;

/** Préfixe distinct des acomptes et des abonnements, pour la notification. */
export const PREFIXE_COMMANDE = "CAB-CMD-";
export const ORDER_ID_COMMANDE = /^CAB-CMD-[A-Z0-9]+-[A-F0-9]{12}$/;

const nouvelOrderId = () =>
  `${PREFIXE_COMMANDE}${Date.now().toString(36)}-${randomBytes(6).toString("hex")}`.toUpperCase();

export async function initierPaiementCommande(p: {
  code: string;
  operateur: Operateur;
  telephone: string;
  otp?: string;
}): Promise<ResultatInitiation> {
  const admin = createAdminClient();
  const { data: c } = await admin
    .from("commandes")
    .select("id, numero, montant, statut, payee_le")
    .eq("code", p.code)
    .maybeSingle<{ id: string; numero: string; montant: number; statut: string; payee_le: string | null }>();
  if (!c) return { ok: false, erreur: "Commande introuvable." };
  if (c.payee_le) return { ok: false, erreur: "Cette commande est déjà payée." };
  if (c.statut !== "en_attente") {
    return { ok: false, erreur: "Cette commande a expiré. Revenez au panier pour la refaire." };
  }

  const { data: enCours } = await admin
    .from("paiements_commande")
    .select("id")
    .eq("commande_id", c.id)
    .eq("statut", "en_attente")
    .gte("created_at", new Date(Date.now() - DELAI_TENTATIVE_MS).toISOString())
    .limit(1);
  if (enCours?.length) {
    return {
      ok: false,
      erreur: "Un paiement est déjà en cours. Validez-le sur votre téléphone, ou réessayez dans quelques minutes.",
    };
  }

  const orderId = nouvelOrderId();
  const { error } = await admin.from("paiements_commande").insert({
    commande_id: c.id,
    order_id: orderId,
    operateur: p.operateur,
    telephone: p.telephone,
    montant: c.montant,
  });
  if (error) return { ok: false, erreur: "Le paiement n'a pas pu démarrer." };

  const r = await lancerPayin({
    operateur: p.operateur,
    telephone: p.telephone,
    montant: c.montant,
    orderId,
    reference: `Commande ${c.numero}`,
    notifyUrl: `${await adressePublique()}/api/afribapay/notification`,
    otp: p.otp,
  });
  if (!r.ok) {
    console.error(`AfribaPay commande ${c.numero} : ${r.erreur}`);
    await admin
      .from("paiements_commande")
      .update({ statut: "echoue", detail: r.erreur.slice(0, 500) })
      .eq("order_id", orderId);
    await admin.from("commandes").update({ erreur_paiement: r.erreur.slice(0, 500) }).eq("id", c.id);
    return {
      ok: false,
      erreur: r.acces
        ? "Le paiement en ligne est momentanément indisponible. Réessayez un peu plus tard, ou écrivez-nous sur WhatsApp."
        : "Le paiement n'a pas pu démarrer. Vérifiez le numéro et l'opérateur, puis réessayez.",
    };
  }

  await admin
    .from("paiements_commande")
    .update({ transaction_id: r.transactionId, lien_paiement: r.lien })
    .eq("order_id", orderId);

  const etat = await appliquerStatutCommande(orderId, r.statut);
  return { ok: true, orderId, etat, lien: r.lien };
}

/** Reporte un statut AfribaPay sur l'essai, et sur la commande s'il réussit. Rejouable. */
export async function appliquerStatutCommande(
  orderId: string,
  statut: StatutAfriba,
  transactionId?: string | null,
): Promise<EtatAcompte> {
  const admin = createAdminClient();

  if (statut === "SUCCESS") {
    await admin
      .from("paiements_commande")
      .update({ statut: "reussi", ...(transactionId ? { transaction_id: transactionId } : {}) })
      .eq("order_id", orderId)
      .neq("statut", "reussi");
    const { data: essai } = await admin
      .from("paiements_commande")
      .select("commande_id, operateur, transaction_id")
      .eq("order_id", orderId)
      .maybeSingle<{ commande_id: string; operateur: string; transaction_id: string | null }>();
    if (essai) {
      // payer_commande ne répond « premiere » qu'une fois : la notification et
      // l'API de statut peuvent annoncer la même réussite.
      const { data } = await admin.rpc("payer_commande", {
        p_commande: essai.commande_id,
        p_transaction: essai.transaction_id ?? orderId,
      });
      if ((data as { premiere?: boolean } | null)?.premiere) {
        await admin
          .from("commandes")
          .update({ operateur: essai.operateur, erreur_paiement: null })
          .eq("id", essai.commande_id);
        await annoncerCommande(essai.commande_id).catch(() => null);
      }
    }
    return "reussi";
  }

  // Un essai refusé ne défait pas la commande : la cliente peut réessayer,
  // avec un autre opérateur. Sans paiement, elle expire seule après 45 min.
  if (statut === "FAILED") {
    await admin
      .from("paiements_commande")
      .update({ statut: "echoue" })
      .eq("order_id", orderId)
      .eq("statut", "en_attente");
  }

  const { data } = await admin
    .from("paiements_commande")
    .select("statut")
    .eq("order_id", orderId)
    .maybeSingle<{ statut: EtatAcompte }>();
  return data?.statut ?? "en_attente";
}

/** État d'un essai pour l'écran de la cliente, rapproché d'AfribaPay si besoin. */
export async function etatPaiementCommande(orderId: string): Promise<EtatAcompte | null> {
  const { data } = await createAdminClient()
    .from("paiements_commande")
    .select("statut, created_at")
    .eq("order_id", orderId)
    .maybeSingle<{ statut: EtatAcompte; created_at: string }>();
  if (!data) return null;
  if (data.statut !== "en_attente") return data.statut;
  if (Date.now() - new Date(data.created_at).getTime() < DELAI_AVANT_VERIFICATION_MS) {
    return "en_attente";
  }
  const statut = await statutPayin(orderId);
  return statut ? appliquerStatutCommande(orderId, statut) : "en_attente";
}

/** Rapproche les essais en attente d'une commande (page de suivi rechargée, notification perdue). */
export async function rapprocherEssaisCommande(commandeId: string) {
  const { data } = await createAdminClient()
    .from("paiements_commande")
    .select("order_id")
    .eq("commande_id", commandeId)
    .eq("statut", "en_attente")
    .lt("created_at", new Date(Date.now() - DELAI_AVANT_VERIFICATION_MS).toISOString())
    .returns<{ order_id: string }[]>();
  for (const e of data ?? []) await etatPaiementCommande(e.order_id);
}
