-- Coop · retos menores («Antes de jugar»)
-- Ejecutar una vez en Supabase > SQL Editor. Se puede repetir sin romper nada.

alter table coop.challenges add column if not exists minor boolean not null default false;
