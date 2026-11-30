-- Dernier message de la cliente auquel l'assistant a déjà répondu seul :
-- empêche deux réponses quand plusieurs messages arrivent d'un coup.
alter table public.conversations add column if not exists assistant_envoye_pour uuid;
