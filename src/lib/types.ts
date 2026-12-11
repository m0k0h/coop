// Un aviso para la persona: lo que ha pasado, en cristiano, y aparte el detalle técnico si lo hay.
export type Problem = { text: string; detail?: string }

export type Member = {
  id: string
  name: string
  role: 'adult' | 'kid'
  view: 'normal' | 'simple'
  color: string
  accent: string
  sort: number
  has_pin: boolean
}
export type Zone = { id: string; name: string; icon: string; sort: number }
export type Frequency = 'daily' | 'weekly' | 'monthly'
export type Task = {
  id: string
  name: string
  zone_id: string
  minutes: number
  icon: string | null
  frequency: Frequency
  weekdays: number[]
  active: boolean
  sort: number  // orden dentro de su zona
}
export type TaskMember = { task_id: string; member_id: string }
export type TaskLog = {
  id: string
  task_id: string
  member_id: string
  period_start: string
  day: string
  status: 'claimed' | 'done'
  minutes: number
  done_at: string | null
}
// minor: cosa pequeña; todas las del día van juntas en una tarjeta «Antes de jugar», que cuenta como un reto.
// active: false = borrado. No se borra de verdad, para no perder el historial de cuándo se hizo.
// (Sin la columna en la base de datos, llega sin valor: cuenta como activo.)
export type Challenge = { id: string; name: string; icon: string; sort: number; minor: boolean; active?: boolean }
export type PlanItem = {
  id: string
  member_id: string
  weekday: number
  kind: 'challenge' | 'task' | 'any_task' | 'activity'
  challenge_id: string | null
  task_id: string | null
  count: number
  label: string | null
  sort: number
}
// Un reto del calendario que un adulto quita solo para un día («hoy llegamos tarde»).
export type PlanSkip = { id: string; member_id: string; day: string; plan_item_id: string }
export type ChallengeLog = { id: string; member_id: string; challenge_id: string; day: string }
export type Reward = { member_id: string; label: string; minutes: number; extra: boolean; cap_minutes: number }
export type Settings = { id: number; house_reward: string }
export type Unlock = {
  id: string
  member_id: string
  day: string
  status: 'requested' | 'approved' | 'denied'
  approved_by: string | null
  approved_at: string | null
  used_seconds: number
  running_since: string | null
}

export type Data = {
  members: Member[]
  zones: Zone[]
  tasks: Task[]
  task_members: TaskMember[]
  task_log: TaskLog[]
  challenges: Challenge[]
  plan_items: PlanItem[]
  plan_skips: PlanSkip[]
  challenge_log: ChallengeLog[]
  rewards: Reward[]
  settings: Settings[]
  unlocks: Unlock[]
}
export type Table = keyof Data
export type Row<T extends Table> = Data[T][number]

export const TABLES: Table[] = [
  'members', 'zones', 'tasks', 'task_members', 'task_log', 'challenges',
  'plan_items', 'plan_skips', 'challenge_log', 'rewards', 'settings', 'unlocks',
]
// Tablas con historial: solo se carga lo reciente.
export const LOG_TABLES: Table[] = ['task_log', 'challenge_log', 'unlocks', 'plan_skips']
