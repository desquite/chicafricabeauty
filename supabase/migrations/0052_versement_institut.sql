-- Un versement d'abonnement réglé à l'institut, hors paiement en ligne
-- (espèces ou transfert direct), enregistré après coup. Opérateur « institut » :
-- il compte dans ce que la cliente a payé, pas dans le chiffre de caisse du jour.
alter table paiements_abonnement drop constraint paiements_abonnement_operateur_check;
alter table paiements_abonnement add constraint paiements_abonnement_operateur_check
  check (operateur = any (array['orange', 'mtn', 'moov', 'wave', 'institut']));
