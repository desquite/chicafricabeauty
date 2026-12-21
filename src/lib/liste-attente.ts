import "server-only";
import { adressePublique } from "@/lib/adresse";
import { fenetreOuverte, journaliserSortant } from "@/lib/messagerie";
import { alerterGerantes } from "@/lib/notifications/gerantes";
import { LANGUE_MODELES } from "@/lib/notifications/modeles";
import { envoyerModeleWhatsapp, envoyerTexteWhatsapp } from "@/lib/notifications/whatsapp";
import { quandLisible } from "@/lib/regles-acompte";
import { creneauxLibres } from "@/lib/reservation";
import { createAdminClient } from "@/lib/supabase/admin";
import { nomChaleureux } from "@/lib/types";

/**
 * Liste d'attente des créneaux déjà pris.
 *
 *   inscription   la cliente choisit une heure prise sur la page RDV
 *   proposition   le créneau se libère : la première de la file reçoit un
 *                 WhatsApp avec un lien, le créneau lui est gardé une heure
 *   confirmation  elle réserve depuis le lien (reserver_en_ligne la laisse
 *                 passer, les autres trouvent le créneau pris)
 *   expiration    sans réponse dans l'heure, le créneau passe à la suivante
 *
 * La tâche tourne toutes les 5 minutes (pg_cron → /api/cron/liste-attente) :
 * elle voit toutes les libérations, quelle qu'en soit la cause (annulation,
 * déplacement, acompte non réglé, suppression).
 *
 * Abidjan est en UTC : date et heure du rendez-vous sont aussi des heures UTC.
 */

/** Durée pendant laquelle le créneau libéré est gardé pour la cliente. */
export const GARDE_MINUTES = 60;
/** En deçà, on ne propose plus : la cliente n'aurait pas le temps de venir. */
const DELAI_MINIMUM_MINUTES = 45;
/** Inscriptions actives permises par cliente. */
export const INSCRIPTIONS_MAX = 3;

/**
 * Modèle Infobip à créer (catégorie Utility) :
 *   creneau_libere  {{1}} prénom {{2}} soin {{3}} jour et heure {{4}} lien
 */
const MODELE = "creneau_libere";

export type EntreeAttente = {
  id: string;
  cliente_id: string;
  soin_id: string;
  date_rdv: string;
  heure_rdv: string;
  statut: "en_attente" | "proposee" | "reservee" | "expiree" | "annulee";
  jeton: string;
  propose_le: string | null;
  expire_le: string | null;
  created_at: string;
};

const debutCreneau = (e: Pick<EntreeAttente, "date_rdv" | "heure_rdv">) =>
  new Date(`${e.date_rdv}T${e.heure_rdv.slice(0, 5)}:00Z`);

export const hhmm = (t: string) => t.slice(0, 5);

/** Rang dans la file de ce créneau (1 = la prochaine servie). */
export async function rangDansFile(e: Pick<EntreeAttente, "date_rdv" | "heure_rdv" | "created_at">) {
  const { count } = await createAdminClient()
    .from("liste_attente")
    .select("id", { count: "exact", head: true })
    .eq("date_rdv", e.date_rdv)
    .eq("heure_rdv", e.heure_rdv)
    .in("statut", ["en_attente", "proposee"])
    .lte("created_at", e.created_at);
  return count ?? 1;
}

export type ResultatInscription =
  | { ok: true; rang: number; deja: boolean }
  | { ok: false; erreur: string };

export async function inscrireEnAttente(p: {
  clienteId: string;
  soinId: string;
  date: string;
  heure: string;
}): Promise<ResultatInscription> {
  const admin = createAdminClient();
  const heure = `${p.heure}:00`;

  const { data: existante } = await admin
    .from("liste_attente")
    .select("*")
    .eq("cliente_id", p.clienteId)
    .eq("soin_id", p.soinId)
    .eq("date_rdv", p.date)
    .eq("heure_rdv", heure)
    .in("statut", ["en_attente", "proposee"])
    .maybeSingle<EntreeAttente>();
  if (existante) return { ok: true, rang: await rangDansFile(existante), deja: true };

  const { count } = await admin
    .from("liste_attente")
    .select("id", { count: "exact", head: true })
    .eq("cliente_id", p.clienteId)
    .in("statut", ["en_attente", "proposee"]);
  if ((count ?? 0) >= INSCRIPTIONS_MAX) {
    return {
      ok: false,
      erreur: `Vous êtes déjà en liste d'attente sur ${INSCRIPTIONS_MAX} créneaux. Attendez une réponse avant d'en ajouter un autre.`,
    };
  }

  const { data, error } = await admin
    .from("liste_attente")
    .insert({ cliente_id: p.clienteId, soin_id: p.soinId, date_rdv: p.date, heure_rdv: heure })
    .select("*")
    .single<EntreeAttente>();
  if (error || !data) return { ok: false, erreur: "L'inscription n'a pas pu être enregistrée. Réessayez dans un instant." };
  return { ok: true, rang: await rangDansFile(data), deja: false };
}

/* ------------------------------------------------------------ Tâche */

type Resultat = { entree: string; action: string; detail?: string };

export async function traiterListeAttente(maintenant = new Date()): Promise<Resultat[]> {
  const admin = createAdminClient();
  const resultats: Resultat[] = [];
  const iso = maintenant.toISOString();

  // 1. Propositions sans réponse dans l'heure : le créneau passe à la suivante.
  const { data: echues } = await admin
    .from("liste_attente")
    .update({ statut: "expiree", detail: "sans réponse dans l'heure", updated_at: iso })
    .eq("statut", "proposee")
    .lte("expire_le", iso)
    .select("id");
  for (const e of echues ?? []) resultats.push({ entree: e.id, action: "proposition expirée" });

  // 2. Créneaux trop proches ou passés : plus rien à proposer.
  const limite = new Date(maintenant.getTime() + DELAI_MINIMUM_MINUTES * 60_000);
  const { data: actives } = await admin
    .from("liste_attente")
    .select("*")
    .eq("statut", "en_attente")
    .gte("date_rdv", iso.slice(0, 10))
    .order("created_at")
    .returns<EntreeAttente[]>();
  const { data: anciennes } = await admin
    .from("liste_attente")
    .update({ statut: "expiree", detail: "créneau passé", updated_at: iso })
    .eq("statut", "en_attente")
    .lt("date_rdv", iso.slice(0, 10))
    .select("id");
  for (const e of anciennes ?? []) resultats.push({ entree: e.id, action: "expirée (créneau passé)" });

  // 3. Dans l'ordre d'inscription : la première dont le créneau est libre le
  //    reçoit. Les créneaux sont relus après chaque proposition, le créneau
  //    gardé comptant alors comme pris pour les suivantes.
  const cache = new Map<string, Awaited<ReturnType<typeof creneauxLibres>>>();
  for (const e of actives ?? []) {
    if (debutCreneau(e) <= limite) {
      await admin
        .from("liste_attente")
        .update({ statut: "expiree", detail: "créneau trop proche", updated_at: iso })
        .eq("id", e.id);
      resultats.push({ entree: e.id, action: "expirée (créneau trop proche)" });
      continue;
    }
    if (!cache.has(e.soin_id)) cache.set(e.soin_id, await creneauxLibres(e.soin_id));
    const jours = cache.get(e.soin_id);
    if (!jours) continue;
    const libre = jours.find((j) => j.date === e.date_rdv)?.creneaux.includes(hhmm(e.heure_rdv));
    if (!libre) continue;

    const r = await proposer(e, maintenant);
    resultats.push({ entree: e.id, action: "créneau proposé", detail: r });
    cache.clear();
  }
  return resultats;
}

async function proposer(e: EntreeAttente, maintenant: Date) {
  const admin = createAdminClient();
  const fin = Math.min(
    maintenant.getTime() + GARDE_MINUTES * 60_000,
    debutCreneau(e).getTime() - 30 * 60_000,
  );
  // Ne passe que si l'entrée attend toujours : deux tâches ne proposent pas deux fois.
  const { data: prise } = await admin
    .from("liste_attente")
    .update({
      statut: "proposee",
      propose_le: maintenant.toISOString(),
      expire_le: new Date(fin).toISOString(),
      updated_at: maintenant.toISOString(),
    })
    .eq("id", e.id)
    .eq("statut", "en_attente")
    .select("id")
    .maybeSingle();
  if (!prise) return "déjà traitée";

  const [{ data: cliente }, { data: soin }] = await Promise.all([
    admin
      .from("clientes")
      .select("nom_complet, prenom_usuel, telephone")
      .eq("id", e.cliente_id)
      .single<{ nom_complet: string; prenom_usuel: string | null; telephone: string | null }>(),
    admin
      .from("soins_catalogue")
      .select("libelle, libelle_public")
      .eq("id", e.soin_id)
      .single<{ libelle: string; libelle_public: string | null }>(),
  ]);
  const prenom = cliente ? nomChaleureux(cliente) : "ma Chic";
  const nomSoin = soin?.libelle_public || soin?.libelle || "votre soin";
  const quand = quandLisible(e.date_rdv, e.heure_rdv);
  const lien = `${await adressePublique()}/rdv/attente/${e.jeton}`;
  const heureFin = new Date(fin);
  const jusqua = `${heureFin.getUTCHours()}h${String(heureFin.getUTCMinutes()).padStart(2, "0")}`;

  let envoi: { ok: boolean; erreur?: string } = { ok: false, erreur: "pas de numéro" };
  if (cliente?.telephone) {
    // Cliente qui a écrit dans les 24 h : texte libre, avec l'heure limite.
    // Sinon le modèle creneau_libere.
    if (await fenetreOuverte(cliente.telephone)) {
      const texte = [
        `Bonjour ${prenom} 🌸`,
        `Bonne nouvelle : le créneau que vous attendiez s'est libéré ! ${nomSoin}, le ${quand}.`,
        `Il vous est gardé jusqu'à ${jusqua}. Confirmez-le ici :\n${lien}`,
        "Passé ce délai, il sera proposé à la cliente suivante.",
      ].join("\n\n");
      envoi = await envoyerTexteWhatsapp(cliente.telephone, texte);
      await journaliserSortant({ telephone: cliente.telephone, texte, sens: "auto", echec: envoi.ok ? null : envoi.erreur });
    } else {
      envoi = await envoyerModeleWhatsapp(cliente.telephone, MODELE, [prenom, nomSoin, quand, lien], LANGUE_MODELES);
    }
  }

  await admin.from("notifications_envoyees").insert({
    type: "liste_attente",
    cle_jour: maintenant.toISOString().slice(0, 10),
    destinataire: `attente:${e.id}:infobip`,
    succes: envoi.ok,
    detail: envoi.erreur ?? null,
    canal: "infobip",
  });

  const nom = cliente?.nom_complet ?? "cliente";
  await alerterGerantes(
    envoi.ok
      ? `Liste d'attente : créneau ${nomSoin} du ${quand} proposé à ${nom}, gardé jusqu'à ${jusqua}.`
      : `Liste d'attente : créneau ${nomSoin} du ${quand} libéré pour ${nom} (${cliente?.telephone ?? "sans numéro"}), mais le WhatsApp n'est pas parti (${envoi.erreur}). Appelez-la : il lui est gardé jusqu'à ${jusqua}. Lien : ${lien}`,
  ).catch((err) => console.error(`Alerte liste d'attente : ${err instanceof Error ? err.message : err}`));

  return envoi.ok ? "WhatsApp envoyé" : `WhatsApp en échec : ${envoi.erreur}`;
}
