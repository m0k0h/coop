// Datos de partida: la familia, las zonas, un primer juego de tareas y el plan de los peques.
// Sirven para el modo demo (sin Supabase) y para generar supabase/seed.sql (npm run seed).
import type { Data, Frequency } from './types.ts'

export function seed(): Data {
  let n = 0
  const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`

  const m0k0h = id(), uni = id(), haru = id(), lain = id()
  const members: Data['members'] = [
    { id: haru, name: 'Haru', role: 'kid', view: 'normal', color: '#BFD4FF', accent: '#2563EB', sort: 1, has_pin: false },
    { id: lain, name: 'Lain', role: 'kid', view: 'simple', color: '#FFC2DC', accent: '#FF6FB5', sort: 2, has_pin: false },
    { id: uni, name: 'Uni', role: 'adult', view: 'normal', color: '#FFE89A', accent: '#FFD43B', sort: 3, has_pin: false },
    { id: m0k0h, name: 'm0k0h', role: 'adult', view: 'normal', color: '#E3D4FF', accent: '#7C3AED', sort: 4, has_pin: false },
  ]
  const all = [haru, lain, uni, m0k0h], big = [haru, uni, m0k0h], adults = [uni, m0k0h]

  const zones: Data['zones'] = []
  const tasks: Data['tasks'] = []
  const task_members: Data['task_members'] = []
  const byName: Record<string, string> = {}
  const zone = (name: string, icon: string, list: [string, number, Frequency, string[], string?][]) => {
    const zid = id()
    zones.push({ id: zid, name, icon, sort: zones.length + 1 })
    for (const [i, [tname, minutes, frequency, who, ticon]] of list.entries()) {
      const tid = id()
      byName[tname] = tid
      tasks.push({ id: tid, name: tname, zone_id: zid, minutes, icon: ticon ?? null, frequency, weekdays: [1, 2, 3, 4, 5, 6, 7], active: true, sort: i + 1 })
      for (const member_id of who) task_members.push({ task_id: tid, member_id })
    }
  }
  zone('Cocina', 'dish', [
    ['Poner la mesa', 10, 'daily', all, 'table'],
    ['Recoger la mesa', 10, 'daily', all, 'table'],
    ['Poner el lavavajillas', 10, 'daily', big],
    ['Vaciar el lavavajillas', 10, 'daily', big],
    ['Fregar sartenes', 15, 'daily', adults],
    ['Barrer la cocina', 10, 'daily', big, 'broom'],
    ['Bajar la basura', 5, 'daily', big, 'trash'],
    ['Limpiar la nevera', 30, 'monthly', adults],
    ['Limpiar el horno', 30, 'monthly', adults],
  ])
  zone('Ropa', 'shirt', [
    ['Poner una lavadora', 5, 'daily', adults],
    ['Tender la ropa', 15, 'daily', big],
    ['Doblar la ropa', 15, 'daily', big],
    ['Llevar su ropa al cesto', 5, 'daily', [lain]],
    ['Planchar', 30, 'weekly', adults],
    ['Cambiar las sábanas', 20, 'weekly', adults, 'bed'],
  ])
  zone('Baños', 'bath', [
    ['Limpiar el baño', 25, 'weekly', adults],
    ['Limpiar los espejos', 10, 'weekly', big],
    ['Cambiar las toallas', 5, 'weekly', big],
  ])
  zone('Habitaciones', 'bed', [
    ['Hacer la cama', 5, 'daily', big],
    ['Recoger los juguetes', 10, 'daily', [lain], 'toys'],
    ['Ordenar el escritorio', 10, 'weekly', [haru]],
    ['Pasar la aspiradora', 20, 'weekly', big, 'broom'],
    ['Quitar el polvo', 15, 'weekly', big],
    ['Limpiar los cristales', 30, 'monthly', adults],
  ])
  zone('Mascotas', 'paw', [
    ['Dar de comer', 5, 'daily', all],
    ['Cambiar el agua', 5, 'daily', all],
    ['Limpiar el arenero', 10, 'weekly', big],
  ])

  const leer = id(), deberes = id()
  const challenges: Data['challenges'] = [
    { id: leer, name: 'Leer 30 min', icon: 'book', sort: 1, minor: false },
    { id: deberes, name: 'Deberes', icon: 'pencil', sort: 2, minor: false },
  ]
  // Imprescindibles de los laborables («Antes de jugar»): sin ellas no hay premio.
  const musts = ['Colgar la mochila', 'Vaciar la mochila', 'Mirar la carpeta', 'Recoger la ropa', 'Mesa recogida', 'Pijama puesto']
    .map((name) => {
      const cid = id()
      challenges.push({ id: cid, name, icon: 'check', sort: challenges.length + 1, minor: true })
      return cid
    })

  const plan_items: Data['plan_items'] = []
  const item = (member_id: string, weekday: number, p: Partial<Data['plan_items'][number]> & { kind: Data['plan_items'][number]['kind'] }) =>
    plan_items.push({ id: id(), member_id, weekday, challenge_id: null, task_id: null, count: 1, label: null, sort: plan_items.length, ...p })
  for (let d = 1; d <= 7; d++) {
    // Haru: leer y deberes; martes y jueves hay extraescolar y no toca tarea de casa.
    const extraescolar = d === 2 || d === 4
    if (d <= 5) for (const cid of musts) item(haru, d, { kind: 'challenge', challenge_id: cid })
    if (extraescolar) item(haru, d, { kind: 'activity', label: 'Extraescolar' })
    item(haru, d, { kind: 'challenge', challenge_id: leer })
    if (d !== 6) item(haru, d, { kind: 'challenge', challenge_id: deberes })
    if (!extraescolar) item(haru, d, { kind: 'any_task', count: d === 6 ? 2 : 1 })
    // Lain: sus dos retos de siempre.
    item(lain, d, { kind: 'task', task_id: byName['Recoger los juguetes'] })
    item(lain, d, { kind: 'task', task_id: byName['Llevar su ropa al cesto'] })
  }

  return {
    members, zones, tasks, task_members, challenges, plan_items,
    rewards: [
      { member_id: haru, label: 'de ocio', minutes: 60, extra: true, cap_minutes: 90 },
      { member_id: lain, label: 'de dibujos', minutes: 30, extra: false, cap_minutes: 30 },
    ],
    settings: [{ id: 1, house_reward: 'Peli en familia' }],
    task_log: [], challenge_log: [], unlocks: [], plan_skips: [],
  }
}
