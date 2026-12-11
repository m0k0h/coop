-- Coop · retocar el día: quitar un reto solo hoy
-- Ejecutar una vez en Supabase > SQL Editor. Se puede repetir sin romper nada.

create table if not exists coop.plan_skips (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references coop.members on delete cascade,
  day date not null,
  plan_item_id uuid not null references coop.plan_items on delete cascade,
  unique (plan_item_id, day)
);

grant select, insert, update, delete on coop.plan_skips to authenticated;
alter table coop.plan_skips enable row level security;
drop policy if exists family on coop.plan_skips;
create policy family on coop.plan_skips for all to authenticated using (coop.is_family()) with check (coop.is_family());

do $$ begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'coop' and tablename = 'plan_skips') then
    alter publication supabase_realtime add table coop.plan_skips;
  end if;
end $$;
