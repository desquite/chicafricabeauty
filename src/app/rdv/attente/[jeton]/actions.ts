"use server";

import { revalidatePath } from "next/cache";
import { INDICATIF_DEFAUT, normaliserNumero } from "@/lib/indicatifs";
import type { EntreeAttente } from "@/lib/liste-attente";
import { createAdminClient } from "@/lib/supabase/admin";
import { reserver } from "../../actions";

const JETON = /^[0-9a-f]{24}$/;

/** Indicatif et numéro local d'un numéro enregistré sur la fiche. */
function decouper(telephone: string) {
  const chiffres = telephone.replace(/\D/g, "").replace(/^00/, "");
  if (normaliserNumero(INDICATIF_DEFAUT, chiffres)) return { indicatif: INDICATIF_DEFAUT, telephone: chiffres };
  for (const n of [1, 2, 3]) {
    const indicatif = chiffres.slice(0, n);
    if (normaliserNumero(indicatif, `00${chiffres}`)) return { indicatif, telephone: `00${chiffres}` };
  }
  return null;
}

export type ResultatConfirmation =
  | { ok: true; code: string; acompteRequis: boolean }
  | { ok: false; erreur: string };

/** La cliente confirme le créneau libéré qui lui est gardé. */
export async function confirmerCreneau(jeton: string): Promise<ResultatConfirmation> {
  if (!JETON.test(jeton)) return { ok: false, erreur: "Lien invalide." };
  const admin = createAdminClient();
  const { data: e } = await admin
    .from("liste_attente")
    .select("*, clientes(telephone)")
    .eq("jeton", jeton)
    .maybeSingle<EntreeAttente & { clientes: { telephone: string | null } | null }>();
  if (!e) return { ok: false, erreur: "Lien invalide." };
  if (e.statut === "reservee") return { ok: false, erreur: "Ce rendez-vous est déjà réservé." };
  if (e.statut !== "proposee" || !e.expire_le || new Date(e.expire_le) <= new Date()) {
    return { ok: false, erreur: "Le délai pour confirmer ce créneau est dépassé : il a été proposé à une autre cliente." };
  }
  const numero = e.clientes?.telephone ? decouper(e.clientes.telephone) : null;
  if (!numero) return { ok: false, erreur: "Numéro introuvable sur votre fiche. Appelez l'institut." };

  const r = await reserver({
    soinId: e.soin_id,
    date: e.date_rdv,
    heure: e.heure_rdv.slice(0, 5),
    nom: "",
    telephone: numero.telephone,
    indicatif: numero.indicatif,
    email: "",
    site: "",
    acompteMaintenant: false,
  });
  if (!r.ok) {
    // Créneau repris entre-temps (par l'institut, à la tablette) : elle garde
    // sa place en tête de file.
    if (r.creneaux) {
      await admin
        .from("liste_attente")
        .update({ statut: "en_attente", propose_le: null, expire_le: null, updated_at: new Date().toISOString() })
        .eq("id", e.id);
      return {
        ok: false,
        erreur: "Désolée, ce créneau a été repris entre-temps. Vous restez la prochaine sur la liste d'attente : nous vous prévenons dès qu'il se libère.",
      };
    }
    return { ok: false, erreur: r.erreur };
  }

  const { data: rdv } = await admin
    .from("rendez_vous")
    .select("id")
    .eq("code_acompte", r.recap.code)
    .maybeSingle<{ id: string }>();
  await admin
    .from("liste_attente")
    .update({ statut: "reservee", rendez_vous_id: rdv?.id ?? null, updated_at: new Date().toISOString() })
    .eq("id", e.id);
  revalidatePath(`/rdv/attente/${jeton}`);
  return { ok: true, code: r.recap.code, acompteRequis: r.recap.acompteRequis };
}

/** La cliente ne veut plus de ce créneau : il passe à la suivante. */
export async function renoncerCreneau(jeton: string): Promise<{ ok: boolean }> {
  if (!JETON.test(jeton)) return { ok: false };
  await createAdminClient()
    .from("liste_attente")
    .update({ statut: "annulee", detail: "retirée par la cliente", updated_at: new Date().toISOString() })
    .eq("jeton", jeton)
    .in("statut", ["en_attente", "proposee"]);
  revalidatePath(`/rdv/attente/${jeton}`);
  return { ok: true };
}
