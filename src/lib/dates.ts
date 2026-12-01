// Los días van como texto 'AAAA-MM-DD' en la hora del móvil.
const pad = (n: number) => String(n).padStart(2, '0')

export const dayStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => dayStr(new Date())
export const parseDay = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (s: string, n: number) => {
  const d = parseDay(s)
  d.setDate(d.getDate() + n)
  return dayStr(d)
}
// 1 = lunes … 7 = domingo
export const weekday = (s: string) => parseDay(s).getDay() || 7
export const weekStart = (s: string) => addDays(s, 1 - weekday(s))
export const monthStart = (s: string) => s.slice(0, 8) + '01'

export const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
export const WEEKDAYS_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
export const WEEKDAYS_LETTER = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const longDate = (s: string) =>
  cap(parseDay(s).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))
export const dayMonth = (s: string) =>
  parseDay(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })

// «Hoy», «Ayer» o «lun 30 nov».
export const relDay = (s: string, ref: string) =>
  s === ref ? 'Hoy' : s === addDays(ref, -1) ? 'Ayer'
    : parseDay(s).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')
// «lun», «mar»…
export const shortWeekday = (s: string) => WEEKDAYS_SHORT[weekday(s) - 1].toLowerCase()

// 100 → «1 h 40 min», 35 → «35 min»
export const mins = (m: number) => {
  m = Math.round(m)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`
}
