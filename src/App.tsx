import { useEffect, useState, type FormEvent } from 'react'
import { backend } from './lib/backend.ts'
import { Config, Plan, Rewards, TaskEdit, Times } from './screens/config.tsx'
import { Hoy, Ocio, Semana, Tareas, Who } from './screens/adult.tsx'
import { Kid, KidTimer } from './screens/kid.tsx'
import { StoreProvider, useStore } from './store.tsx'
import type { Problem } from './lib/types.ts'
import { btnPrimary, Logo, nav, problem, ProblemText, useRoute } from './ui.tsx'

export default function App() {
  const [session, setSession] = useState<boolean | null>(null)
  useEffect(() => { backend.hasSession().then(setSession) }, [])
  if (session === null) return null
  if (!session) return <Login onOk={() => setSession(true)} />
  return <StoreProvider><Routes /></StoreProvider>
}

function Routes() {
  const route = useRoute()
  const { me, error } = useStore()
  // Sin elegir quién eres no se entra a ninguna pantalla.
  useEffect(() => { if (!me && route !== '/') nav('/') }, [me, route])

  let screen = <Who />
  if (me?.role === 'kid') screen = route === '/peque/tiempo' ? <KidTimer /> : route === '/' ? <Who /> : <Kid />
  else if (me) {
    const [, a, b] = route.split('/')
    if (a === 'hoy') screen = <Hoy />
    else if (a === 'tareas') screen = <Tareas />
    else if (a === 'ocio') screen = <Ocio />
    else if (a === 'semana') screen = <Semana />
    else if (a === 'tarea') screen = <TaskEdit key={b} id={b} />
    else if (a === 'config') screen = b === 'tiempos' ? <Times /> : b === 'calendario' ? <Plan /> : b === 'premios' ? <Rewards /> : <Config />
  }
  return (
    <>
      {error && <div role="alert" className="bg-accent-dark px-4 py-2 text-center text-sm font-bold text-white"><ProblemText p={error} /></div>}
      {screen}
    </>
  )
}

// La cuenta de la familia: se entra una vez en cada móvil y ahí se queda.
function Login({ onOk }: { onOk(): void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<Problem | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const err = await backend.signIn(email.trim(), password)
    setBusy(false)
    // Solo es culpa del correo o la contraseña si Supabase lo dice; lo demás se enseña tal cual.
    if (err) setMsg(/invalid login credentials/i.test(err) ? problem('No hemos podido entrar. Revisa el correo y la contraseña.') : problem('No hemos podido entrar.', err))
    else onOk()
  }
  const input = 'h-12 rounded-[14px] border-2 border-line bg-white px-3.5 text-base font-bold outline-none focus:border-ink'
  return (
    <form onSubmit={submit} className="flex flex-1 flex-col justify-center gap-4 px-6 py-10">
      <Logo width={160} />
      <h1 className="m-0 text-center font-display text-2xl font-semibold">La cuenta de casa</h1>
      <label className="flex flex-col gap-1.5 text-sm font-extrabold">Correo
        <input className={input} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-extrabold">Contraseña
        <input className={input} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {msg && <div role="alert" className="text-sm font-bold text-accent-dark"><ProblemText p={msg} /></div>}
      <button type="submit" className={btnPrimary} disabled={busy}>Entrar</button>
    </form>
  )
}
