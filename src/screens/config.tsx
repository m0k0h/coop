// Configuración (solo adultos): tareas, tiempos, calendario de retos y premios.
import { useState, type ReactNode } from 'react'
import { backend } from '../lib/backend.ts'
import { WEEKDAYS, WEEKDAYS_LETTER, WEEKDAYS_SHORT, weekday } from '../lib/dates.ts'
import { canDo, kids } from '../lib/logic.ts'
import type { Frequency, PlanItem } from '../lib/types.ts'
import { newId, useStore } from '../store.tsx'
import type { Problem } from '../lib/types.ts'
import { problem, ProblemText } from '../ui.tsx'
import { Avatar, BackHeader, btnGhost, btnPrimary, card, Chip, h2, Icon, nav, Page, Sheet, Stepper } from '../ui.tsx'

const input = 'h-12 w-full rounded-[14px] border-2 border-line bg-white px-3.5 text-base font-bold outline-none focus:border-ink'
const zonesSorted = <T extends { sort: number }>(z: T[]) => z.slice().sort((a, b) => a.sort - b.sort)

// ───────────── Config 1 · Menú ─────────────
export function Config() {
  const { data, me, setMe } = useStore()
  const [pin, setPin] = useState(false)
  const active = data.tasks.filter((t) => t.active).length
  const kidNames = kids(data).map((k) => k.name).join(' y ')
  const items: [string, string, string, string][] = [
    ['/tareas', 'list', 'Tareas', `${active} tareas en ${data.zones.length} zonas. Añadir, editar y quién puede hacerlas.`],
    ['/config/tiempos', 'clock', 'Tiempos', 'Los minutos estimados de cada tarea, que son los que suman.'],
    ['/config/calendario', 'calendar', 'Calendario', `Los retos de ${kidNames} para cada día, con sus extraescolares.`],
    ['/config/premios', 'gift', 'Premios', 'Qué desbloquea cada uno y el premio de la casa.'],
  ]
  return (
    <Page>
      <BackHeader to="/hoy" title="Configurar" sub="Solo adultos, con PIN" />
      {items.map(([to, icon, title, sub]) => (
        <a key={to} href={`#${to}`} className={`${card} flex items-center gap-3.5 p-4`}>
          <span className="flex size-[52px] shrink-0 items-center justify-center rounded-2xl bg-chip text-accent"><Icon name={icon} size={26} /></span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-display text-xl leading-[26px] font-semibold">{title}</span>
            <span className="text-[13px] leading-[18px] text-muted">{sub}</span>
          </span>
          <Icon name="next" size={20} stroke={2.5} className="text-muted" />
        </a>
      ))}
      <div className="mt-auto flex flex-col gap-2">
        <button type="button" className={btnGhost} onClick={() => setPin(true)}>Cambiar mi PIN</button>
        {!backend.demo && (
          <button type="button" className="min-h-11 text-sm font-extrabold underline"
            onClick={async () => { await backend.signOut(); setMe(null); window.location.reload() }}>
            Cerrar la sesión de la familia en este móvil
          </button>
        )}
      </div>
      {pin && me && <ChangePin memberId={me.id} onClose={() => setPin(false)} />}
    </Page>
  )
}

function ChangePin({ memberId, onClose }: { memberId: string; onClose(): void }) {
  const [old, setOld] = useState('')
  const [next, setNext] = useState('')
  const [msg, setMsg] = useState<Problem | null>(null)
  const save = async () => {
    if (!/^\d{4}$/.test(next)) return setMsg(problem('El PIN nuevo tiene que tener 4 cifras.'))
    try {
      if (await backend.setPin(memberId, next, old)) onClose()
      else setMsg(problem('El PIN actual no es ese.'))
    } catch (e) {
      setMsg(problem('No se ha podido cambiar el PIN.', e))
    }
  }
  return (
    <Sheet title="Cambiar mi PIN" onClose={onClose}>
      <label className="flex flex-col gap-1.5 text-sm font-extrabold">PIN actual
        <input className={input} type="password" inputMode="numeric" maxLength={4} autoComplete="off" value={old} onChange={(e) => setOld(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-extrabold">PIN nuevo
        <input className={input} type="password" inputMode="numeric" maxLength={4} autoComplete="off" value={next} onChange={(e) => setNext(e.target.value)} />
      </label>
      {msg && <div role="alert" className="text-sm font-bold text-accent-dark"><ProblemText p={msg} /></div>}
      <button type="button" className={btnPrimary} onClick={save}>Guardar</button>
    </Sheet>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div>
        <div className="text-sm font-extrabold">{label}</div>
        {hint && <div className="text-[13px] text-muted">{hint}</div>}
      </div>
      {children}
    </div>
  )
}

// ───────────── Config 3 · Editar tarea ─────────────
export function TaskEdit({ id }: { id: string }) {
  const { data, ins, upd, del } = useStore()
  const orig = data.tasks.find((t) => t.id === id)
  const [name, setName] = useState(orig?.name ?? '')
  const [zone, setZone] = useState(orig?.zone_id ?? zonesSorted(data.zones)[0]?.id ?? '')
  const [minutes, setMinutes] = useState(orig?.minutes ?? 10)
  const [freq, setFreq] = useState<Frequency>(orig?.frequency ?? 'daily')
  const [days, setDays] = useState<number[]>(orig?.weekdays ?? [1, 2, 3, 4, 5, 6, 7])
  const [who, setWho] = useState<string[]>(
    orig ? data.members.filter((m) => canDo(data, orig, m.id)).map((m) => m.id) : data.members.map((m) => m.id))
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const ok = name.trim() && zone && who.length && (freq !== 'daily' || days.length)

  const save = () => {
    const row = { name: name.trim(), zone_id: zone, minutes, frequency: freq, weekdays: days.slice().sort() }
    const tid = orig?.id ?? newId()
    if (orig) upd('tasks', { id: tid }, row)
    else ins('tasks', { id: tid, icon: null, active: true, ...row })
    for (const m of data.members) {
      const had = !!orig && canDo(data, orig, m.id)
      if (who.includes(m.id) && !had) ins('task_members', { task_id: tid, member_id: m.id })
      if (!who.includes(m.id) && had) del('task_members', { task_id: tid, member_id: m.id })
    }
    nav('/tareas')
  }
  return (
    <Page>
      <BackHeader to="/tareas" title={orig ? 'Editar tarea' : 'Nueva tarea'} />
      <label className="flex flex-col gap-2 text-sm font-extrabold">Nombre
        <input className={input} type="text" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <Field label="Zona">
        <div className="flex flex-wrap gap-2">
          {zonesSorted(data.zones).map((z) => <Chip key={z.id} on={zone === z.id} onClick={() => setZone(z.id)}>{z.name}</Chip>)}
        </div>
      </Field>
      <div className={`${card} flex items-center justify-between gap-3 p-3.5`}>
        <div>
          <div className="text-sm font-extrabold">Tiempo estimado</div>
          <div className="text-[13px] text-muted">Lo que suma al hacerla</div>
        </div>
        <Stepper value={minutes} onChange={setMinutes} label="tiempo" />
      </div>
      <Field label="Cuándo toca">
        <div className="flex flex-wrap gap-2">
          {([['daily', 'Cada día'], ['weekly', 'Cada semana'], ['monthly', 'Cada mes']] as const).map(([f, l]) => (
            <Chip key={f} on={freq === f} onClick={() => setFreq(f)}>{l}</Chip>
          ))}
        </div>
        {freq === 'daily' && (
          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAYS_LETTER.map((l, i) => (
              <Chip key={i} on={days.includes(i + 1)} label={WEEKDAYS[i]} onClick={() => setDays(toggle(days, i + 1))}>{l}</Chip>
            ))}
          </div>
        )}
      </Field>
      <Field label="Quién puede hacerla">
        <div className="flex flex-wrap gap-2">
          {data.members.slice().sort((a, b) => a.sort - b.sort).map((m) => (
            <Chip key={m.id} on={who.includes(m.id)} onClick={() => setWho(toggle(who, m.id))}>{m.name}</Chip>
          ))}
        </div>
      </Field>
      <div className="mt-auto flex flex-col gap-2 pt-2">
        <button type="button" className={btnPrimary} disabled={!ok} onClick={save}>Guardar</button>
        {orig && (
          <button type="button" className="min-h-11 text-sm font-extrabold text-accent-dark underline"
            onClick={() => { if (confirm(`¿Eliminar «${orig.name}»? Lo ya hecho se conserva en el balance.`)) { upd('tasks', { id: orig.id }, { active: false }); nav('/tareas') } }}>
            Eliminar tarea
          </button>
        )}
      </div>
    </Page>
  )
}

// ───────────── Config 4 · Tiempos ─────────────
export function Times() {
  const { data, upd } = useStore()
  return (
    <Page>
      <BackHeader to="/config" title="Tiempos" sub="Minutos estimados de cada tarea" />
      {zonesSorted(data.zones).map((z) => {
        const list = data.tasks.filter((t) => t.active && t.zone_id === z.id)
        if (!list.length) return null
        return (
          <section key={z.id} className={`${card} flex flex-col px-3.5 pt-1 pb-2`}>
            <div className="flex min-h-11 items-center justify-between">
              <h2 className={h2}>{z.name}</h2>
              <div className="text-[13px] font-bold text-muted">{list.reduce((s, t) => s + t.minutes, 0)} min en total</div>
            </div>
            {list.map((t) => (
              <div key={t.id} className="flex min-h-14 items-center gap-2 border-t border-chip">
                <div className="min-w-0 flex-1 text-sm font-extrabold">{t.name}</div>
                <Stepper value={t.minutes} onChange={(minutes) => upd('tasks', { id: t.id }, { minutes })} label={`tiempo para ${t.name.toLowerCase()}`} />
              </div>
            ))}
          </section>
        )
      })}
      <div className="text-center text-[13px] text-muted">Lo que ya está hecho conserva los minutos que valía.</div>
    </Page>
  )
}

// ───────────── Config 5 · Calendario ─────────────
export function Plan() {
  const { data, day, ins, upd, del } = useStore()
  const ks = kids(data)
  const [kidId, setKidId] = useState(ks[0]?.id)
  const [editing, setEditing] = useState<number | null>(null)
  const [newReto, setNewReto] = useState('')
  const kid = ks.find((k) => k.id === kidId)
  if (!kid) return <Page><BackHeader to="/config" title="Calendario" /></Page>

  const itemsOf = (member: string, wd: number) =>
    data.plan_items.filter((p) => p.member_id === member && p.weekday === wd).sort((a, b) => a.sort - b.sort)
  const label = (p: PlanItem) =>
    p.kind === 'activity' ? (p.label ?? 'Extraescolar')
      : p.kind === 'challenge' ? data.challenges.find((c) => c.id === p.challenge_id)?.name
        : p.kind === 'task' ? data.tasks.find((t) => t.id === p.task_id)?.name
          : p.count === 1 ? 'Tarea casa' : `${p.count} tareas casa`
  const add = (wd: number, p: Partial<PlanItem> & { kind: PlanItem['kind'] }) =>
    ins('plan_items', { id: newId(), member_id: kid.id, weekday: wd, challenge_id: null, task_id: null, count: 1, label: null, sort: Date.now() % 1e9, ...p })
  const others = ks.filter((k) => k.id !== kid.id)
  const copyTo = (otherId: string, name: string) => {
    if (!confirm(`¿Copiar el plan de ${kid.name} a ${name}? Se sustituye el suyo.`)) return
    del('plan_items', { member_id: otherId })
    data.plan_items.filter((p) => p.member_id === kid.id).forEach((p) => ins('plan_items', { ...p, id: newId(), member_id: otherId }))
  }

  const cur = editing ? itemsOf(kid.id, editing) : []
  const activity = cur.find((p) => p.kind === 'activity')
  const any = cur.find((p) => p.kind === 'any_task')
  const kidTasks = data.tasks.filter((t) => t.active && t.frequency === 'daily' && canDo(data, t, kid.id))

  return (
    <Page>
      <BackHeader to="/config" title={`Plan de ${kid.name}`} sub="Retos para desbloquear, día a día" />
      <div className="flex gap-2">
        {ks.map((k) => (
          <button key={k.id} type="button" aria-pressed={k.id === kid.id} onClick={() => setKidId(k.id)}
            className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[14px] text-[15px] font-extrabold ${k.id === kid.id ? 'bg-ink text-white' : 'bg-white'}`}>
            <Avatar m={k} size={28} />{k.name}
          </button>
        ))}
      </div>
      <section className={`${card} flex flex-col px-3.5 py-1`}>
        {WEEKDAYS_SHORT.map((d, i) => {
          const list = itemsOf(kid.id, i + 1)
          return (
            <div key={d} className={`flex min-h-14 items-center gap-2.5 py-1.5 ${i ? 'border-t border-chip' : ''}`}>
              <div className="w-10 shrink-0 text-sm font-extrabold">
                {d}{weekday(day) === i + 1 && <div className="text-[11px] font-extrabold text-accent">Hoy</div>}
              </div>
              <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                {list.map((p) => (
                  <span key={p.id} className={`rounded-[9px] px-2 py-1 text-xs font-extrabold ${p.kind === 'activity' ? 'bg-ink text-white' : 'bg-chip'}`}>{label(p)}</span>
                ))}
                {!list.length && <span className="text-[13px] text-muted">Sin retos</span>}
              </div>
              <button type="button" aria-label={`Editar ${WEEKDAYS[i].toLowerCase()}`} onClick={() => setEditing(i + 1)}
                className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-bg"><Icon name="pencil" size={18} /></button>
            </div>
          )
        })}
      </section>
      <div className="text-[13px] text-muted">Los días con extraescolar piden menos retos. Cada día desbloquea el ocio de ese día.</div>
      {others.map((o) => (
        <button key={o.id} type="button" className={btnGhost} onClick={() => copyTo(o.id, o.name)}>Copiar este plan a {o.name}</button>
      ))}

      {editing && (
        <Sheet title={`${WEEKDAYS[editing - 1]} de ${kid.name}`} onClose={() => setEditing(null)}>
          <Field label="Extraescolar" hint="Solo informa: no es un reto.">
            <div className="flex gap-2">
              <Chip on={!!activity} onClick={() => (activity ? del('plan_items', { id: activity.id }) : add(editing, { kind: 'activity', label: 'Extraescolar', sort: -1 }))}>
                {activity ? 'Sí' : 'No'}
              </Chip>
              {activity && (
                <input className={input} aria-label="Nombre de la extraescolar" value={activity.label ?? ''}
                  onChange={(e) => upd('plan_items', { id: activity.id }, { label: e.target.value })} />
              )}
            </div>
          </Field>
          <Field label="Retos personales">
            <div className="flex flex-wrap gap-2">
              {zonesSorted(data.challenges).map((c) => {
                const it = cur.find((p) => p.kind === 'challenge' && p.challenge_id === c.id)
                return <Chip key={c.id} on={!!it} onClick={() => (it ? del('plan_items', { id: it.id }) : add(editing, { kind: 'challenge', challenge_id: c.id }))}>{c.name}</Chip>
              })}
            </div>
            <form className="flex gap-2" onSubmit={(e) => {
              e.preventDefault()
              if (!newReto.trim()) return
              const cid = newId()
              ins('challenges', { id: cid, name: newReto.trim(), icon: 'star', sort: data.challenges.length + 1 })
              add(editing, { kind: 'challenge', challenge_id: cid })
              setNewReto('')
            }}>
              <input className={input} placeholder="Otro reto (p. ej. Piano)" aria-label="Nuevo reto personal" value={newReto} onChange={(e) => setNewReto(e.target.value)} />
              <button type="submit" className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-ink text-white" aria-label="Añadir reto"><Icon name="plus" stroke={2.5} /></button>
            </form>
          </Field>
          <div className={`${card} flex items-center justify-between gap-3 p-3.5`}>
            <div>
              <div className="text-sm font-extrabold">Tareas de casa a elegir</div>
              <div className="text-[13px] text-muted">Las que quiera, de las libres</div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Una menos" disabled={!any} className="flex size-11 items-center justify-center rounded-xl bg-chip disabled:opacity-40"
                onClick={() => any && (any.count > 1 ? upd('plan_items', { id: any.id }, { count: any.count - 1 }) : del('plan_items', { id: any.id }))}>
                <Icon name="minus" stroke={2.5} />
              </button>
              <div className="w-6 text-center text-base font-extrabold tabular-nums">{any?.count ?? 0}</div>
              <button type="button" aria-label="Una más" disabled={(any?.count ?? 0) >= 5} className="flex size-11 items-center justify-center rounded-xl bg-chip disabled:opacity-40"
                onClick={() => (any ? upd('plan_items', { id: any.id }, { count: any.count + 1 }) : add(editing, { kind: 'any_task', sort: 2e9 }))}>
                <Icon name="plus" stroke={2.5} />
              </button>
            </div>
          </div>
          <Field label="Tareas de casa fijas" hint={`De las diarias que puede hacer ${kid.name}.`}>
            <div className="flex flex-wrap gap-2">
              {kidTasks.map((t) => {
                const it = cur.find((p) => p.kind === 'task' && p.task_id === t.id)
                return <Chip key={t.id} on={!!it} onClick={() => (it ? del('plan_items', { id: it.id }) : add(editing, { kind: 'task', task_id: t.id }))}>{t.name}</Chip>
              })}
            </div>
          </Field>
        </Sheet>
      )}
    </Page>
  )
}

// ───────────── Config 6 · Premios ─────────────
export function Rewards() {
  const { data, ins, upd } = useStore()
  const house = data.settings[0]
  return (
    <Page>
      <BackHeader to="/config" title="Premios" sub="Qué se abre al cumplir los retos" />
      {kids(data).map((k) => {
        const r = data.rewards.find((r) => r.member_id === k.id)
        const set = (patch: Partial<NonNullable<typeof r>>) =>
          r ? upd('rewards', { member_id: k.id }, patch)
            : ins('rewards', { member_id: k.id, label: 'de ocio', minutes: 30, extra: false, cap_minutes: 60, ...patch })
        const minutes = r?.minutes ?? 30
        return (
          <section key={k.id} className={`${card} flex flex-col gap-3 p-3.5`}>
            <div className="flex items-center gap-3"><Avatar m={k} size={40} /><h2 className="m-0 font-display text-xl font-semibold">{k.name}</h2></div>
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-extrabold">Premio del día</div>
              <Stepper value={minutes} onChange={(v) => set({ minutes: v, cap_minutes: Math.max(v, r?.cap_minutes ?? v) })} label="premio" />
            </div>
            <label className="flex flex-col gap-1.5 text-sm font-extrabold">Se ve como «{minutes} min {r?.label ?? 'de ocio'}»
              <input className={input} value={r?.label ?? 'de ocio'} onChange={(e) => set({ label: e.target.value })} />
            </label>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold">Por cada tarea de más</div>
                <div className="text-[13px] text-muted">{r?.extra ? `Sus minutos, hasta ${r.cap_minutes}` : 'Nada extra'}</div>
              </div>
              <Chip on={!!r?.extra} onClick={() => set({ extra: !r?.extra })}>{r?.extra ? 'Suman' : 'No suman'}</Chip>
            </div>
            {r?.extra && (
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-extrabold">Tope del día</div>
                <Stepper value={r.cap_minutes} min={minutes} onChange={(v) => set({ cap_minutes: v })} label="tope" />
              </div>
            )}
          </section>
        )
      })}
      <section className={`${card} flex flex-col gap-2 p-3.5`}>
        <h2 className="m-0 font-display text-xl font-semibold">Reto de la casa</h2>
        <div className="text-[13px] text-muted">Cuando entre todos se hace todo lo del día</div>
        <label className="flex flex-col gap-1.5 text-sm font-extrabold">Premio de todos
          <input className={input} value={house?.house_reward ?? ''}
            onChange={(e) => (house ? upd('settings', { id: 1 }, { house_reward: e.target.value }) : ins('settings', { id: 1, house_reward: e.target.value }))} />
        </label>
      </section>
      <div className="text-center text-[13px] text-muted">Los adultos no tienen premio: su tiempo solo se suma al de la casa.</div>
    </Page>
  )
}
