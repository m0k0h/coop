// Las reglas de Coop, calculadas a partir de los datos.
import { monthStart, weekStart, weekday } from './dates.ts'
import type { Data, Member, PlanItem, Task, TaskLog, Unlock } from './types.ts'

export const periodStart = (t: Task, day: string) =>
  t.frequency === 'daily' ? day : t.frequency === 'weekly' ? weekStart(day) : monthStart(day)

// ¿Toca esta tarea en este día? Las semanales y mensuales tocan hasta que alguien las hace.
export const isDue = (t: Task, day: string) =>
  t.active && (t.frequency !== 'daily' || t.weekdays.includes(weekday(day)))

export const logOf = (data: Data, t: Task, day: string): TaskLog | undefined => {
  const p = periodStart(t, day)
  return data.task_log.find((l) => l.task_id === t.id && l.period_start === p)
}

export const canDo = (data: Data, t: Task, memberId: string) =>
  data.task_members.some((tm) => tm.task_id === t.id && tm.member_id === memberId)

export const doneOn = (data: Data, day: string, memberId?: string) =>
  data.task_log.filter((l) => l.status === 'done' && l.day === day && (!memberId || l.member_id === memberId))

export const minutesOn = (data: Data, day: string, memberId?: string) =>
  doneOn(data, day, memberId).reduce((s, l) => s + l.minutes, 0)

// Orden de las tareas: el que se pone en Configurar, y a igualdad, por nombre.
export const byOrder = (a: Task, b: Task) => (a.sort ?? 0) - (b.sort ?? 0) || a.name.localeCompare(b.name, 'es')

// Agrupa tareas por zona, con las zonas y las tareas en su orden. Las zonas vacías no salen.
export const groupByZone = (data: Data, tasks: Task[]) =>
  data.zones
    .slice()
    .sort((a, b) => a.sort - b.sort)
    .map((zone) => ({ zone, tasks: tasks.filter((t) => t.zone_id === zone.id).sort(byOrder) }))
    .filter((g) => g.tasks.length > 0)

// Siguiente posición libre al final de una zona.
export const nextSort = (data: Data, zoneId: string) =>
  Math.max(0, ...data.tasks.filter((t) => t.zone_id === zoneId).map((t) => t.sort ?? 0)) + 1

// Tareas sin dueño que este miembro puede hacer hoy.
export const freeTasks = (data: Data, day: string, memberId: string) =>
  data.tasks.filter((t) => isDue(t, day) && canDo(data, t, memberId) && !logOf(data, t, day))

export type Reto = {
  key: string
  name: string
  icon: string
  done: boolean
  minutes: number | null
  // Cómo se completa: reto personal, tarea concreta o una tarea de casa a elegir.
  challengeId?: string
  task?: Task
  pick?: boolean
  // La tarjeta «Antes de jugar»: las imprescindibles, que se marcan una a una.
  items?: { challengeId: string; name: string; done: boolean }[]
}

// Las imprescindibles: cosas pequeñas de cada día (colgar la mochila, el pijama…).
// Van juntas en una tarjeta, siempre la última, y sin ellas no hay premio.
export const GROUP_NAME = 'Antes de jugar'

export const LABORABLES = [1, 2, 3, 4, 5]

export const isMinorItem = (data: Data, p: PlanItem) =>
  p.kind === 'challenge' && !!data.challenges.find((c) => c.id === p.challenge_id)?.minor

// Cómo se llama una línea del calendario.
export const planLabel = (data: Data, p: PlanItem) =>
  p.kind === 'activity' ? (p.label ?? 'Extraescolar')
    : p.kind === 'challenge' ? (data.challenges.find((c) => c.id === p.challenge_id)?.name ?? 'Reto')
      : p.kind === 'task' ? (data.tasks.find((t) => t.id === p.task_id)?.name ?? 'Tarea')
        : p.count === 1 ? 'Una tarea de casa' : `${p.count} tareas de casa`

// Lo que dice el calendario para un peque un día, contando lo que un adulto ha quitado solo ese día.
export const planOf = (data: Data, memberId: string, day: string) => {
  const all = data.plan_items
    .filter((p) => p.member_id === memberId && p.weekday === weekday(day))
    .sort((a, b) => a.sort - b.sort)
  const skipped = new Set(data.plan_skips.filter((s) => s.member_id === memberId && s.day === day).map((s) => s.plan_item_id))
  return { all, items: all.filter((p) => !skipped.has(p.id)), skipped }
}

export type KidDay = {
  retos: Reto[]
  activities: string[]
  doneCount: number
  allDone: boolean
  mustDone: boolean     // ¿hechas las imprescindibles? (si no hay, sí)
  extraMinutes: number  // minutos de tareas hechas de más
  granted: number       // minutos de ocio del día, con extras y tope
  unlock?: Unlock
}

export function kidDay(data: Data, kid: Member, day: string): KidDay {
  const { items } = planOf(data, kid.id, day)
  const done = doneOn(data, day, kid.id).sort((a, b) => (a.done_at ?? '').localeCompare(b.done_at ?? ''))
  const taskById = new Map(data.tasks.map((t) => [t.id, t]))
  const used = new Set<string>()  // tareas hechas que ya cuentan como reto
  const retos: Reto[] = []
  const activities: string[] = []
  // Las imprescindibles van juntas en una sola tarjeta, después del último reto.
  let group: Reto | null = null

  for (const p of items) {
    if (p.kind === 'activity') activities.push(p.label ?? 'Extraescolar')
    if (p.kind === 'challenge') {
      const c = data.challenges.find((c) => c.id === p.challenge_id)
      if (!c) continue
      const isDone = data.challenge_log.some((l) => l.member_id === kid.id && l.challenge_id === c.id && l.day === day)
      if (c.minor) {
        if (!group) group = { key: 'antes-de-jugar', name: GROUP_NAME, icon: 'list', done: false, minutes: null, items: [] }
        group.items!.push({ challengeId: c.id, name: c.name, done: isDone })
      } else retos.push({ key: p.id, name: c.name, icon: c.icon, done: isDone, minutes: null, challengeId: c.id })
    }
    if (p.kind === 'task') {
      const t = taskById.get(p.task_id ?? '')
      if (!t) continue
      const l = done.find((l) => l.task_id === t.id)
      if (l) used.add(l.id)
      retos.push({ key: p.id, name: t.name, icon: iconOf(data, t), done: !!l, minutes: t.minutes, task: t })
    }
  }
  // Las «tareas de casa a elegir» se llenan con lo que haya hecho, por orden.
  for (const p of items.filter((p) => p.kind === 'any_task')) {
    for (let i = 0; i < p.count; i++) {
      const l = done.find((l) => !used.has(l.id))
      if (l) used.add(l.id)
      const t = l && taskById.get(l.task_id)
      retos.push({
        key: `${p.id}-${i}`, name: t ? t.name : 'Una tarea de casa', icon: t ? iconOf(data, t) : 'home',
        done: !!l, minutes: l ? l.minutes : null, pick: !l,
      })
    }
  }

  if (group) {
    group.done = group.items!.every((i) => i.done)
    retos.push(group)
  }

  const reward = data.rewards.find((r) => r.member_id === kid.id)
  const extraMinutes = done.filter((l) => !used.has(l.id)).reduce((s, l) => s + l.minutes, 0)
  const base = reward?.minutes ?? 0
  const granted = reward?.extra ? Math.min(Math.max(reward.cap_minutes, base), base + extraMinutes) : base
  const doneCount = retos.filter((r) => r.done).length
  return {
    retos, activities, doneCount, allDone: retos.length > 0 && doneCount === retos.length,
    mustDone: !group || group.done,
    extraMinutes, granted,
    unlock: data.unlocks.find((u) => u.member_id === kid.id && u.day === day),
  }
}

export const iconOf = (data: Data, t: Task) =>
  t.icon ?? data.zones.find((z) => z.id === t.zone_id)?.icon ?? 'home'

export const kids = (data: Data) => data.members.filter((m) => m.role === 'kid').sort((a, b) => a.sort - b.sort)
export const adults = (data: Data) => data.members.filter((m) => m.role === 'adult').sort((a, b) => a.sort - b.sort)
