// Pantallas de los peques: sus retos, pedir el premio y candado abierto.
// «big» es la versión de Lain: mayúsculas, pocas palabras, iconos y botones enormes.
import { useEffect, useState } from 'react'
import { adults, byOrder, freeTasks, groupByZone, iconOf, kidDay, logOf, type Reto } from '../lib/logic.ts'
import type { Task } from '../lib/types.ts'
import type { Member } from '../lib/types.ts'
import { useStore } from '../store.tsx'
import { Avatar, h3, Icon, Page, PinSheet, Sheet, Star } from '../ui.tsx'

const say = (text: string) => {
  if (!('speechSynthesis' in window)) return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'es-ES'
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(u)
}

function ExitButton() {
  return (
    <a href="#/" aria-label="Salir" className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-white">
      <Icon name="exit" />
    </a>
  )
}

export function Kid() {
  const store = useStore()
  const { data, day, requestUnlock } = store
  const me = store.me!
  const big = me.view === 'simple'
  const d = kidDay(data, me, day)
  const [picking, setPicking] = useState(false)
  const [pinFor, setPinFor] = useState<Member | null>(null)

  // Con todo hecho, el premio se pide solo: así los adultos lo ven también en su móvil.
  const ask = d.allDone && !d.unlock
  useEffect(() => { if (ask) requestUnlock(me.id) }, [ask, me.id, requestUnlock])

  const reward = data.rewards.find((r) => r.member_id === me.id)
  const wrap = `${big ? 'font-display tracking-[1px] uppercase' : ''}`
  const complete = (r: Reto) => {
    if (r.challengeId) store.toggleChallenge(me.id, r.challengeId)
    else if (r.task) store.doneTask(r.task, me.id)
    else if (r.pick) setPicking(true)
  }

  // ── Candado abierto ──
  if (d.unlock?.status === 'approved') {
    const okBy = data.members.find((m) => m.id === d.unlock!.approved_by)?.name
    const extras = reward?.extra && d.granted < reward.cap_minutes ? freeTasks(data, day, me.id) : []
    const mine = data.tasks.filter((t) => logOf(data, t, day)?.status === 'claimed' && logOf(data, t, day)?.member_id === me.id)
    const extraRow = (t: Task, claimed: boolean) => (
      <div key={t.id} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-chip text-accent"><Icon name={iconOf(data, t)} /></div>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] leading-5 font-extrabold">{t.name}</div>
          <div className="text-[13px] leading-[18px] font-bold text-accent-dark">+{t.minutes} min de ocio</div>
        </div>
        <button type="button" onClick={() => (claimed ? store.doneTask(t, me.id) : store.claimTask(t, me.id))}
          className={`h-11 rounded-xl px-3.5 text-sm font-extrabold ${claimed ? 'bg-accent text-white' : 'border-2 border-accent bg-white text-accent'}`}>
          {claimed ? 'Hecha' : 'Me la pido'}
        </button>
      </div>
    )
    if (big) {
      return (
        <div className={`flex flex-1 flex-col items-center gap-4 bg-accent px-5 pt-12 pb-7 text-white ${wrap}`}>
          <a href="#/" aria-label="Salir" className="self-end text-white"><Icon name="exit" size={28} /></a>
          <div className="flex size-40 items-center justify-center rounded-full bg-white text-accent"><Icon name="unlock" size={96} label="Candado abierto" /></div>
          <div className="flex gap-3" role="img" aria-label={`${d.retos.length} de ${d.retos.length} retos hechos`}>
            {d.retos.map((r) => <Star key={r.key} on size={48} />)}
          </div>
          <h1 className="m-0 text-center text-[40px] leading-[46px] font-semibold">¡Candado abierto!</h1>
          <div className="flex items-center gap-4 self-stretch rounded-3xl bg-white p-4 text-ink">
            <div className="flex size-20 shrink-0 items-center justify-center rounded-[22px] bg-soft"><Icon name="tv" size={46} /></div>
            <div className="min-w-0 flex-1 text-[26px] leading-8">{d.granted} min {reward?.label}</div>
          </div>
        </div>
      )
    }
    return (
      <Page>
        <header className="flex items-center justify-between gap-3">
          <h1 className="m-0 font-display text-[28px] leading-[34px] font-semibold">Ocio desbloqueado</h1>
          <ExitButton />
        </header>
        <section className="flex items-center gap-4 rounded-[20px] bg-accent p-4 text-white">
          <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-white text-accent"><Icon name="unlock" size={36} label="Candado abierto" /></div>
          <div className="flex flex-col">
            <div className="text-sm font-bold">{me.name}, hoy tienes</div>
            <div className="font-display text-4xl leading-10 font-semibold">{d.granted} min</div>
            <div className="text-[13px] font-bold">Con el OK de {okBy}</div>
          </div>
        </section>
        <section className="flex flex-col rounded-[20px] bg-white px-3.5 py-2">
          <h2 className="m-0 py-1.5 text-[15px] font-extrabold">Tus {d.retos.length} retos de hoy</h2>
          {d.retos.map((r) => (
            <div key={r.key} className="flex min-h-10 items-center gap-2.5 border-t border-chip">
              <Icon name="check" size={18} stroke={3} className="text-accent" />
              <div className="flex-1 text-sm font-extrabold">{r.name}</div>
              {r.minutes && <div className="text-[13px] text-muted">{r.minutes} min</div>}
            </div>
          ))}
        </section>
        {reward?.extra && (
          <section className="flex flex-col gap-2">
            <h2 className="m-0 text-[15px] font-extrabold">¿Quieres más tiempo?</h2>
            <div className="text-[13px] text-muted">
              Cada tarea extra suma sus minutos de ocio. Tope de hoy: {reward.cap_minutes} min.
              {d.granted >= reward.cap_minutes && ' Ya has llegado al tope.'}
            </div>
            {mine.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className={h3}>Te las has pedido</h3>
                {mine.sort(byOrder).map((t) => extraRow(t, true))}
              </div>
            )}
            {groupByZone(data, extras).map(({ zone, tasks }) => (
              <div key={zone.id} className="flex flex-col gap-2">
                <h3 className={h3}>{zone.name}</h3>
                {tasks.map((t) => extraRow(t, false))}
              </div>
            ))}
          </section>
        )}
      </Page>
    )
  }

  // ── Todo hecho: pedir el premio ──
  if (d.allDone) {
    const denied = d.unlock?.status === 'denied'
    return (
      <div className={`flex flex-1 flex-col items-center gap-3 px-5 pt-10 pb-7 ${wrap}`}>
        <div className="self-end"><ExitButton /></div>
        <svg width={big ? 140 : 110} height={big ? 140 : 110} viewBox="0 0 24 24" role="img" aria-label="Estrella pendiente del OK">
          <path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z" fill="#FDE7EC" stroke="#D42A50" strokeWidth="1.2" strokeLinejoin="round" strokeDasharray="2 1.6" />
        </svg>
        <h1 className={`m-0 text-center font-display font-semibold ${big ? 'text-[42px] leading-[48px]' : 'text-[32px] leading-10'}`}>
          {denied ? 'Todavía no' : '¡Todo hecho!'}
        </h1>
        <div className={`text-center ${big ? 'text-[28px] leading-[34px]' : 'text-lg font-extrabold'}`}>
          {denied ? 'Habla con papá o mamá' : 'Pide tu premio'}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3.5 self-stretch">
          {adults(data).map((a) => (
            <button key={a.id} type="button" onClick={() => setPinFor(a)}
              className={`flex flex-col items-center justify-center gap-3 rounded-[28px] bg-white ${big ? 'h-[180px]' : 'h-[150px]'}`}>
              <Avatar m={a} size={big ? 96 : 72} />
              <span className={big ? 'text-[26px] leading-[30px]' : 'font-display text-xl font-semibold'}>{a.name}</span>
            </button>
          ))}
        </div>
        <div className="mt-auto text-center font-sans text-[13px] leading-[18px] font-bold tracking-normal text-muted normal-case">
          Para adultos: toca tu nombre y pon el PIN para desbloquear su premio aquí mismo. También puedes darle el OK desde tu móvil, en Ocio.
        </div>
        {pinFor && (
          <PinSheet member={pinFor} reason={`PIN para abrir el premio de ${me.name}`} onClose={() => setPinFor(null)}
            onOk={() => { store.approveUnlock(me.id, pinFor.id); setPinFor(null) }} />
        )}
      </div>
    )
  }

  // ── Mis retos ──
  const left = d.retos.length - d.doneCount
  const next = d.retos.find((r) => !r.done)
  const options = freeTasks(data, day, me.id)
  return (
    <div className={`flex flex-1 flex-col gap-4 px-5 pt-5 pb-7 ${wrap}`}>
      <header className="flex items-center gap-4">
        <Avatar m={me} size={big ? 72 : 56} />
        <h1 className={`m-0 flex-1 font-display font-semibold ${big ? 'text-4xl leading-[42px]' : 'text-[28px] leading-[34px]'}`}>Hola, {me.name}</h1>
        <ExitButton />
      </header>
      {d.activities.length > 0 && (
        <div className="rounded-2xl bg-white px-4 py-3 text-sm font-extrabold">Hoy tienes: {d.activities.join(', ')}</div>
      )}
      {!d.retos.length && <div className="rounded-3xl bg-white p-5 text-center text-lg">Hoy no hay retos</div>}
      {d.retos.map((r) => {
        const focus = r === next
        if (r.items) {
          // «Antes de jugar»: una tarjeta con sus cosas pequeñas, que se marcan una a una.
          const pending = r.items.filter((i) => !i.done).length
          return (
            <div key={r.key} style={focus ? { borderColor: me.accent } : undefined}
              className={`flex flex-col gap-1 rounded-3xl border-[3px] bg-white ${big ? 'p-4' : 'p-3'} ${focus ? '' : 'border-transparent'}`}>
              <div className={`flex items-center pb-1 ${big ? 'gap-4' : 'gap-3'}`}>
                <div className={`flex shrink-0 items-center justify-center bg-soft ${big ? 'size-20 rounded-[22px]' : 'size-14 rounded-2xl'}`}
                  style={focus ? { background: me.color } : undefined}>
                  <Icon name="list" size={big ? 46 : 30} />
                </div>
                <div className={`min-w-0 flex-1 ${big ? 'text-2xl leading-[30px]' : 'text-[17px] leading-6 font-extrabold'}`}>
                  {r.name}
                  {!big && <div className="text-[13px] font-semibold text-muted">{r.done ? 'Todo hecho' : pending === 1 ? 'Falta 1' : `Faltan ${pending}`}</div>}
                </div>
                {r.done ? (
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                    <Icon name="check" size={28} stroke={3.5} label="Hecho" />
                  </span>
                ) : big ? (
                  <button type="button" aria-label="Escuchar la lista" onClick={() => say(`${r.name}: ${r.items!.map((i) => i.name).join(', ')}`)}
                    className="flex size-12 shrink-0 items-center justify-center rounded-full bg-bg">
                    <Icon name="sound" size={26} />
                  </button>
                ) : null}
              </div>
              {r.items.map((it) => (
                <div key={it.challengeId} className="flex items-center gap-2 border-t border-chip">
                  <button type="button" aria-pressed={it.done} onClick={() => store.toggleChallenge(me.id, it.challengeId)}
                    className={`flex min-w-0 flex-1 items-center text-left ${big ? 'min-h-16 gap-4' : 'min-h-12 gap-3'}`}>
                    <span className={`flex shrink-0 items-center justify-center rounded-full border-[3px] ${big ? 'size-10' : 'size-8'} ${it.done ? 'border-accent bg-accent text-white' : 'border-line bg-white'}`}>
                      {it.done && <Icon name="check" size={big ? 22 : 18} stroke={3.5} />}
                    </span>
                    <span className={`min-w-0 flex-1 ${big ? 'text-[22px] leading-7' : 'text-[15px] font-extrabold'} ${it.done ? 'text-muted line-through' : ''}`}>{it.name}</span>
                  </button>
                  {big && (
                    <button type="button" aria-label={`Escuchar ${it.name}`} onClick={() => say(it.name)}
                      className="flex size-12 shrink-0 items-center justify-center rounded-full bg-bg"><Icon name="sound" size={26} /></button>
                  )}
                </div>
              ))}
            </div>
          )
        }
        return (
          <div key={r.key} style={focus ? { borderColor: me.accent } : undefined}
            className={`flex flex-col gap-3.5 rounded-3xl border-[3px] bg-white ${big ? 'p-4' : 'p-3'} ${focus ? '' : 'border-transparent'}`}>
            <div className={`flex items-center ${big ? 'gap-4' : 'gap-3'}`}>
              <div className={`flex shrink-0 items-center justify-center bg-soft ${big ? 'size-20 rounded-[22px]' : 'size-14 rounded-2xl'}`}
                style={focus ? { background: me.color } : undefined}>
                <Icon name={r.icon} size={big ? 46 : 30} />
              </div>
              <div className={`min-w-0 flex-1 ${big ? 'text-2xl leading-[30px]' : 'text-[17px] leading-6 font-extrabold'}`}>
                {r.name}
                {!big && r.minutes && <div className="text-[13px] font-semibold text-muted">{r.minutes} min</div>}
              </div>
              {r.done ? (
                <button type="button" disabled={!r.challengeId} onClick={() => complete(r)} aria-label={r.challengeId ? `Deshacer ${r.name}` : undefined}
                  className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                  <Icon name="check" size={28} stroke={3.5} label="Hecho" />
                </button>
              ) : big ? (
                <button type="button" aria-label="Escuchar el reto" onClick={() => say(r.name)} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-bg">
                  <Icon name="sound" size={26} />
                </button>
              ) : null}
            </div>
            {!r.done && (focus || !big) && (
              <button type="button" onClick={() => complete(r)} disabled={r.pick && !options.length}
                style={{ background: me.accent, color: me.accent === '#FF6FB5' ? '#2E3138' : undefined }}
                className={`flex items-center justify-center gap-3 font-semibold text-white disabled:opacity-50 ${big ? 'h-[72px] rounded-[22px] text-[28px] tracking-[1px]' : 'h-12 rounded-[14px] text-base font-extrabold'}`}>
                <Icon name="check" size={big ? 28 : 20} stroke={3.5} />
                {r.pick ? (options.length ? 'Elegir tarea' : 'No quedan tareas libres') : 'Ya está'}
              </button>
            )}
          </div>
        )
      })}
      {d.retos.length > 0 && (
        <div className="mt-auto flex flex-col items-center gap-3 rounded-3xl bg-ink p-5 text-white">
          <Icon name="lock" size={big ? 64 : 44} stroke={1.8} label="Candado cerrado" />
          <div className="flex gap-3" role="img" aria-label={`${d.doneCount} de ${d.retos.length} retos hechos`}>
            {d.retos.map((r) => <Star key={r.key} on={r.done} size={big ? 44 : 32} />)}
          </div>
          <div className={`text-center font-display font-semibold ${big ? 'text-3xl leading-9' : 'text-xl'}`}>
            {left === 1 ? 'Falta 1 reto' : `Faltan ${left} retos`}
          </div>
        </div>
      )}
      {picking && (
        <Sheet title={big ? '¿Qué has hecho?' : '¿Qué tarea has hecho?'} big={big} onClose={() => setPicking(false)}
          action={big && (
            <button type="button" aria-label="Escuchar" onClick={() => say('¿Qué has hecho?')}
              className="flex size-12 items-center justify-center rounded-full bg-white"><Icon name="sound" size={26} /></button>
          )}>
          <div className="flex flex-col gap-2">
            {groupByZone(data, options).map(({ zone, tasks }) => (
              <div key={zone.id} className="flex flex-col gap-2">
                <h3 className={big ? 'm-0 mt-2 pl-1 text-lg font-semibold text-muted' : h3}>{zone.name}</h3>
                {tasks.map((t) => {
                  const pick = () => { store.doneTask(t, me.id); setPicking(false) }
                  if (big) {
                    // Vista de Lain: icono grande, nombre en mayúsculas y botón para escucharlo.
                    return (
                      <div key={t.id} className="flex items-center gap-2 rounded-3xl bg-white p-2.5">
                        <button type="button" onClick={pick} className="flex min-h-20 min-w-0 flex-1 items-center gap-4 text-left">
                          <span className="flex size-16 shrink-0 items-center justify-center rounded-[20px] bg-soft"><Icon name={iconOf(data, t)} size={38} /></span>
                          <span className="min-w-0 flex-1 text-[22px] leading-7">{t.name}</span>
                        </button>
                        <button type="button" aria-label={`Escuchar ${t.name}`} onClick={() => say(t.name)}
                          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-bg"><Icon name="sound" size={26} /></button>
                      </div>
                    )
                  }
                  return (
                    <button key={t.id} type="button" onClick={pick} className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-3 text-left">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-chip text-accent"><Icon name={iconOf(data, t)} /></span>
                      <span className="flex-1 text-[15px] font-extrabold">{t.name}</span>
                      <span className="text-[13px] text-muted">{t.minutes} min</span>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  )
}
