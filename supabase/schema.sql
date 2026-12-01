-- Coop · esquema de base de datos
-- Pegar entero en Supabase > SQL Editor > Run. Se puede volver a ejecutar sin romper nada.
-- Después, ejecutar supabase/seed.sql (solo la primera vez) para tener la familia y las tareas de partida.

create extension if not exists pgcrypto with schema extensions;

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
  created_at timestamptz not null default now()
);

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
  sort int not null default 0
);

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
-- Solo entra quien ha iniciado sesión con la cuenta de la familia.
do $$
declare t text;
begin
  foreach t in array array['members', 'zones', 'tasks', 'task_members', 'task_log', 'challenges',
                           'plan_items', 'challenge_log', 'rewards', 'settings', 'unlocks']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists family on %I', t);
    execute format('create policy family on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;
alter table member_pins enable row level security;  -- sin políticas: cerrada

create or replace function verify_pin(p_member uuid, p_pin text)
returns boolean language sql security definer set search_path = public, extensions as $$
  select exists (
    select 1 from member_pins
    where member_id = p_member and pin_hash = crypt(p_pin, pin_hash)
  );
$$;

-- Pone o cambia el PIN. Si ya había uno, hay que dar el anterior.
create or replace function set_pin(p_member uuid, p_new text, p_old text default null)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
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

-- ───────────── Tiempo real ─────────────
-- Para que lo que hace uno aparezca al momento en los otros móviles.
do $$
declare t text;
begin
  foreach t in array array['members', 'zones', 'tasks', 'task_members', 'task_log', 'challenges',
                           'plan_items', 'challenge_log', 'rewards', 'settings', 'unlocks']
  loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table %I', t);
    end if;
  end loop;
end $$;
