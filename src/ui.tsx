// Piezas comunes: iconos, avatar, barra de pestañas, hoja inferior y teclado de PIN.
import { useEffect, useState, type ReactNode } from 'react'
import { backend } from './lib/backend.ts'
import type { Member, Problem } from './lib/types.ts'
import { useStore } from './store.tsx'

// ───────────── Navegación (por hash, para que funcione en GitHub Pages) ─────────────
const path = () => window.location.hash.slice(1) || '/'
export const nav = (to: string) => { window.location.hash = to }
export function useRoute() {
  const [p, setP] = useState(path())
  useEffect(() => {
    const on = () => { setP(path()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return p
}

// ───────────── Iconos ─────────────
const ICONS: Record<string, ReactNode> = {
  home: <path d="M4 11l8-7 8 7v9H4z" />,
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  game: <><rect x="3" y="8" width="18" height="10" rx="5" /><path d="M8 11v4M6 13h4M16 12h.01M18 14h.01" /></>,
  bars: <path d="M5 20V10M12 20V4M19 20v-7" />,
  sliders: <><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  check: <path d="M5 12l5 5 9-10" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  unlock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 7.5-2" /></>,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></>,
  calendar: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></>,
  gift: <><rect x="4" y="10" width="16" height="10" rx="2" /><path d="M3 10h18M12 10v10M12 10c-4 0-5-2-4-4s4 0 4 4zM12 10c4 0 5-2 4-4s-4 0-4 4z" /></>,
  sound: <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></>,
  play: <path d="M8 5l11 7-11 7z" fill="currentColor" />,
  pause: <path d="M8 5v14M16 5v14" />,
  pencil: <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />,
  exit: <path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" />,
  grip: <><circle cx="9" cy="6" r="1.3" fill="currentColor" /><circle cx="15" cy="6" r="1.3" fill="currentColor" /><circle cx="9" cy="12" r="1.3" fill="currentColor" /><circle cx="15" cy="12" r="1.3" fill="currentColor" /><circle cx="9" cy="18" r="1.3" fill="currentColor" /><circle cx="15" cy="18" r="1.3" fill="currentColor" /></>,
  star: <path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z" />,
  // Tareas y zonas
  dish: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /></>,
  shirt: <path d="M8 4l-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z" />,
  trash: <path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" />,
  toys: <><rect x="4" y="12" width="8" height="8" /><rect x="12" y="12" width="8" height="8" /><rect x="8" y="4" width="8" height="8" /></>,
  bath: <path d="M3 12h18v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM6 12V6a2 2 0 0 1 4 0" />,
  bed: <path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5M7 11h.01" />,
  paw: <><circle cx="7" cy="10" r="1.6" /><circle cx="12" cy="7" r="1.6" /><circle cx="17" cy="10" r="1.6" /><path d="M8 17c0-2.5 2-4 4-4s4 1.500 4 4c0 1.500-1.500 2-4 2s-4-.5-4-2z" /></>,
  broom: <path d="M19 4l-8 8M8 11l5 5-3 4H4v-6z" />,
  table: <path d="M3 8h18M5 8v11M19 8v11M8 8v5h8V8" />,
  book: <path d="M12 6c-2-1.500-5-2-8-1.500v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500v-13c-3-.5-6 0-8 1.500zM12 6v13" />,
  tv: <><rect x="3" y="7" width="18" height="12" rx="2" /><path d="M8 22h8M9 3l3 4 3-4" /></>,
}

export function Icon({ name, size = 22, stroke = 2, className, label }: {
  name: string; size?: number; stroke?: number; className?: string; label?: string
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className ?? ''}`}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      {ICONS[name] ?? ICONS.home}
    </svg>
  )
}

export function Star({ on, size = 44, outline = '#C7C9D1' }: { on: boolean; size?: number; outline?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z"
        fill={on ? '#FF5C7A' : 'none'} stroke={on ? '#FF5C7A' : outline} strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

export function Logo({ width = 132 }: { width?: number }) {
  return (
    <svg width={width} viewBox="21 0 386 180" fill="none" strokeWidth="22" role="img" aria-label="Coop" className="self-center">
      <defs><clipPath id="logo-l"><rect x="0" y="0" width="208" height="180" /></clipPath></defs>
      <path d="M110.3 33.7A40 40 0 1 0 110.3 90.3" stroke="#4A4E58" strokeLinecap="round" />
      <path d="M147.8 90.4L208 150L268.2 90.4" stroke="#4A4E58" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M147.8 90.4L208 150L268.2 90.4" stroke="#E8375C" strokeLinecap="round" strokeLinejoin="round" clipPath="url(#logo-l)" />
      <circle cx="240" cy="62" r="40" stroke="#4A4E58" />
      <path d="M215.4 68.9A40 40 0 0 1 192.9 98.3" stroke="#F6F6F8" strokeWidth="32" />
      <circle cx="176" cy="62" r="40" stroke="#E8375C" />
      <path d="M200.6 55.1A40 40 0 0 1 223.1 25.7" stroke="#F6F6F8" strokeWidth="32" />
      <path d="M200.6 55.1A40 40 0 0 1 223.1 25.7" stroke="#4A4E58" />
      <circle cx="346" cy="62" r="40" stroke="#4A4E58" />
      <path d="M306 22V152" stroke="#4A4E58" strokeLinecap="round" />
    </svg>
  )
}

// ───────────── Avatar ─────────────
// Texto oscuro o blanco según lo claro que sea el fondo.
export const inkOn = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.55 ? '#2E3138' : '#FFFFFF'
}

export function Avatar({ m, size = 48, strong }: { m: Member; size?: number; strong?: boolean }) {
  const bg = strong ? m.accent : m.color
  return (
    <span aria-hidden="true" className="flex shrink-0 items-center justify-center rounded-full font-display font-semibold leading-none"
      style={{ width: size, height: size, background: bg, color: inkOn(bg), fontSize: size * 0.48 }}>
      {m.name.charAt(0).toUpperCase()}
    </span>
  )
}

// ───────────── Avisos ─────────────
export const problem = (text: string, e?: unknown): Problem =>
  ({ text, detail: e instanceof Error ? e.message : typeof e === 'string' ? e : undefined })

// El aviso en una línea y, debajo y en cursiva, el mensaje técnico.
export function ProblemText({ p }: { p: Problem }) {
  return (
    <>
      {p.text}
      {p.detail && <span className="mt-0.5 block text-[0.9em] font-semibold italic opacity-85">{p.detail}</span>}
    </>
  )
}

// ───────────── Estructura ─────────────
export function Page({ children, tab, className, demoNote }: { children: ReactNode; tab?: string; className?: string; demoNote?: boolean }) {
  return (
    <>
      <main className={`flex flex-1 flex-col gap-3.5 px-5 pt-5 pb-6 ${className ?? ''}`}>{children}</main>
      {tab && <TabBar current={tab} />}
      {demoNote && backend.demo && <DemoNote />}
    </>
  )
}

function DemoNote() {
  return (
    <div className="bg-ink px-4 py-1.5 text-center text-xs font-bold text-white">
      Modo demo: los datos solo se guardan en este navegador
    </div>
  )
}

const TABS = [['hoy', 'Hoy', 'home'], ['tareas', 'Tareas', 'list'], ['ocio', 'Ocio', 'game'], ['semana', 'Semana', 'bars']]
function TabBar({ current }: { current: string }) {
  const { data, day } = useStore()
  // Premios que esperan el OK de un adulto: se avisa en la pestaña Ocio.
  const waiting = data.unlocks.filter((u) => u.day === day && u.status === 'requested').length
  return (
    <nav aria-label="Secciones" className="sticky bottom-0 grid grid-cols-4 border-t border-line bg-white px-2 pt-1.5 pb-[max(14px,env(safe-area-inset-bottom))]">
      {TABS.map(([id, label, icon]) => (
        <a key={id} href={`#/${id}`} aria-current={current === id ? 'page' : undefined}
          className={`flex h-[52px] flex-col items-center justify-center gap-0.5 text-xs font-extrabold ${current === id ? 'text-accent' : 'text-muted'}`}>
          <span className="relative">
            <Icon name={icon} />
            {id === 'ocio' && waiting > 0 && (
              <span className="absolute -top-1.5 -right-2.5 flex size-[18px] items-center justify-center rounded-full bg-accent text-[11px] text-white"
                aria-label={`${waiting} esperan tu OK`}>{waiting}</span>
            )}
          </span>
          {label}
        </a>
      ))}
    </nav>
  )
}

export function BackHeader({ to, title, sub }: { to: string; title: string; sub?: string }) {
  return (
    <div className="flex items-center gap-3">
      <a href={`#${to}`} aria-label="Volver" className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-white">
        <Icon name="back" stroke={2.5} />
      </a>
      <div className="flex min-w-0 flex-col">
        <h1 className="m-0 font-display text-[26px] leading-[30px] font-semibold">{title}</h1>
        {sub && <div className="text-[13px] leading-[18px] font-bold text-muted">{sub}</div>}
      </div>
    </div>
  )
}

// «small»: para filas de filtros que tienen que caber en una línea en el móvil.
export function Chip({ on, onClick, children, label, small }: { on: boolean; onClick(): void; children: ReactNode; label?: string; small?: boolean }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} onClick={onClick}
      className={`rounded-xl font-extrabold ${small ? 'min-h-10 shrink-0 px-2.5 text-[13px] whitespace-nowrap' : 'min-h-11 px-3.5 text-sm'} ${on ? 'bg-ink text-white' : 'bg-white text-ink'}`}>
      {children}
    </button>
  )
}

export function Stepper({ value, onChange, step = 5, min = 5, max = 240, label }: {
  value: number; onChange(v: number): void; step?: number; min?: number; max?: number; label: string
}) {
  const btn = 'flex size-11 items-center justify-center rounded-xl bg-chip text-ink disabled:opacity-40'
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={btn} aria-label={`Menos ${label}`} disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - step))}><Icon name="minus" stroke={2.5} /></button>
      <div className="w-16 text-center text-sm font-extrabold tabular-nums">{value} min</div>
      <button type="button" className={btn} aria-label={`Más ${label}`} disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + step))}><Icon name="plus" stroke={2.5} /></button>
    </div>
  )
}

// Hoja que sube desde abajo, para acciones y formularios cortos.
// «big» es para la vista simple (Lain): mayúsculas, letra grande y un botón junto al título («action»).
export function Sheet({ title, onClose, children, big, action }: {
  title: string; onClose(): void; children: ReactNode; big?: boolean; action?: ReactNode
}) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', on)
    return () => document.removeEventListener('keydown', on)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-ink/50" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[90dvh] w-full max-w-[480px] flex-col gap-3 overflow-y-auto rounded-t-3xl bg-bg p-5 pb-[max(20px,env(safe-area-inset-bottom))] ${big ? 'font-display tracking-[1px] uppercase' : 'font-sans tracking-normal normal-case'}`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className={`m-0 font-display font-semibold ${big ? 'text-[26px] leading-8' : 'text-xl'}`}>{title}</h2>
          <div className="flex shrink-0 items-center gap-2">
            {action}
            <button type="button" onClick={onClose} className={`rounded-xl bg-white px-3.5 ${big ? 'min-h-12 text-lg font-semibold' : 'min-h-11 text-sm font-extrabold'}`}>Cerrar</button>
          </div>
        </div>
        {children}
      </div>
    </div>
  )
}

// ───────────── PIN ─────────────
// Pide el PIN de un adulto. Si aún no tiene, se lo hace crear.
export function PinSheet({ member, reason, onOk, onClose }: {
  member: Member; reason?: string; onOk(): void; onClose(): void
}) {
  const { upd } = useStore()
  const creating = !member.has_pin
  const [pin, setPin] = useState('')
  const [first, setFirst] = useState<string | null>(null)  // al crear: primer intento, para repetirlo
  const [msg, setMsg] = useState<Problem | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (value: string) => {
    setBusy(true)
    try {
      if (!creating) {
        if (await backend.verifyPin(member.id, value)) return onOk()
        setMsg(problem('Ese PIN no es'))
      } else if (first === null) {
        setFirst(value)
      } else if (first !== value) {
        setFirst(null)
        setMsg(problem('No coinciden. Empieza otra vez'))
      } else if (await backend.setPin(member.id, value)) {
        // Que el resto de la app sepa ya que tiene PIN, sin esperar a recargar.
        upd('members', { id: member.id }, { has_pin: true })
        return onOk()
      } else setMsg(problem('No se ha podido guardar el PIN'))
    } catch (e) {
      setMsg(problem('No se ha podido comprobar el PIN', e))
    } finally {
      setBusy(false)
    }
    setPin('')
  }
  const press = (d: string) => {
    if (busy || pin.length >= 4) return
    setMsg(null)
    const next = pin + d
    setPin(next)
    if (next.length === 4) submit(next)
  }
  const prompt = creating ? (first === null ? 'Crea tu PIN de 4 cifras' : 'Repite el PIN') : (reason ?? 'Pon tu PIN')

  return (
    <Sheet title={member.name} onClose={onClose}>
      <div className="flex flex-col items-center gap-4 pb-2">
        <Avatar m={member} size={64} />
        <div className="text-center text-[15px] font-extrabold" aria-live="polite">{msg ? <ProblemText p={msg} /> : prompt}</div>
        <div className="flex gap-3" role="img" aria-label={`${pin.length} de 4 cifras`}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`size-4 rounded-full ${i < pin.length ? 'bg-accent' : 'bg-line'}`} />
          ))}
        </div>
        <div className="grid w-full max-w-[300px] grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <Key key={d} onClick={() => press(d)}>{d}</Key>)}
          <span />
          <Key onClick={() => press('0')}>0</Key>
          <Key onClick={() => setPin(pin.slice(0, -1))} label="Borrar"><Icon name="back" stroke={2.5} /></Key>
        </div>
      </div>
    </Sheet>
  )
}

function Key({ children, onClick, label }: { children: ReactNode; onClick(): void; label?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label}
      className="flex h-16 items-center justify-center rounded-2xl bg-white font-display text-2xl font-semibold active:bg-chip">
      {children}
    </button>
  )
}

export const btnPrimary = 'flex min-h-12 items-center justify-center gap-2 rounded-[14px] bg-accent px-4 text-[15px] font-extrabold text-white disabled:opacity-40'
export const btnGhost = 'flex min-h-12 items-center justify-center gap-2 rounded-[14px] border-2 border-accent bg-white px-4 text-[15px] font-extrabold text-accent'
export const card = 'rounded-[20px] bg-white'
export const h2 = 'm-0 text-[15px] leading-[22px] font-extrabold'
// Título de cada zona dentro de una lista de tareas.
export const h3 = 'm-0 mt-1.5 pl-1 text-[13px] font-extrabold text-muted'
