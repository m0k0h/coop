-- Coop · borrar un reto lo retira, sin perder su historial
-- Ejecutar una vez en Supabase > SQL Editor. Se puede repetir sin romper nada.

alter table coop.challenges add column if not exists active boolean not null default true;
