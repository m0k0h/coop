-- Coop · esquema de base de datos
-- Pegar entero en Supabase > SQL Editor > Run. Se puede volver a ejecutar sin romper nada.
-- Después, ejecutar supabase/seed.sql (solo la primera vez) para tener la familia y las tareas de partida.
--
-- Todo vive en el esquema «coop», aparte de «public»: así el proyecto de Supabase se puede
-- compartir con otras apps sin que se mezclen las tablas. Dos cosas a mano tras ejecutarlo:
--   1. Settings > API > Exposed schemas: añadir «coop».
--   2. Dar paso a la cuenta de la familia (ver el final de este archivo).

create extension if not exists pgcrypto with schema extensions;
create schema if not exists coop;
set search_path to coop, extensions;

-- ───────────── Quién entra ─────────────
-- Los usuarios son de todo el proyecto, así que no basta con tener sesión:
-- solo entran en Coop las cuentas apuntadas aquí.
create table if not exists allowed_users (
  user_id uuid primary key
);
alter table allowed_users enable row level security;  -- sin políticas: cerrada

create or replace function is_family()
returns boolean language sql stable security definer set search_path = coop as $$
  select exists (select 1 from allowed_users where user_id = auth.uid());
$$;

-- ───────────── Familia ─────────────
create table if not exists members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null check (role in ('adult', 'kid')),
  -- 'simple' es la vista de Lain: mayúsculas, pocas palabras, iconos.
  view text not null default 'normal' check (view in ('normal', 'simple')),
  color text not null,   -- tono suave del avatar
  accent text not null,  -- tono fuerte (tarjeta de «¿Quién eres?»)
  sort int not null default 0,
  has_pin boolean not null default false
);

-- Los PIN van aparte y sin políticas: nadie puede leerlos desde la app,
-- solo comprobarlos con verify_pin().
create table if not exists member_pins (
  member_id uuid primary key references members on delete cascade,
  pin_hash text not null
);

-- ───────────── Tareas de casa ─────────────
create table if not exists zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  icon text not null default 'home',
  sort int not null default 0
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  zone_id uuid not null references zones,
  minutes int not null default 10 check (minutes > 0),
  icon text,
  frequency text not null default 'daily' check (frequency in ('daily', 'weekly', 'monthly')),
  -- Solo para las diarias: 1 = lunes … 7 = domingo.
  weekdays smallint[] not null default '{1,2,3,4,5,6,7}',
  active boolean not null default true,  -- «Eliminar tarea» la apaga, para no perder el historial
  sort int not null default 0,          -- orden dentro de su zona
  created_at timestamptz not null default now()
);

-- Para bases de datos creadas antes de que hubiera orden.
alter table tasks add column if not exists sort int not null default 0;

-- Quién puede hacer cada tarea.
create table if not exists task_members (
  task_id uuid not null references tasks on delete cascade,
  member_id uuid not null references members on delete cascade,
  primary key (task_id, member_id)
);

-- Una fila por tarea y periodo: quién se la ha pedido o quién la ha hecho.
-- period_start = el día (diarias), el lunes (semanales) o el día 1 (mensuales).
create table if not exists task_log (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references tasks on delete cascade,
  member_id uuid not null references members on delete cascade,
  period_start date not null,
  day date not null,
  status text not null check (status in ('claimed', 'done')),
  minutes int not null,  -- los minutos que valía la tarea ese día
  created_at timestamptz not null default now(),
  done_at timestamptz,
  unique (task_id, period_start)
);
create index if not exists task_log_day on task_log (day);

-- ───────────── Retos de los peques ─────────────
-- Retos personales que no son tareas de casa: leer, deberes…
create table if not exists challenges (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  icon text not null default 'star',
  sort int not null default 0,
  minor boolean not null default false  -- va dentro de «Antes de jugar»
);
alter table challenges add column if not exists minor boolean not null default false;
-- Borrar un reto lo retira: el historial (challenge_log) se conserva.
alter table challenges add column if not exists active boolean not null default true;

-- El calendario: qué tiene que hacer cada peque cada día de la semana.
--   challenge → un reto personal            (challenge_id)
--   task      → una tarea de casa concreta  (task_id)
--   any_task  → «count» tareas de casa, las que elija
--   activity  → una extraescolar, solo informativa (label)
create table if not exists plan_items (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members on delete cascade,
  weekday smallint not null check (weekday between 1 and 7),
  kind text not null check (kind in ('challenge', 'task', 'any_task', 'activity')),
  challenge_id uuid references challenges on delete cascade,
  task_id uuid references tasks on delete cascade,
  count int not null default 1,
  label text,
  sort int not null default 0
);

-- Retocar un día: un adulto quita un reto del calendario solo ese día («hoy llegamos tarde»).
create table if not exists plan_skips (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members on delete cascade,
  day date not null,
  plan_item_id uuid not null references plan_items on delete cascade,
  unique (plan_item_id, day)
);

create table if not exists challenge_log (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members on delete cascade,
  challenge_id uuid not null references challenges on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  unique (member_id, challenge_id, day)
);

-- ───────────── Premios y ocio ─────────────
create table if not exists rewards (
  member_id uuid primary key references members on delete cascade,
  label text not null,               -- «60 min de ocio», «30 min de dibujos»
  minutes int not null default 30,   -- premio del día
  extra boolean not null default false,  -- ¿las tareas de más suman sus minutos?
  cap_minutes int not null default 90    -- tope diario cuando suman
);

-- Ajustes de la casa (una sola fila).
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  house_reward text not null default 'Peli en familia'
);

-- El premio de un peque un día: lo pide, un adulto da el OK y corre el contador.
create table if not exists unlocks (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members on delete cascade,
  day date not null,
  status text not null check (status in ('requested', 'approved', 'denied')),
  requested_at timestamptz not null default now(),
  approved_by uuid references members,
  approved_at timestamptz,
  used_seconds int not null default 0,
  running_since timestamptz,  -- con valor = el contador está en marcha
  unique (member_id, day)
);

-- ───────────── Seguridad ─────────────
-- Solo entra quien ha iniciado sesión con una cuenta de la familia.
grant usage on schema coop to authenticated;
grant select, insert, update, delete on all tables in schema coop to authenticated;
revoke all on allowed_users, member_pins from authenticated, anon;
do $$
declare t text;
begin
  foreach t in array array['members', 'zones', 'tasks', 'task_members', 'task_log', 'challenges',
                           'plan_items', 'plan_skips', 'challenge_log', 'rewards', 'settings', 'unlocks']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists family on %I', t);
    execute format('create policy family on %I for all to authenticated using (coop.is_family()) with check (coop.is_family())', t);
  end loop;
end $$;
alter table member_pins enable row level security;  -- sin políticas: cerrada

create or replace function verify_pin(p_member uuid, p_pin text)
returns boolean language sql security definer set search_path = coop, extensions as $$
  select is_family() and exists (
    select 1 from member_pins
    where member_id = p_member and pin_hash = crypt(p_pin, pin_hash)
  );
$$;

-- Pone o cambia el PIN. Si ya había uno, hay que dar el anterior.
create or replace function set_pin(p_member uuid, p_new text, p_old text default null)
returns boolean language plpgsql security definer set search_path = coop, extensions as $$
begin
  if not is_family() then
    return false;
  end if;
  if p_new !~ '^[0-9]{4}$' then
    return false;
  end if;
  if exists (select 1 from member_pins where member_id = p_member)
     and not verify_pin(p_member, coalesce(p_old, '')) then
    return false;
  end if;
  insert into member_pins (member_id, pin_hash)
  values (p_member, crypt(p_new, gen_salt('bf')))
  on conflict (member_id) do update set pin_hash = excluded.pin_hash;
  update members set has_pin = true where id = p_member;
  return true;
end $$;

revoke execute on function verify_pin(uuid, text) from public, anon;
revoke execute on function set_pin(uuid, text, text) from public, anon;
grant execute on function verify_pin(uuid, text) to authenticated;
grant execute on function set_pin(uuid, text, text) to authenticated;
revoke execute on function is_family() from public, anon;
grant execute on function is_family() to authenticated;

-- ───────────── Tiempo real ─────────────
-- Para que lo que hace uno aparezca al momento en los otros móviles.
do $$
declare t text;
begin
  foreach t in array array['members', 'zones', 'tasks', 'task_members', 'task_log', 'challenges',
                           'plan_items', 'plan_skips', 'challenge_log', 'rewards', 'settings', 'unlocks']
  loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'coop' and tablename = t) then
      execute format('alter publication supabase_realtime add table coop.%I', t);
    end if;
  end loop;
end $$;

-- ───────────── Dar paso a la cuenta de la familia ─────────────
-- Ejecutar una vez, cambiando el correo por el de la cuenta con la que se entra:
--
--   insert into coop.allowed_users
--   select id from auth.users where email = 'tu-correo@ejemplo.com'
--   on conflict do nothing;
