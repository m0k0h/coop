// Genera supabase/seed.sql a partir de src/lib/seed.ts:  npm run seed
import { writeFileSync } from 'node:fs'
import { seed } from '../src/lib/seed.ts'
import { TABLES } from '../src/lib/types.ts'

const lit = (v: unknown): string => {
  if (v === null || v === undefined) return 'null'
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  if (Array.isArray(v)) return `'{${v.join(',')}}'`
  return `'${String(v).replace(/'/g, "''")}'`
}

const data = seed()
let sql = `-- Coop · datos de partida (generado con «npm run seed» desde src/lib/seed.ts)
-- Ejecutar UNA vez, después de schema.sql. Si ya hay familia creada, no hace nada.
do $$ begin
if exists (select 1 from coop.members) then
  raise notice 'Ya hay datos: no se toca nada.';
  return;
end if;
`
for (const t of TABLES) {
  const rows = data[t] as Record<string, unknown>[]
  if (!rows.length) continue
  const cols = Object.keys(rows[0])
  sql += `\ninsert into coop.${t} (${cols.join(', ')}) values\n`
  sql += rows.map((r) => `  (${cols.map((c) => lit(r[c])).join(', ')})`).join(',\n') + ';\n'
}
sql += 'end $$;\n'
writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql)
console.log('supabase/seed.sql listo')
