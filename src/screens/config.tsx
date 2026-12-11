// Configuración (solo adultos): calendario de retos y premios. Las tareas se editan desde su pestaña.
import { useState, type ReactNode } from 'react'
import { backend } from '../lib/backend.ts'
import { WEEKDAYS, WEEKDAYS_LETTER, WEEKDAYS_SHORT, weekday } from '../lib/dates.ts'
import { byOrder, canDo, GROUP_NAME, isMinorItem, kids, LABORABLES, nextSort, planLabel } from '../lib/logic.ts'
import type { Challenge, Frequency, PlanItem } from '../lib/types.ts'
import { newId, useStore } from '../store.tsx'
import type { Problem } from '../lib/types.ts'
import { problem, ProblemText } from '../ui.tsx'
import { Avatar, BackHeader, btnGhost, btnPrimary, card, Chip, Icon, nav, Page, Sheet, Stepper } from '../ui.tsx'

const input = 'h-12 w-full rounded-[14px] border-2 border-line bg-white px-3.5 text-base font-bold outline-none focus:border-ink'
const zonesSorted = <T extends { sort: number }>(z: T[]) => z.slice().sort((a, b) => a.sort - b.sort)

// ───────────── Config 1 · Menú ─────────────
export function Config() {
  const { data, me, setMe } = useStore()
  const [pin, setPin] = useState(false)
  const kidNames = kids(data).map((k) => k.name).join(' y ')
  const items: [string, string, string, string][] = [
    ['/config/calendario', 'calendar', 'Calendario', `Los retos de ${kidNames} para cada día, con sus extraescolares.`],
    ['/config/premios', 'gift', 'Premios', 'Qué desbloquea cada uno con sus retos.'],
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
    // Nueva, o cambiada de zona: va al final de su zona.
    if (orig) upd('tasks', { id: tid }, orig.zone_id === zone ? row : { ...row, sort: nextSort(data, zone) })
    else ins('tasks', { id: tid, icon: null, active: true, sort: nextSort(data, zone), ...row })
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

// ───────────── Config 5 · Calendario ─────────────
// Cada día de la semana, los retos con sus días y las imprescindibles (se ponen una vez para toda la semana).
const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7]

// Una fila de reto: en qué días le toca.
function DaysRow({ name, days, onDay, minor, onMinor, onDelete }: {
  name: string; days: number[]; onDay(wd: number): void; minor?: boolean; onMinor?(): void; onDelete(): void
}) {
  return (
    <div className="flex flex-col gap-2 border-t border-chip py-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1 text-[15px] font-extrabold">{name}</div>
        {onMinor && <Chip small on={!!minor} label={`${name}: ${minor ? 'es' : 'no es'} imprescindible`} onClick={onMinor}>Imprescindible</Chip>}
        <button type="button" aria-label={`Borrar ${name}`} onClick={onDelete}
          className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-bg text-accent-dark"><Icon name="trash" size={18} /></button>
      </div>
      <div className="flex gap-1">
        {WEEKDAYS_LETTER.map((l, i) => (
          <button key={i} type="button" aria-pressed={days.includes(i + 1)} aria-label={`${name} el ${WEEKDAYS[i].toLowerCase()}`}
            onClick={() => onDay(i + 1)}
            className={`flex h-10 min-w-0 flex-1 items-center justify-center rounded-[10px] text-[13px] font-extrabold ${i === 5 ? 'ml-1.5' : ''} ${days.includes(i + 1) ? 'bg-ink text-white' : 'bg-bg text-ink'}`}>{l}</button>
        ))}
      </div>
    </div>
  )
}

export function Plan() {
  const { data, day, ins, upd, del } = useStore()
  const ks = kids(data)
  const [kidId, setKidId] = useState(ks[0]?.id)
  const [editing, setEditing] = useState<number | null>(null)
  const [newReto, setNewReto] = useState('')
  const [newMust, setNewMust] = useState('')
  const [newOther, setNewOther] = useState('')
  const [showConfig, setShowConfig] = useState(false)
  const kid = ks.find((k) => k.id === kidId)
  if (!kid) return <Page><BackHeader to="/config" title="Calendario" /></Page>

  const itemsOf = (member: string, wd: number) =>
    data.plan_items.filter((p) => p.member_id === member && p.weekday === wd).sort((a, b) => a.sort - b.sort)
  const add = (wd: number, p: Partial<PlanItem> & { kind: PlanItem['kind'] }) =>
    ins('plan_items', { id: newId(), member_id: kid.id, weekday: wd, challenge_id: null, task_id: null, count: 1, label: null, sort: Date.now() % 1e9, ...p })
  const others = ks.filter((k) => k.id !== kid.id)
  const isMinor = (p: PlanItem) => isMinorItem(data, p)
  // Un reto personal en un día de este peque: lo pone o lo quita.
  const dayItem = (cid: string, wd: number) =>
    data.plan_items.find((p) => p.member_id === kid.id && p.weekday === wd && p.kind === 'challenge' && p.challenge_id === cid)
  const setDay = (cid: string, wd: number, on: boolean) => {
    const it = dayItem(cid, wd)
    if (on && !it) add(wd, { kind: 'challenge', challenge_id: cid })
    if (!on && it) del('plan_items', { id: it.id })
  }
  // Si ya existe un reto con ese nombre (p. ej. creado para el otro peque), se reutiliza.
  const createReto = (name: string, minor: boolean, wds: number[]) => {
    // Uno borrado con el mismo nombre vuelve, con su historial.
    const same = data.challenges.find((c) => c.name.trim().toLowerCase() === name.toLowerCase())
    const cid = same?.id ?? newId()
    if (!same) ins('challenges', { id: cid, name, icon: minor ? 'check' : 'star', sort: data.challenges.length + 1, minor })
    else if (same.minor !== minor || same.active === false) upd('challenges', { id: cid }, { minor, active: true })
    wds.forEach((wd) => setDay(cid, wd, true))
  }
  const copyTo = (otherId: string, name: string) => {
    if (!confirm(`¿Copiar el plan de ${kid.name} a ${name}? Se sustituye el suyo.`)) return
    del('plan_items', { member_id: otherId })
    data.plan_items.filter((p) => p.member_id === kid.id).forEach((p) => ins('plan_items', { ...p, id: newId(), member_id: otherId }))
  }
  const retoRow = (c: Challenge) => {
    const days = ALL_DAYS.filter((wd) => dayItem(c.id, wd))
    return (
      <DaysRow key={c.id} name={c.name} days={days} minor={c.minor}
        onDay={(wd) => setDay(c.id, wd, !days.includes(wd))}
        onMinor={c.minor ? () => upd('challenges', { id: c.id }, { minor: false }) : undefined}
        onDelete={() => removeReto(c)} />
    )
  }
  // Borrar un reto: sale del plan de este peque; si nadie más lo tiene, se retira
  // (no se borra de verdad, para conservar el historial de cuándo lo hizo cada uno).
  const removeReto = (c: Challenge) => {
    if (!confirm(`¿Borrar «${c.name}» del plan de ${kid.name}?`)) return
    del('plan_items', { member_id: kid.id, kind: 'challenge', challenge_id: c.id })
    if (!usedByOthers(c.id)) upd('challenges', { id: c.id }, { active: false })
  }
  const usedByOthers = (cid: string) =>
    data.plan_items.some((p) => p.member_id !== kid.id && p.kind === 'challenge' && p.challenge_id === cid)
  // Salen los retos de este peque y los que no tiene nadie (recién creados o sin días).
  const sorted = zonesSorted(data.challenges)
    .filter((c) => c.active !== false && (!usedByOthers(c.id) || ALL_DAYS.some((wd) => dayItem(c.id, wd))))
  const musts = sorted.filter((c) => c.minor)
  const rest = sorted.filter((c) => !c.minor)

  const cur = editing ? itemsOf(kid.id, editing) : []
  const activity = cur.find((p) => p.kind === 'activity')
  const any = cur.find((p) => p.kind === 'any_task')
  const kidTasks = data.tasks.filter((t) => t.active && t.frequency === 'daily' && canDo(data, t, kid.id)).sort(byOrder)
  const addForm = (value: string, set: (v: string) => void, placeholder: string, onAdd: (name: string) => void, hint: string) => (
    <form className="flex flex-col gap-2 border-t border-chip pt-2.5" onSubmit={(e) => {
      e.preventDefault()
      if (value.trim()) onAdd(value.trim())
      set('')
    }}>
      <div className="flex gap-2">
        <input className={input} placeholder={placeholder} aria-label={placeholder} value={value} onChange={(e) => set(e.target.value)} />
        <button type="submit" disabled={!value.trim()} aria-label="Añadir"
          className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-ink text-white disabled:opacity-40"><Icon name="plus" stroke={2.5} /></button>
      </div>
      <div className="text-[13px] text-muted">{hint}</div>
    </form>
  )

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

      {/* El resultado: cómo le queda cada día. Con el color del peque, para no confundirlo con lo que se configura abajo. */}
      <section className="flex flex-col rounded-[20px] px-3.5 py-1" style={{ background: `color-mix(in srgb, ${kid.color} 40%, white)` }}>
        <h2 className="m-0 pt-2.5 font-display text-xl font-semibold">Así queda su semana</h2>
        <div className="pb-1.5 text-[13px] text-muted">Sale de lo que configuras abajo. Con el lápiz, lo de un día concreto: extraescolar y tareas de casa.</div>
        {WEEKDAYS_SHORT.map((d, i) => {
          const list = itemsOf(kid.id, i + 1)
          const nMust = list.filter(isMinor).length
          return (
            <div key={d} className={`flex min-h-14 items-center gap-2.5 py-1.5 ${i ? 'border-t border-white/70' : ''} ${i === 5 ? '!border-t-2 !border-white' : ''}`}>
              <div className="w-10 shrink-0 text-sm font-extrabold">
                {d}{weekday(day) === i + 1 && <div className="text-[11px] font-extrabold text-accent">Hoy</div>}
              </div>
              <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                {nMust > 0 && (
                  <span className="rounded-[9px] bg-white px-2 py-1 text-xs font-extrabold text-accent-dark">{GROUP_NAME} · {nMust}</span>
                )}
                {list.filter((p) => !isMinor(p)).map((p) => (
                  <span key={p.id} className={`rounded-[9px] px-2 py-1 text-xs font-extrabold ${p.kind === 'activity' ? 'bg-ink text-white' : 'bg-white'}`}>{planLabel(data, p)}</span>
                ))}
                {!list.length && <span className="text-[13px] text-muted">Sin retos</span>}
              </div>
              <button type="button" aria-label={`Editar ${WEEKDAYS[i].toLowerCase()}`} onClick={() => setEditing(i + 1)}
                className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white"><Icon name="pencil" size={18} /></button>
            </div>
          )
        })}
      </section>
      <div className="text-[13px] text-muted">
        Los días con extraescolar piden menos retos. Si un día pasa algo, desde «Premios» puedes quitarle un reto solo para hoy.
      </div>

      {/* Lo que se configura va plegado: casi siempre se viene a mirar la semana. */}
      <button type="button" aria-expanded={showConfig} onClick={() => setShowConfig(!showConfig)}
        className="mt-3 flex min-h-12 items-center justify-between gap-2 border-t-2 border-line pt-3 text-left">
        <span className="flex flex-col">
          <span className="text-[13px] font-extrabold tracking-[1px] text-muted uppercase">Configurar</span>
          {!showConfig && <span className="text-[13px] text-muted">Retos, imprescindibles y copiar el plan</span>}
        </span>
        <Icon name="next" size={20} stroke={2.5} className={`text-muted transition-transform ${showConfig ? '-rotate-90' : 'rotate-90'}`} />
      </button>
      {showConfig && <>

      <section className={`${card} flex flex-col gap-1 px-3.5 py-2`}>
        <h2 className="m-0 pt-1.5 font-display text-xl font-semibold">Retos</h2>
        <div className="pb-1 text-[13px] text-muted">Deberes, leer, piano… Toca los días en que le toca cada uno.</div>
        {rest.map(retoRow)}
        {addForm(newOther, setNewOther, 'Nuevo reto (p. ej. Leer 30 min)', (n) => createReto(n, false, ALL_DAYS),
          'Se pone todos los días; luego quitas los que no toquen.')}
      </section>
      <section className={`${card} flex flex-col gap-1 px-3.5 py-2`}>
        <h2 className="m-0 pt-1.5 font-display text-xl font-semibold">Imprescindibles</h2>
        <div className="pb-1 text-[13px] text-muted">
          Lo de cada día sin excusa. A {kid.name} le salen juntas en «{GROUP_NAME}», después del último reto,
          y sin ellas no hay premio aunque haya hecho lo demás.
        </div>
        {musts.map(retoRow)}
        {addForm(newMust, setNewMust, 'Nueva (p. ej. Colgar la mochila)', (n) => createReto(n, true, LABORABLES),
          'Se pone en los laborables; luego la ajustas.')}
      </section>

      {others.map((o) => (
        <button key={o.id} type="button" className={btnGhost} onClick={() => copyTo(o.id, o.name)}>Copiar este plan a {o.name}</button>
      ))}
      </>}

      {editing && (
        <Sheet title={`${WEEKDAYS[editing - 1]} de ${kid.name}`} onClose={() => setEditing(null)}>
          {cur.some(isMinor) && (
            <div className="rounded-[14px] bg-soft px-3 py-2 text-[13px] font-bold text-accent-dark">
              {GROUP_NAME}: {cur.filter(isMinor).map((p) => planLabel(data, p)).join(', ')}.
              <div className="font-semibold">Se cambian en «Imprescindibles».</div>
            </div>
          )}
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
          <Field label="Retos">
            <div className="flex flex-wrap gap-2">
              {rest.map((c) => {
                const it = cur.find((p) => p.kind === 'challenge' && p.challenge_id === c.id)
                return <Chip key={c.id} on={!!it} onClick={() => (it ? del('plan_items', { id: it.id }) : add(editing, { kind: 'challenge', challenge_id: c.id }))}>{c.name}</Chip>
              })}
            </div>
            <form className="flex gap-2" onSubmit={(e) => {
              e.preventDefault()
              if (!newReto.trim()) return
              const cid = newId()
              ins('challenges', { id: cid, name: newReto.trim(), icon: 'star', sort: data.challenges.length + 1, minor: false })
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
      <div className="text-center text-[13px] text-muted">Los adultos no tienen premio: su tiempo se suma a la cooperación de cada día.</div>
    </Page>
  )
}
