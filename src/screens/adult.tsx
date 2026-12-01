// Día a día de los adultos: ¿quién eres?, Hoy, Tareas, Ocio y Semana.
import { useState } from 'react'
import { addDays, dayMonth, longDate, mins, weekStart } from '../lib/dates.ts'
import {
  adults, byOrder, canDo, doneOn, freeTasks, groupByZone, iconOf, isDue, kidDay, kids, logOf, minutesOn,
} from '../lib/logic.ts'
import type { Member, Task } from '../lib/types.ts'
import { useStore } from '../store.tsx'
import { Avatar, btnGhost, btnPrimary, card, Chip, h2, h3, Icon, inkOn, Logo, nav, Page, PinSheet, Sheet } from '../ui.tsx'

const soft = (c: string) => `color-mix(in srgb, ${c} 45%, white)`

// ───────────── 0 · ¿Quién eres? ─────────────
export function Who() {
  const { data, day, setMe } = useStore()
  const [pinFor, setPinFor] = useState<Member | null>(null)
  const enter = (m: Member) => { setMe(m.id); nav(m.role === 'kid' ? '/peque' : '/hoy') }
  return (
    <Page className="!gap-4 !pt-8" demoNote>
      <Logo />
      <div className="flex flex-col items-center gap-0.5">
        <h1 className="m-0 font-display text-3xl font-semibold">¿Quién eres?</h1>
        <div className="text-sm font-bold text-muted">{longDate(day)}</div>
      </div>
      <div className="flex flex-col gap-3">
        {kids(data).map((m) => {
          const open = kidDay(data, m, day).unlock?.status === 'approved'
          return (
            <button key={m.id} type="button" onClick={() => enter(m)} style={{ background: soft(m.color) }}
              className="flex h-[124px] items-center gap-4 rounded-[28px] px-5 text-left">
              <Avatar m={m} size={76} strong />
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="font-display text-3xl leading-8 font-semibold tracking-[1px] uppercase">{m.name}</span>
                <span className="text-[15px] font-extrabold">{mins(minutesOn(data, day, m.id))} hoy</span>
              </span>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white">
                <Icon name={open ? 'unlock' : 'lock'} size={20} stroke={2.5} label={open ? 'Premio desbloqueado' : 'Premio bloqueado'} />
              </span>
            </button>
          )
        })}
      </div>
      <div className="flex flex-col gap-2">
        <div className="pl-1 text-[13px] font-extrabold text-muted">Adultos</div>
        <div className="grid grid-cols-2 gap-3">
          {adults(data).map((m) => (
            <button key={m.id} type="button" onClick={() => setPinFor(m)} style={{ background: soft(m.color) }}
              className="flex flex-col gap-2.5 rounded-3xl p-3.5 text-left">
              <span className="flex items-center justify-between">
                <Avatar m={m} strong />
                <span className="flex items-center gap-1 rounded-xl bg-white py-1 pr-2.5 pl-2 text-xs font-extrabold">
                  <Icon name="lock" size={12} stroke={3} />PIN
                </span>
              </span>
              <span className="flex flex-col">
                <span className="font-display text-[22px] leading-[26px] font-semibold">{m.name}</span>
                <span className="text-[13px] font-bold text-muted">{mins(minutesOn(data, day, m.id))} hoy</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="mt-auto flex items-baseline justify-between rounded-[20px] bg-ink p-4 text-white">
        <div className="font-display text-lg font-semibold">Cooperación de hoy</div>
        <div className="text-[15px] font-extrabold">{mins(minutesOn(data, day))}</div>
      </div>
      {pinFor && <PinSheet member={pinFor} onClose={() => setPinFor(null)} onOk={() => enter(pinFor)} />}
    </Page>
  )
}

// ───────────── 1 · Hoy en casa ─────────────
export function Hoy() {
  const { data, day, me, doneTask } = useStore()
  if (!me) return null
  const mine = data.tasks.filter((t) => isDue(t, day) && logOf(data, t, day)?.status === 'claimed' && logOf(data, t, day)?.member_id === me.id)
  const free = freeTasks(data, day, me.id).filter((t) => t.frequency === 'daily')
  const doneToday = doneOn(data, day).length
  const row = (t: Task) => (
    <div key={t.id} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-chip text-accent"><Icon name={iconOf(data, t)} /></div>
      <div className="min-w-0 flex-1">
        <div className="text-[15px] leading-5 font-extrabold">{t.name}</div>
        <div className="text-[13px] leading-[18px] text-muted">{t.minutes} min</div>
      </div>
      <button type="button" onClick={() => doneTask(t, me.id)} className="h-11 rounded-xl bg-accent px-3.5 text-sm font-extrabold text-white">Hecha</button>
    </div>
  )
  return (
    <Page tab="hoy">
      <header className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <div className="text-[13px] font-bold text-muted">{longDate(day)}</div>
          <h1 className="m-0 font-display text-[28px] leading-[34px] font-semibold">Hoy en casa</h1>
        </div>
        <div className="flex gap-2">
          <a href="#/config" aria-label="Configurar" className="flex size-11 items-center justify-center rounded-[14px] bg-white"><Icon name="sliders" /></a>
          <a href="#/" aria-label={`Cambiar de persona (ahora ${me.name})`} className="flex size-11 items-center justify-center"><Avatar m={me} size={44} /></a>
        </div>
      </header>
      <section className="flex items-center justify-between gap-3 rounded-[20px] bg-ink p-4 text-white">
        <div className="flex flex-col gap-0.5">
          <div className="font-display text-lg font-semibold">Cooperación de hoy</div>
          <div className="text-[13px] leading-[18px]">
            {doneToday === 0 ? 'Aún no se ha hecho nada' : `Entre todos, ${doneToday === 1 ? '1 tarea hecha' : `${doneToday} tareas hechas`}`}
          </div>
        </div>
        <div className="shrink-0 font-display text-[28px] leading-8 font-semibold">{mins(minutesOn(data, day))}</div>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className={h2}>La familia</h2>
        <div className="grid grid-cols-4 gap-2">
          {[...adults(data), ...kids(data)].map((m) => {
            const open = m.role === 'kid' && kidDay(data, m, day).unlock?.status === 'approved'
            return (
              <div key={m.id} className="flex flex-col items-center gap-1">
                <div className="relative flex size-16 items-center justify-center">
                  <Avatar m={m} />
                  {m.role === 'kid' && (
                    <span className={`absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full text-white ${open ? 'bg-accent' : 'bg-ink'}`}>
                      <Icon name={open ? 'unlock' : 'lock'} size={14} stroke={2.5} label={open ? 'Ocio desbloqueado' : 'Ocio bloqueado'} />
                    </span>
                  )}
                </div>
                <div className="text-sm leading-[18px] font-extrabold">{m.name}</div>
                <div className="text-xs leading-4 text-muted">{mins(minutesOn(data, day, m.id))} hoy</div>
              </div>
            )
          })}
        </div>
      </section>
      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <h2 className={h2}>Tareas libres</h2>
          <div className="text-[13px] font-bold text-muted">{free.length ? `Quedan ${free.length}` : 'No queda ninguna'}</div>
        </div>
        {mine.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className={h3}>Te las has pedido</h3>
            {mine.sort(byOrder).map(row)}
          </div>
        )}
        {groupByZone(data, free).map(({ zone, tasks }) => (
          <div key={zone.id} className="flex flex-col gap-2">
            <h3 className={h3}>{zone.name}</h3>
            {tasks.map(row)}
          </div>
        ))}
      </section>
    </Page>
  )
}

// ───────────── Tareas ─────────────
const FILTERS = [['daily', 'Hoy'], ['weekly', 'Semana'], ['monthly', 'Mes'], ['all', 'Todas']] as const

export function Tareas() {
  const { data, day, me, doneTask, claimTask, freeTask, upd } = useStore()
  const [ordering, setOrdering] = useState(false)
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>('daily')
  const [q, setQ] = useState('')
  const [closed, setClosed] = useState<string[]>([])
  const [sel, setSel] = useState<Task | null>(null)
  if (!me) return null

  const active = data.tasks.filter((t) => t.active)
  const inFilter = (f: string) => active.filter((t) => (f === 'all' ? true : f === 'daily' ? t.frequency === 'daily' && isDue(t, day) : t.frequency === f))
  const shown = inFilter(filter).filter((t) => t.name.toLowerCase().includes(q.trim().toLowerCase()))
  const waiting = kids(data).filter((k) => kidDay(data, k, day).unlock?.status === 'requested').length
  const selLog = sel && logOf(data, sel, day)
  const who = (id: string) => data.members.find((m) => m.id === id)
  const act = (fn: () => void) => { fn(); setSel(null) }
  // Sube o baja una tarea dentro de su zona y renumera la zona entera.
  const move = (list: Task[], i: number, dir: -1 | 1) => {
    const next = list.slice()
    ;[next[i], next[i + dir]] = [next[i + dir], next[i]]
    next.forEach((t, j) => { if (t.sort !== j + 1) upd('tasks', { id: t.id }, { sort: j + 1 }) })
  }

  if (ordering) {
    return (
      <Page tab="tareas">
        <header className="flex items-start justify-between gap-3">
          <div className="flex flex-col">
            <h1 className="m-0 font-display text-[28px] leading-[34px] font-semibold">Ordenar tareas</h1>
            <div className="text-sm font-bold text-muted">Así salen en todas las listas</div>
          </div>
          <button type="button" onClick={() => setOrdering(false)} className="min-h-11 rounded-xl bg-ink px-4 text-sm font-extrabold text-white">Listo</button>
        </header>
        {groupByZone(data, active).map(({ zone, tasks }) => (
          <section key={zone.id} className={`${card} flex flex-col px-3.5 pt-1 pb-2`}>
            <h2 className={`${h2} flex min-h-11 items-center`}>{zone.name}</h2>
            {tasks.map((t, i) => (
              <div key={t.id} className="flex min-h-12 items-center gap-2 border-t border-chip">
                <span className="w-5 text-right text-[13px] font-bold text-muted tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 text-sm font-extrabold">{t.name}</span>
                <button type="button" aria-label={`Subir ${t.name}`} disabled={i === 0} onClick={() => move(tasks, i, -1)}
                  className="flex size-11 items-center justify-center rounded-xl bg-chip disabled:opacity-30"><Icon name="next" stroke={2.5} className="-rotate-90" /></button>
                <button type="button" aria-label={`Bajar ${t.name}`} disabled={i === tasks.length - 1} onClick={() => move(tasks, i, 1)}
                  className="flex size-11 items-center justify-center rounded-xl bg-chip disabled:opacity-30"><Icon name="next" stroke={2.5} className="rotate-90" /></button>
              </div>
            ))}
          </section>
        ))}
      </Page>
    )
  }

  return (
    <Page tab="tareas">
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <h1 className="m-0 font-display text-[28px] leading-[34px] font-semibold">Tareas</h1>
          <div className="text-sm font-bold text-muted">{active.length} en casa · {inFilter('daily').length} tocan hoy</div>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {waiting > 0 && (
            <a href="#/ocio" className="flex min-h-11 items-center rounded-xl bg-soft px-3 text-[13px] font-extrabold text-accent-dark">
              {waiting === 1 ? '1 premio pendiente' : `${waiting} premios pendientes`}
            </a>
          )}
          <button type="button" onClick={() => setOrdering(true)} className="min-h-11 rounded-xl bg-white px-3.5 text-sm font-extrabold">Ordenar</button>
        </div>
      </header>
      <input type="search" placeholder="Buscar tarea" aria-label="Buscar tarea" value={q} onChange={(e) => setQ(e.target.value)}
        className="h-11 rounded-[14px] border-2 border-transparent bg-white px-3.5 text-[15px] font-bold outline-none placeholder:text-muted focus:border-ink" />
      <div className="flex flex-wrap gap-2">
        {FILTERS.map(([f, label]) => (
          <Chip key={f} on={filter === f} onClick={() => setFilter(f)}>{label} · {inFilter(f).length}</Chip>
        ))}
      </div>
      {groupByZone(data, shown).map(({ zone: z, tasks: list }) => {
        const done = list.filter((t) => isDue(t, day) && logOf(data, t, day)?.status === 'done').length
        const open = !!q || !closed.includes(z.id)
        return (
          <section key={z.id} className={`${card} flex flex-col px-3.5 ${open ? 'pt-1 pb-2' : ''}`}>
            <button type="button" aria-expanded={open} className="flex min-h-11 items-center justify-between gap-2 text-left"
              onClick={() => setClosed(open ? [...closed, z.id] : closed.filter((c) => c !== z.id))}>
              <h2 className={h2}>{z.name}</h2>
              <span className="flex items-center gap-1.5 text-[13px] font-bold text-muted">
                {done} de {list.length} hechas<Icon name="next" size={16} stroke={2.5} className={open ? 'rotate-90' : ''} />
              </span>
            </button>
            {open && list.map((t) => {
              const l = isDue(t, day) ? logOf(data, t, day) : undefined
              const m = l && who(l.member_id)
              return (
                <button key={t.id} type="button" onClick={() => setSel(t)} className="flex min-h-11 items-center gap-2.5 border-t border-chip text-left">
                  <span className="min-w-0 flex-1 text-sm font-extrabold">{t.name}</span>
                  <span className="text-[13px] text-muted tabular-nums">{t.minutes} min</span>
                  <span className="flex w-[76px] items-center justify-end gap-1.5 text-xs font-extrabold">
                    {m ? <><Avatar m={m} size={20} />{l.status === 'done' ? 'Hecha' : 'En ello'}</>
                      : isDue(t, day) ? <span className="rounded-[9px] bg-chip px-2.5 py-0.5 text-accent-dark">Libre</span>
                        : <span className="text-muted">Hoy no</span>}
                  </span>
                </button>
              )
            })}
          </section>
        )
      })}
      {!shown.length && <div className="py-6 text-center text-sm text-muted">No hay tareas aquí.</div>}
      <a href="#/tarea/nueva" className={btnGhost}><Icon name="plus" size={18} stroke={2.5} />Añadir tarea</a>

      {sel && (
        <Sheet title={sel.name} onClose={() => setSel(null)}>
          <div className="text-sm text-muted">
            {data.zones.find((z) => z.id === sel.zone_id)?.name} · {sel.minutes} min
            {selLog && ` · ${selLog.status === 'done' ? 'Hecha por' : 'Se la ha pedido'} ${who(selLog.member_id)?.name}`}
          </div>
          {!isDue(sel, day) ? <div className="text-sm font-bold">Hoy no toca.</div>
            : selLog?.status === 'done'
              ? <button type="button" className={btnGhost} onClick={() => act(() => freeTask(sel))}>Deshacer: no está hecha</button>
              : !canDo(data, sel, me.id) && !selLog
                ? <div className="text-sm font-bold">Esta tarea no está entre las tuyas.</div>
                : <>
                  <button type="button" className={btnPrimary} onClick={() => act(() => doneTask(sel, selLog?.member_id ?? me.id))}>
                    <Icon name="check" size={18} stroke={3} />{selLog && selLog.member_id !== me.id ? `Hecha por ${who(selLog.member_id)?.name}` : 'Hecha'}
                  </button>
                  {selLog
                    ? <button type="button" className={btnGhost} onClick={() => act(() => freeTask(sel))}>Dejarla libre</button>
                    : <button type="button" className={btnGhost} onClick={() => act(() => claimTask(sel, me.id))}>Me la pido</button>}
                </>}
          <a href={`#/tarea/${sel.id}`} className="flex min-h-11 items-center justify-center gap-2 text-sm font-extrabold text-ink underline">
            <Icon name="pencil" size={16} />Editar tarea
          </a>
        </Sheet>
      )}
    </Page>
  )
}

// ───────────── 3 · Ocio: dar el OK al premio ─────────────
export function Ocio() {
  const { data, day, me, approveUnlock, denyUnlock } = useStore()
  if (!me) return null
  const all = kids(data).map((k) => ({ k, d: kidDay(data, k, day), r: data.rewards.find((r) => r.member_id === k.id) }))
  const waiting = all.filter((x) => x.d.unlock?.status === 'requested')
  const open = all.filter((x) => x.d.unlock?.status === 'approved')
  const rest = all.filter((x) => !waiting.includes(x) && !open.includes(x))
  return (
    <Page tab="ocio">
      <header className="flex flex-col">
        <h1 className="m-0 font-display text-[28px] leading-[34px] font-semibold">Premios</h1>
        <div className="text-sm font-bold text-muted">
          {waiting.length === 0 ? 'Nadie espera tu OK' : waiting.length === 1 ? '1 espera tu OK' : `${waiting.length} esperan tu OK`}
        </div>
      </header>
      {waiting.map(({ k, d, r }) => (
        <section key={k.id} className={`${card} flex flex-col gap-3 p-3.5`}>
          <div className="flex items-center gap-3">
            <Avatar m={k} size={44} />
            <div className="min-w-0 flex-1">
              <div className="text-base leading-5 font-extrabold">{k.name} ha hecho sus {d.retos.length} retos</div>
              <div className="text-[13px] leading-[18px] text-muted">Premio: {d.granted} min {r?.label}</div>
            </div>
          </div>
          <div className="flex flex-col rounded-[14px] bg-bg px-3 py-1.5">
            {d.retos.map((reto, i) => (
              <div key={reto.key} className={`flex min-h-9 items-center gap-2.5 ${i ? 'border-t border-line' : ''}`}>
                <Icon name="check" size={18} stroke={3} className="text-accent" />
                <div className="flex-1 text-sm font-bold">{reto.name}</div>
                {reto.minutes && <div className="text-[13px] text-muted">{reto.minutes} min</div>}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" className={btnGhost} onClick={() => denyUnlock(d.unlock!)}>Todavía no</button>
            <button type="button" className={btnPrimary} onClick={() => approveUnlock(k.id, me.id)}><Icon name="unlock" size={18} stroke={2.5} />Desbloquear</button>
          </div>
        </section>
      ))}
      {open.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className={h2}>Desbloqueados hoy</h2>
          {open.map(({ k, d, r }) => {
            return (
              <div key={k.id} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5">
                <Avatar m={k} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] leading-5 font-extrabold">{k.name} · {d.granted} min {r?.label}</div>
                  <div className="text-[13px] leading-[18px] text-muted">
                    {d.retos.length} retos hechos · OK de {data.members.find((m) => m.id === d.unlock!.approved_by)?.name}
                  </div>
                </div>
                <Icon name="unlock" stroke={2.5} className="text-accent" label="Desbloqueado" />
              </div>
            )
          })}
        </section>
      )}
      {rest.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className={h2}>Todavía con sus retos</h2>
          {rest.map(({ k, d }) => (
            <div key={k.id} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5">
              <Avatar m={k} size={40} />
              <div className="min-w-0 flex-1">
                <div className="text-[15px] leading-5 font-extrabold">{k.name}</div>
                <div className="text-[13px] leading-[18px] text-muted">
                  {!d.retos.length ? 'Hoy no tiene retos' : d.unlock?.status === 'denied' ? 'Le has dicho que todavía no' : `${d.doneCount} de ${d.retos.length} retos hechos`}
                </div>
              </div>
              <Icon name="lock" stroke={2.5} label="Bloqueado" />
            </div>
          ))}
        </section>
      )}
    </Page>
  )
}

// ───────────── 4 · Balance semanal ─────────────
export function Semana() {
  const { data, day } = useStore()
  const start = weekStart(day)
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const per = [...adults(data), ...kids(data)]
    .map((m) => ({ m, min: days.reduce((s, d) => s + minutesOn(data, d, m.id), 0) }))
    .sort((a, b) => b.min - a.min)
  const total = per.reduce((s, p) => s + p.min, 0)
  const max = Math.max(1, ...per.map((p) => p.min))
  return (
    <Page tab="semana">
      <header className="flex flex-col">
        <h1 className="m-0 font-display text-[28px] leading-[34px] font-semibold">Semana</h1>
        <div className="text-sm font-bold text-muted">Del {dayMonth(start)} al {dayMonth(days[6])} · {mins(total)} entre todos</div>
      </header>
      <section className={`${card} flex flex-col gap-3.5 p-4`}>
        <h2 className={h2}>Quién ha hecho cuánto</h2>
        {per.map(({ m, min }) => (
          <div key={m.id} className="flex items-center gap-3">
            <Avatar m={m} size={40} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex justify-between text-sm font-extrabold">
                <span>{m.name}</span>
                <span className="text-[13px] font-bold text-muted">{mins(min)} · {total ? Math.round((min / total) * 100) : 0} %</span>
              </div>
              <div className="h-3 rounded-full bg-chip">
                <div className="h-3 rounded-full" style={{ width: `${(min / max) * 100}%`, background: inkOn(m.accent) === '#FFFFFF' ? m.accent : m.color, minWidth: min ? 12 : 0 }} />
              </div>
            </div>
          </div>
        ))}
      </section>
      <section className={`${card} flex flex-col gap-3.5 p-4`}>
        <h2 className={h2}>Ocio ganado</h2>
        {kids(data).map((k) => {
          const us = data.unlocks.filter((u) => u.member_id === k.id && u.status === 'approved' && days.includes(u.day))
          const earned = us.reduce((s, u) => s + kidDay(data, k, u.day).granted, 0)
          const daysSoFar = days.filter((d) => d <= day).length
          return (
            <div key={k.id} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm font-extrabold">
                <span>{k.name}</span>
                <span className="text-[13px] font-bold text-muted">
                  {us.length ? `${mins(earned)} · ${us.length} de ${daysSoFar} días` : 'Aún nada esta semana'}
                </span>
              </div>
              <div className="h-3 rounded-full bg-chip">
                <div className="h-3 rounded-full bg-accent" style={{ width: `${(us.length / daysSoFar) * 100}%` }} />
              </div>
            </div>
          )
        })}
      </section>
    </Page>
  )
}
