import type { Metadata } from "next";
import { INSTITUT } from "../rdv/institut";
import { fraunces, mulish } from "../rdv/polices";

export const metadata: Metadata = {
  title: "Politique de confidentialité — Chic Africa Beauty",
  description: "Quelles données l'institut Chic Africa Beauty collecte, pourquoi, avec qui elles sont partagées et comment les faire supprimer.",
};

const MISE_A_JOUR = "29 novembre 2026";
const EMAIL = "info@chicafricab.com";

const titre = `${fraunces.className} font-medium text-brand-800`;

function Section({ id, titre: t, children }: { id?: string; titre: string; children: React.ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-6 flex-col gap-2">
      <h2 className={`${titre} text-xl`}>{t}</h2>
      {children}
    </section>
  );
}

/**
 * Page publique, exigée par Meta pour l'application Messenger et Instagram,
 * et utile aux clientes : ce que l'institut garde d'elles, et comment le
 * faire supprimer (section #suppression, aussi donnée à Meta).
 */
export default function PageConfidentialite() {
  return (
    <div className={`${mulish.className} min-h-dvh bg-creme text-brand-900`}>
      <main className="mx-auto flex max-w-2xl flex-col gap-7 px-4 py-10 text-[15px] leading-relaxed">
        <header className="flex flex-col gap-2">
          <p className="text-sm font-semibold tracking-wide text-brand-500 uppercase">{INSTITUT.nom}</p>
          <h1 className={`${titre} text-3xl`}>Politique de confidentialité</h1>
          <p className="text-sm text-brand-500">Dernière mise à jour : {MISE_A_JOUR}</p>
        </header>

        <Section titre="Qui sommes-nous">
          <p>
            {INSTITUT.nom} est un institut de beauté situé à {INSTITUT.adresse}, Abidjan (Côte d&apos;Ivoire). L&apos;institut est
            responsable des données décrites ici. Pour toute question : {INSTITUT.telephone} (téléphone et WhatsApp) ou{" "}
            <a href={`mailto:${EMAIL}`} className="font-semibold underline">
              {EMAIL}
            </a>
            .
          </p>
        </Section>

        <Section titre="Les données que nous collectons">
          <ul className="flex list-disc flex-col gap-1.5 pl-5">
            <li>
              <strong>Identité et contact</strong> : nom, prénom, numéro de téléphone, e-mail, date de naissance si vous la donnez.
            </li>
            <li>
              <strong>Fiche de soin</strong> : informations de santé utiles à votre sécurité (allergies, grossesse, traitements),
              habitudes de soin, observations de l&apos;esthéticienne, et votre consentement signé.
            </li>
            <li>
              <strong>Photos avant / après</strong>, uniquement avec votre accord écrit.
            </li>
            <li>
              <strong>Rendez-vous, achats et paiements</strong> : soins réservés, produits commandés, adresse de livraison, acomptes
              et factures. Nous ne voyons jamais votre code Mobile Money ni vos données bancaires.
            </li>
            <li>
              <strong>Messages</strong> que vous nous envoyez sur WhatsApp, Facebook Messenger ou Instagram, avec votre nom ou
              pseudo et l&apos;identifiant que ces services nous transmettent.
            </li>
          </ul>
        </Section>

        <Section titre="Pourquoi nous les utilisons">
          <ul className="flex list-disc flex-col gap-1.5 pl-5">
            <li>prendre, rappeler et suivre vos rendez-vous ;</li>
            <li>réaliser vos soins en sécurité et suivre leurs résultats ;</li>
            <li>traiter vos commandes, livraisons, acomptes et reçus ;</li>
            <li>répondre à vos messages, y compris sur Messenger et Instagram ;</li>
            <li>vous envoyer, si vous ne vous y opposez pas, nos offres et vœux d&apos;anniversaire.</li>
          </ul>
          <p>Nous ne vendons ni ne louons jamais vos données, et nous ne les utilisons pas pour de la publicité ciblée.</p>
        </Section>

        <Section titre="Réponses aux messages et assistant">
          <p>
            Pour vous répondre vite, un assistant informatique prépare et envoie des réponses aux messages reçus sur WhatsApp,
            Messenger et Instagram, à partir des informations de l&apos;institut (soins, prix, horaires, disponibilités). Pour cela,
            le texte de la conversation est transmis à un service d&apos;intelligence artificielle, qui ne l&apos;utilise que pour
            produire la réponse. Les questions de santé, les réclamations et les paiements sont toujours transmis à la gérante, qui
            répond elle-même.
          </p>
        </Section>

        <Section titre="Avec qui elles sont partagées">
          <p>Uniquement avec les prestataires nécessaires au service, chacun pour son rôle :</p>
          <ul className="flex list-disc flex-col gap-1.5 pl-5">
            <li>hébergement de l&apos;application et de la base de données (Vercel, Supabase) ;</li>
            <li>messagerie : Meta (WhatsApp, Messenger, Instagram) et Infobip pour l&apos;envoi des messages WhatsApp ;</li>
            <li>paiement Mobile Money : AfribaPay ;</li>
            <li>envoi des e-mails : Google (Gmail) ;</li>
            <li>rédaction des réponses : un fournisseur d&apos;intelligence artificielle (DeepSeek) ;</li>
            <li>livraison des commandes : le coursier (nom, téléphone et adresse de livraison seulement).</li>
          </ul>
          <p>Seul le personnel de l&apos;institut, avec un compte personnel, accède à votre fiche.</p>
        </Section>

        <Section titre="Combien de temps nous les gardons">
          <p>
            Votre fiche et l&apos;historique de vos soins sont gardés tant que vous êtes cliente de l&apos;institut, puis trois ans
            après votre dernière visite. Les factures sont conservées pendant la durée exigée par la loi. Les messages sont gardés
            deux ans au plus.
          </p>
        </Section>

        <Section titre="Sécurité">
          <p>
            Les données sont stockées chez des hébergeurs sécurisés, en accès chiffré. Les photos et les fiches ne sont jamais
            publiques : elles ne sont visibles que par le personnel connecté.
          </p>
        </Section>

        <Section id="suppression" titre="Vos droits et la suppression de vos données">
          <p>
            Conformément à la loi ivoirienne n° 2013-450 relative à la protection des données à caractère personnel, vous pouvez à
            tout moment demander à consulter, corriger ou supprimer vos données, ou vous opposer à recevoir nos offres.
          </p>
          <p>Pour demander la suppression de vos données, y compris celles reçues par Facebook Messenger ou Instagram :</p>
          <ol className="flex list-decimal flex-col gap-1.5 pl-5">
            <li>
              écrivez-nous « Supprimer mes données » sur WhatsApp au {INSTITUT.telephone}, par message sur notre page Facebook ou
              notre compte Instagram, ou par e-mail à{" "}
              <a href={`mailto:${EMAIL}`} className="font-semibold underline">
                {EMAIL}
              </a>{" "}
              ;
            </li>
            <li>nous confirmons votre identité, puis effaçons vos données sous 30 jours ;</li>
            <li>nous vous confirmons la suppression par le même moyen.</li>
          </ol>
          <p>
            Seules les factures, que la loi nous oblige à conserver, sont gardées jusqu&apos;à la fin de leur durée légale. Vous
            pouvez aussi saisir l&apos;ARTCI (Autorité de Régulation des Télécommunications/TIC de Côte d&apos;Ivoire).
          </p>
        </Section>

        <Section titre="Modifications">
          <p>Cette page peut évoluer. La date de dernière mise à jour figure en haut.</p>
        </Section>

        <Section id="english" titre="Summary in English">
          <p>
            {INSTITUT.nom} (beauty salon, Abidjan, Côte d&apos;Ivoire) collects the contact details, appointment history, care
            records, consented photos, orders and messages (WhatsApp, Facebook Messenger, Instagram) of its clients, only to
            provide its services and answer messages. Messages may be processed by an AI provider to draft replies. Data is never
            sold. To request deletion of your data, send &quot;Delete my data&quot; to our Facebook Page, Instagram account,
            WhatsApp {INSTITUT.telephone}, or {EMAIL}; it is erased within 30 days.
          </p>
        </Section>
      </main>
    </div>
  );
}
