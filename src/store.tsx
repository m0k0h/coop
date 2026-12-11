import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { backend } from './lib/backend.ts'
import { addDays, monthStart, today, weekStart } from './lib/dates.ts'
import { logOf, periodStart } from './lib/logic.ts'
import type { Data, Member, Problem, Row, Table, Task, Unlock } from './lib/types.ts'
import { problem, ProblemText } from './ui.tsx'

type Match = Record<string, string | number>
type Store = {
  data: Data
  day: string
  me: Member | null
  setMe(id: string | null): void
  error: Problem | null
  // Cambios genéricos: se ven al momento y se guardan por detrás.
  ins<T extends Table>(table: T, row: Row<T>): void
  upd<T extends Table>(table: T, match: Match, patch: Partial<Row<T>>): void
  del(table: Table, match: Match): void
  // Tareas
  claimTask(t: Task, memberId: string): void
  doneTask(t: Task, memberId: string): void
  freeTask(t: Task): void
  toggleChallenge(memberId: string, challengeId: string): void
  // Premios
  requestUnlock(memberId: string): void
  approveUnlock(memberId: string, adultId: string): void
  denyUnlock(u: Unlock): void
  reload(): Promise<void>
}

const Ctx = createContext<Store | null>(null)
export const useStore = () => useContext(Ctx)!
// randomUUID solo existe en https o localhost; abriendo por IP en la red de casa (http) no está.
export const newId = (): string => {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

const matches = (row: object, match: Match) =>
  Object.entries(match).every(([k, v]) => (row as Record<string, unknown>)[k] === v)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data | null>(null)
  const [day, setDay] = useState(today())
  const [meId, setMeId] = useState<string | null>(null)
  const [error, setError] = useState<Problem | null>(null)
  const dataRef = useRef<Data | null>(null)
  const queue = useRef<Promise<void>>(Promise.resolve())
  dataRef.current = data

  const reload = useCallback(async () => {
    const d = today()
    // Hace falta la semana entera (balance) y el mes (tareas mensuales).
    const since = [addDays(weekStart(d), 0), monthStart(d)].sort()[0]
    try {
      setData(await backend.load(since))
      setError(null)
    } catch (e) {
      setError(problem('No se han podido cargar los datos.', e))
    }
  }, [])

  useEffect(() => {
    reload()
    let timer: number | undefined
    const off = backend.subscribe(() => {
      clearTimeout(timer)
      timer = window.setTimeout(reload, 250)
    })
    // Al volver a la app o al cambiar de día, se refresca.
    const tick = () => {
      if (today() !== day) setDay(today())
      if (document.visibilityState === 'visible') reload()
    }
    document.addEventListener('visibilitychange', tick)
    const iv = window.setInterval(() => today() !== day && setDay(today()), 30_000)
    return () => { off(); clearTimeout(timer); clearInterval(iv); document.removeEventListener('visibilitychange', tick) }
  }, [reload, day])

  const store = useMemo<Store | null>(() => {
    if (!data) return null
    const run = (local: (d: Data) => Data, remote: () => Promise<void>) => {
      setData((d) => d && local(d))
      // Se guardan en fila, en el orden en que se hacen: así un reto nuevo existe
      // antes de ponerlo en el calendario (si no, la base de datos lo rechaza).
      queue.current = queue.current.then(remote).catch((e: Error) => {
        setError(problem('No se ha podido guardar el último cambio.', e))
        reload()
      })
    }
    const ins: Store['ins'] = (table, row) =>
      run((d) => ({ ...d, [table]: [...d[table], row] }), () => backend.insert(table, row))
    const upd: Store['upd'] = (table, match, patch) =>
      run((d) => ({ ...d, [table]: d[table].map((r) => (matches(r, match) ? { ...r, ...patch } : r)) }),
        () => backend.update(table, match, patch))
    const del: Store['del'] = (table, match) =>
      run((d) => ({ ...d, [table]: d[table].filter((r) => !matches(r, match)) }), () => backend.remove(table, match))

    const setLog = (t: Task, memberId: string, status: 'claimed' | 'done') => {
      const done_at = status === 'done' ? new Date().toISOString() : null
      const existing = logOf(dataRef.current ?? data, t, day)
      if (existing) upd('task_log', { id: existing.id }, { member_id: memberId, status, day, minutes: t.minutes, done_at })
      else ins('task_log', { id: newId(), task_id: t.id, member_id: memberId, period_start: periodStart(t, day), day, status, minutes: t.minutes, done_at })
    }
    const unlockOf = (memberId: string) =>
      (dataRef.current ?? data).unlocks.find((u) => u.member_id === memberId && u.day === day)

    return {
      data, day, error, reload, ins, upd, del,
      me: data.members.find((m) => m.id === meId) ?? null,
      setMe: setMeId,
      claimTask: (t, m) => setLog(t, m, 'claimed'),
      doneTask: (t, m) => setLog(t, m, 'done'),
      freeTask: (t) => {
        const l = logOf(dataRef.current ?? data, t, day)
        if (l) del('task_log', { id: l.id })
      },
      toggleChallenge(member_id, challenge_id) {
        const l = data.challenge_log.find((l) => l.member_id === member_id && l.challenge_id === challenge_id && l.day === day)
        if (l) del('challenge_log', { id: l.id })
        else ins('challenge_log', { id: newId(), member_id, challenge_id, day })
      },
      requestUnlock(member_id) {
        const u = unlockOf(member_id)
        if (u?.status === 'denied') upd('unlocks', { id: u.id }, { status: 'requested' })
        else if (!u)
          ins('unlocks', { id: newId(), member_id, day, status: 'requested', approved_by: null, approved_at: null, used_seconds: 0, running_since: null })
      },
      approveUnlock(member_id, adultId) {
        const patch = { status: 'approved' as const, approved_by: adultId, approved_at: new Date().toISOString() }
        const u = unlockOf(member_id)
        if (u) upd('unlocks', { id: u.id }, patch)
        else ins('unlocks', { id: newId(), member_id, day, used_seconds: 0, running_since: null, ...patch })
      },
      denyUnlock: (u) => upd('unlocks', { id: u.id }, { status: 'denied' }),
    }
  }, [data, day, meId, error, reload])

  if (!store) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-8 text-center text-muted">
        {error ? <ProblemText p={error} /> : 'Cargando…'}
      </div>
    )
  }
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}
