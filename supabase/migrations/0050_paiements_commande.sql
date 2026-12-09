-- ============================================================================
-- 0050 : la boutique encaisse par AfribaPay
--
-- Jèko a coupé l'accès le 8 décembre 2026. La boutique passe au même
-- encaissement que les acomptes : la cliente choisit son opérateur sur la
-- page de sa commande, et chaque essai est une ligne ici. Une commande peut
-- avoir plusieurs essais (code Orange erroné, autre opérateur) ; un seul
-- réussit, et c'est lui qui la marque payée (payer_commande).
-- ============================================================================

create table if not exists paiements_commande (
  id              uuid primary key default gen_random_uuid(),
  commande_id     uuid not null references commandes(id) on delete cascade,
  -- Envoyé à AfribaPay ; le préfixe CAB-CMD- dit à la notification où chercher.
  order_id        text unique not null,
  operateur       text not null,
  telephone       text not null,
  montant         int not null check (montant > 0),
  statut          text not null default 'en_attente' check (statut in ('en_attente', 'reussi', 'echoue')),
  transaction_id  text,
  lien_paiement   text,
  detail          text,
  created_at      timestamptz not null default now()
);
create index if not exists paiements_commande_idx on paiements_commande (commande_id, created_at desc);

alter table paiements_commande enable row level security;
drop policy if exists paiements_commande_lecture on paiements_commande;
create policy paiements_commande_lecture on paiements_commande for select to authenticated using (est_staff_actif());
