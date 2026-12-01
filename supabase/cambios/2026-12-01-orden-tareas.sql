-- Coop · orden de las tareas dentro de cada zona
-- Ejecutar una vez en Supabase > SQL Editor. Se puede repetir sin romper nada.

alter table coop.tasks add column if not exists sort int not null default 0;

-- Numera las tareas que aún no tienen orden, por zona y en orden alfabético.
-- Las que ya tienen orden no se tocan.
update coop.tasks t
set sort = n.pos
from (
  select id, row_number() over (partition by zone_id order by name) as pos
  from coop.tasks
) n
where t.id = n.id
  and not exists (select 1 from coop.tasks o where o.zone_id = t.zone_id and o.sort > 0);
