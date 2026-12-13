-- ============================================================================
-- 0051 : un abonnement couvre son programme, pas un seul soin
--
-- Les abonnements sont saisis sur un soin, mais vendus comme un programme
-- (« 3 peeling + 2 microneedling » sur un abonnement hydrafacial). Les
-- séances et rendez-vous des autres soins du programme n'étaient ni
-- décomptés, ni dispensés d'acompte. Désormais : le soin de l'abonnement, ou
-- tout soin du visage pour un abonnement visage, ou tout soin du corps et du
-- visage pour un abonnement corps. Cire et ongles : le soin seul.
-- Miroir de couvre() et groupesCouverts() dans src/lib/abonnements.ts.
-- ============================================================================

create or replace function abonnement_couvre(p_cliente uuid, p_soin uuid, p_date date)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from abonnements a
    join soins_catalogue sa on sa.id = a.soin_id
    left join soins_catalogue s on s.id = p_soin
    where a.cliente_id = p_cliente
      and a.statut = 'actif'
      and p_date between a.debut and fin_abonnement(a.debut, a.duree_mois, a.jours_pause)
      and (
        a.soin_id = p_soin
        or (sa.groupe = 'visage' and s.groupe = 'visage')
        or (sa.groupe = 'corps' and s.groupe in ('corps', 'visage'))
      )
  )
$$;
