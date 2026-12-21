import { Logo } from "@/components/logo";
import { hhmm, rangDansFile, type EntreeAttente } from "@/lib/liste-attente";
import { quandLisible } from "@/lib/regles-acompte";
import { createAdminClient } from "@/lib/supabase/admin";
import { nomChaleureux } from "@/lib/types";
import { INSTITUT } from "@/app/rdv/institut";
import { fraunces } from "@/app/rdv/polices";
import Choix from "./choix";

export const dynamic = "force-dynamic";
// La confirmation passe par reserver, qui peut attendre avant d'envoyer le lien.
export const maxDuration = 60;

const titre = `${fraunces.className} font-medium text-brand-800`;

type Entree = EntreeAttente & {
  clientes: { nom_complet: string; prenom_usuel: string | null } | null;
  soins_catalogue: { libelle: string; libelle_public: string | null } | null;
  rendez_vous: { code_acompte: string | null } | null;
};

/** Lien envoyé par WhatsApp quand le créneau attendu se libère. */
export default async function PageAttente({ params }: { params: Promise<{ jeton: string }> }) {
  const { jeton } = await params;
  const { data: e } = /^[0-9a-f]{24}$/.test(jeton)
    ? await createAdminClient()
        .from("liste_attente")
        .select("*, clientes(nom_complet, prenom_usuel), soins_catalogue(libelle, libelle_public), rendez_vous(code_acompte)")
        .eq("jeton", jeton)
        .maybeSingle<Entree>()
    : { data: null };

  const appel = (
    <p className="text-[13px] text-brand-600">
      Une question ? Appelez-nous au{" "}
      <a href={INSTITUT.telephoneLien} className="font-semibold underline">
        {INSTITUT.telephone}
      </a>
      .
    </p>
  );

  if (!e) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-5 px-5 pt-12 pb-10 text-center">
        <Logo className="h-16 w-16" />
        <h1 className={`${titre} text-2xl`}>Lien introuvable</h1>
        <a href="/rdv" className="font-semibold text-brand-600 underline">Prendre rendez-vous</a>
        {appel}
      </main>
    );
  }

  const prenom = e.clientes ? nomChaleureux(e.clientes) : "";
  const soin = e.soins_catalogue?.libelle_public || e.soins_catalogue?.libelle || "";
  const quand = quandLisible(e.date_rdv, e.heure_rdv);
  const gardee = e.statut === "proposee" && !!e.expire_le && new Date(e.expire_le) > new Date();
  const fin = e.expire_le ? new Date(e.expire_le) : null;
  const jusqua = fin ? `${fin.getUTCHours()}h${String(fin.getUTCMinutes()).padStart(2, "0")}` : "";

  let corps: React.ReactNode;
  if (e.statut === "reservee") {
    corps = (
      <>
        <h1 className={`${titre} text-2xl`}>Rendez-vous réservé ✨</h1>
        <p className="text-brand-700">
          {soin}, le {quand}.
        </p>
        {e.rendez_vous?.code_acompte && (
          <a href={`/a/${e.rendez_vous.code_acompte}`} className="font-semibold text-brand-600 underline">
            Voir mon rendez-vous
          </a>
        )}
      </>
    );
  } else if (gardee) {
    corps = (
      <>
        <h1 className={`${titre} text-2xl leading-tight`}>
          {`${prenom ? `${prenom}, votre` : "Votre"} créneau s'est libéré !`}
        </h1>
        <div className="w-full rounded-2xl bg-brand-100 px-5 py-4">
          <p className="font-semibold">{soin}</p>
          <p className="text-brand-700 first-letter:uppercase">{quand}</p>
        </div>
        <p className="text-sm text-brand-700">
          Il vous est gardé jusqu&apos;à <strong>{jusqua}</strong>. Passé ce délai, il sera proposé à la cliente
          suivante.
        </p>
        <Choix jeton={jeton} mode="proposee" />
      </>
    );
  } else if (e.statut === "en_attente") {
    const rang = await rangDansFile(e);
    corps = (
      <>
        <h1 className={`${titre} text-2xl`}>Vous êtes en liste d&apos;attente</h1>
        <p className="text-brand-700">
          {soin}, le {quand}
          {rang > 1 ? ` · ${rang}ᵉ dans la file` : " · vous êtes la prochaine"}.
        </p>
        <p className="text-sm text-brand-600">
          Dès que ce créneau se libère, vous recevez un message WhatsApp pour le confirmer.
        </p>
        <Choix jeton={jeton} mode="en_attente" />
      </>
    );
  } else {
    corps = (
      <>
        <h1 className={`${titre} text-2xl`}>Ce créneau n&apos;est plus disponible</h1>
        <p className="text-brand-700">
          {soin}, le {quand} ({hhmm(e.heure_rdv)}).{" "}
          {e.statut === "annulee"
            ? "Vous avez quitté la liste d'attente."
            : "Le délai pour le confirmer est dépassé."}
        </p>
        <a href="/rdv" className="font-semibold text-brand-600 underline">
          Choisir un autre créneau
        </a>
      </>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-5 px-5 pt-12 pb-10 text-center">
      <Logo className="h-16 w-16" />
      {corps}
      {appel}
    </main>
  );
}
