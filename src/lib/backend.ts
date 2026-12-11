// Dónde viven los datos: Supabase si está configurado; si no, modo demo en este navegador.
import { createClient } from '@supabase/supabase-js'
import { seed } from './seed.ts'
import { LOG_TABLES, TABLES, type Data, type Row, type Table, type TaskLog } from './types.ts'

type Match = Record<string, string | number>
// Tablas que llegaron más tarde: si su cambio no está ejecutado, se cargan vacías en vez de fallar.
const OPTIONAL_TABLES: Table[] = ['plan_skips']

export interface Backend {
  demo: boolean
  hasSession(): Promise<boolean>
  signIn(email: string, password: string): Promise<string | null>
  signOut(): Promise<void>
  // Lo que tiene historial se carga solo desde el día «since».
  load(since: string): Promise<Data>
  insert<T extends Table>(table: T, row: Row<T>): Promise<void>
  update<T extends Table>(table: T, match: Match, patch: Partial<Row<T>>): Promise<void>
  remove(table: Table, match: Match): Promise<void>
  // Las últimas veces que se hizo una tarea, de la más reciente a la más antigua.
  history(taskId: string, limit: number): Promise<TaskLog[]>
  verifyPin(memberId: string, pin: string): Promise<boolean>
  setPin(memberId: string, pin: string, old?: string): Promise<boolean>
  subscribe(onChange: () => void): () => void
}

// Sin espacios ni comillas que se cuelen al pegar los valores en los secretos.
const env = (v: unknown) => (typeof v === 'string' ? v.trim().replace(/^["']|["']$/g, '') : '') || undefined
// De la URL solo vale el dominio: si se pega con un trozo detrás (p. ej. «/rest/v1/»),
// Supabase responde «Invalid path specified in request URL».
const origin = (v?: string) => {
  try {
    return v ? new URL(v).origin : undefined
  } catch {
    return v
  }
}
const url = origin(env(import.meta.env.VITE_SUPABASE_URL))
const key = env(import.meta.env.VITE_SUPABASE_ANON_KEY)

function supabaseBackend(url: string, key: string): Backend {
  // Coop tiene su propio esquema, para poder compartir el proyecto de Supabase con otras apps.
  const sb = createClient(url, key, { db: { schema: 'coop' } })
  const check = <R extends { error: { message: string } | null }>(r: R) => {
    if (r.error) throw new Error(r.error.message)
    return r
  }
  return {
    demo: false,
    hasSession: async () => !!(await sb.auth.getSession()).data.session,
    async signIn(email, password) {
      try {
        return (await sb.auth.signInWithPassword({ email, password })).error?.message ?? null
      } catch (e) {
        return (e as Error).message
      }
    },
    signOut: async () => void (await sb.auth.signOut()),
    async load(since) {
      const out = {} as Record<Table, unknown[]>
      await Promise.all(TABLES.map(async (t) => {
        let q = sb.from(t).select('*')
        if (LOG_TABLES.includes(t)) q = q.gte('day', since)
        const r = await q
        // Una tabla nueva cuyo cambio aún no se ha ejecutado en Supabase no tumba la app: llega vacía.
        if (r.error && OPTIONAL_TABLES.includes(t)) {
          console.warn(`Coop: falta la tabla ${t} en Supabase (${r.error.message}). Ejecuta su cambio en supabase/cambios/.`)
          out[t] = []
        } else out[t] = check(r).data ?? []
      }))
      return out as Data
    },
    insert: async (table, row) => void check(await sb.from(table).insert(row as never)),
    update: async (table, match, patch) => void check(await sb.from(table).update(patch as never).match(match)),
    remove: async (table, match) => void check(await sb.from(table).delete().match(match)),
    history: async (taskId, limit) =>
      (check(await sb.from('task_log').select('*').eq('task_id', taskId).eq('status', 'done')
        .order('day', { ascending: false }).order('done_at', { ascending: false }).limit(limit)).data ?? []) as TaskLog[],
    verifyPin: async (p_member, p_pin) => !!check(await sb.rpc('verify_pin', { p_member, p_pin })).data,
    setPin: async (p_member, p_new, p_old) => !!check(await sb.rpc('set_pin', { p_member, p_new, p_old: p_old ?? null })).data,
    subscribe(onChange) {
      const ch = sb.channel('coop').on('postgres_changes', { event: '*', schema: 'coop' }, onChange).subscribe()
      return () => void sb.removeChannel(ch)
    },
  }
}

// Modo demo: todo se guarda en este navegador. Para probar la app sin base de datos.
function demoBackend(): Backend {
  const KEY = 'coop-demo'
  type Store = { data: Data; pins: Record<string, string> }
  const read = (): Store => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) {
        const saved: Store = JSON.parse(raw)
        // Tablas que llegaron después de guardar la demo: empiezan vacías.
        for (const t of TABLES) saved.data[t] ??= [] as never
        return saved
      }
    } catch { /* sin almacenamiento: se empieza de cero */ }
    return { data: seed(), pins: {} }
  }
  const store = read()
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(store)) } catch { /* no pasa nada */ }
  }
  const matches = (row: object, match: Match) =>
    Object.entries(match).every(([k, v]) => (row as Record<string, unknown>)[k] === v)
  const rows = (t: Table) => store.data[t] as object[]
  return {
    demo: true,
    hasSession: async () => true,
    signIn: async () => null,
    signOut: async () => {},
    load: async () => structuredClone(store.data),
    async insert(table, row) { rows(table).push(structuredClone(row)); save() },
    async update(table, match, patch) {
      for (const r of rows(table)) if (matches(r, match)) Object.assign(r, patch)
      save()
    },
    async remove(table, match) {
      (store.data as Record<Table, object[]>)[table] = rows(table).filter((r) => !matches(r, match))
      save()
    },
    history: async (taskId, limit) =>
      store.data.task_log.filter((l) => l.task_id === taskId && l.status === 'done')
        .sort((a, b) => b.day.localeCompare(a.day) || (b.done_at ?? '').localeCompare(a.done_at ?? '')).slice(0, limit),
    verifyPin: async (id, pin) => store.pins[id] === pin,
    async setPin(id, pin, old) {
      if (store.pins[id] && store.pins[id] !== old) return false
      store.pins[id] = pin
      for (const m of store.data.members) if (m.id === id) m.has_pin = true
      save()
      return true
    },
    subscribe: () => () => {},
  }
}

export const backend: Backend = url && key ? supabaseBackend(url, key) : demoBackend()
