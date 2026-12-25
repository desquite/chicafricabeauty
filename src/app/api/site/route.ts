import { catalogueBoutique } from "@/lib/boutique";
import { aujourdhuiAbidjan } from "@/lib/reservation";
import { prixDuJour } from "@/lib/disponibilites";
import { createAdminClient } from "@/lib/supabase/admin";
import type { HoraireJour, SoinCatalogue } from "@/lib/types";

/**
 * Données publiques du site vitrine www.chic-africa-beauty.ci (PHP, LWS) :
 * soins, produits et horaires, avec les prix du jour. Le site n'a ainsi
 * aucun prix à lui, tout se change dans l'application.
 *
 * Rien que ce que montrent déjà /rdv et /boutique : ni prix d'achat, ni
 * stock chiffré, ni information de cliente.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = createAdminClient();
  const [soins, horaires, produits] = await Promise.all([
    admin
      .from("soins_catalogue")
      .select("*")
      .eq("actif", true)
      .eq("en_ligne", true)
      .order("ordre")
      .returns<SoinCatalogue[]>(),
    admin.from("horaires_semaine").select("jour, ouvert, ouverture, fermeture").order("jour").returns<HoraireJour[]>(),
    catalogueBoutique(),
  ]);
  // Une lecture ratée ne doit pas vider le site : il garde sa dernière copie.
  if (soins.error || horaires.error || !soins.data?.length || !produits.length) {
    return Response.json({ erreur: "lecture impossible" }, { status: 503 });
  }

  const jour = aujourdhuiAbidjan();
  return Response.json({
    soins: soins.data.map((s) => {
      const prix = prixDuJour(s, jour);
      const promo = prix !== s.prix;
      return {
        id: s.id,
        nom: s.libelle,
        groupe: s.groupe,
        duree: s.duree_std,
        prix,
        prixAvant: promo ? s.prix : null,
        promoFin: promo ? s.promo_fin : null,
        description: s.description,
      };
    }),
    produits: produits.map(({ id, nom, categorie, prix, prixAvant, accroche, photos, disponible }) => ({
      id,
      nom,
      categorie,
      prix,
      prixAvant,
      accroche,
      photo: photos[0] ?? null,
      disponible: disponible > 0,
    })),
    horaires: horaires.data,
  });
}
