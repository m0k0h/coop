// Las reglas de Coop, calculadas a partir de los datos.
import { monthStart, weekStart, weekday } from './dates.ts'
import type { Data, Member, Task, TaskLog, Unlock } from './types.ts'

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

// Las tareas de cada día: son las que cuentan para el reto de la casa.
export const dailyDue = (data: Data, day: string) =>
  data.tasks.filter((t) => t.frequency === 'daily' && isDue(t, day))

export const houseDone = (data: Data, day: string) => {
  const due = dailyDue(data, day)
  return due.length > 0 && due.every((t) => logOf(data, t, day)?.status === 'done')
}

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
}

export type KidDay = {
  retos: Reto[]
  activities: string[]
  doneCount: number
  allDone: boolean
  extraMinutes: number  // minutos de tareas hechas de más
  granted: number       // minutos de ocio del día, con extras y tope
  unlock?: Unlock
}

export function kidDay(data: Data, kid: Member, day: string): KidDay {
  const items = data.plan_items
    .filter((p) => p.member_id === kid.id && p.weekday === weekday(day))
    .sort((a, b) => a.sort - b.sort)
  const done = doneOn(data, day, kid.id).sort((a, b) => (a.done_at ?? '').localeCompare(b.done_at ?? ''))
  const taskById = new Map(data.tasks.map((t) => [t.id, t]))
  const used = new Set<string>()  // tareas hechas que ya cuentan como reto
  const retos: Reto[] = []
  const activities: string[] = []

  for (const p of items) {
    if (p.kind === 'activity') activities.push(p.label ?? 'Extraescolar')
    if (p.kind === 'challenge') {
      const c = data.challenges.find((c) => c.id === p.challenge_id)
      if (!c) continue
      const isDone = data.challenge_log.some((l) => l.member_id === kid.id && l.challenge_id === c.id && l.day === day)
      retos.push({ key: p.id, name: c.name, icon: c.icon, done: isDone, minutes: null, challengeId: c.id })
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

  const reward = data.rewards.find((r) => r.member_id === kid.id)
  const extraMinutes = done.filter((l) => !used.has(l.id)).reduce((s, l) => s + l.minutes, 0)
  const base = reward?.minutes ?? 0
  const granted = reward?.extra ? Math.min(Math.max(reward.cap_minutes, base), base + extraMinutes) : base
  const doneCount = retos.filter((r) => r.done).length
  return {
    retos, activities, doneCount, allDone: retos.length > 0 && doneCount === retos.length,
    extraMinutes, granted,
    unlock: data.unlocks.find((u) => u.member_id === kid.id && u.day === day),
  }
}

// Segundos de ocio gastados, contando el tramo que está corriendo ahora.
export const usedSeconds = (u: Unlock, now = Date.now()) =>
  u.used_seconds + (u.running_since ? Math.max(0, Math.round((now - Date.parse(u.running_since)) / 1000)) : 0)

export const iconOf = (data: Data, t: Task) =>
  t.icon ?? data.zones.find((z) => z.id === t.zone_id)?.icon ?? 'home'

export const kids = (data: Data) => data.members.filter((m) => m.role === 'kid').sort((a, b) => a.sort - b.sort)
export const adults = (data: Data) => data.members.filter((m) => m.role === 'adult').sort((a, b) => a.sort - b.sort)
