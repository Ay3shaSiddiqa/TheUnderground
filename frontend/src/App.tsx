import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { command, preview, useCampaign, useNotebook } from './notebook/runtime'
import { mixer, mix, sound, unlock, ambience } from './sound'
import './notebook/notebook.css'
import './game.css'
const Bunker = lazy(() => import('./Bunker'))
const Scavenging = lazy(() => import('./scavenge/Scavenging'))
const House = lazy(() => import('./House'))
const GameOver = lazy(() => import('./GameOver'))
const DeveloperPanel = import.meta.env.DEV ? lazy(() => import('./dev/DeveloperPanel')) : null
// Native image cursors can fall back to the system arrow near the viewport edges.
function MenuHand() {
  const hand = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const image = hand.current!
    const root = document.documentElement
    const hide = () => root.classList.remove('menu-hand-active')
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !image.naturalWidth) return hide()
      const { clientX: x, clientY: y } = event
      image.style.transform = `translate3d(${x - 2}px, ${y - 2}px, 0)`
      root.classList.add('menu-hand-active')
    }
    window.addEventListener('pointermove', move, true)
    root.addEventListener('pointerleave', hide)
    window.addEventListener('blur', hide)
    return () => {
      hide()
      window.removeEventListener('pointermove', move, true)
      root.removeEventListener('pointerleave', hide)
      window.removeEventListener('blur', hide)
    }
  }, [])
  return <img ref={hand} className="menu-hand" src="/assets/ui/journal/hand.png" alt="" draggable={false} />
}

function Results() {
  const n = useNotebook()
  const living = n.survivors.filter((s) => s.alive),
    rescued = n.ending !== 'FORGOTTEN'
  const [history, show] = useState(false)
  const [details, setDetails] = useState(false)
  if (rescued && !details)
    return (
      <main className="stage victory">
        <button onClick={() => setDetails(true)} aria-label="View results">
          <img src="/assets/house/victory.png" alt="Not dead by dinner! 30 days survived" />
          <span>View results ›</span>
        </button>
      </main>
    )
  return (
    <main className={'stage dawn ' + (rescued ? '' : 'forgotten')}>
      <div className="results">
        <small>
          DAY {n.day} · {living.length} OF 4 {rescued ? 'RESCUED' : 'STILL HERE'}
        </small>
        <h1>{rescued ? (living.length === 4 ? 'All together' : 'Above ground') : 'No signal'}</h1>
        <p>
          {rescued
            ? n.ending === 'MILITARY_RESCUE'
              ? 'The crew spotted our signal. The pilot asked if we had luggage.'
              : 'Our neighbour kept the promise. We met at the mark on the map.'
            : 'The last rescue window closed. Tomorrow we make our own plans.'}
        </p>
        <p>
          {living.map((s) => s.name).join(', ')} · {n.inventory[1]} meals · {n.inventory[2]} drinks
        </p>
        {n.survivors
          .filter((s) => !s.alive)
          .map((s) => (
            <div key={s.id}>
              In memory of {s.name} · Day {s.deathDay} · {s.cause}
            </div>
          ))}
        {rescued && <button onClick={() => setDetails(false)}>Back</button>}
        <button onClick={() => show(true)}>Survival log</button>{' '}
        <button onClick={() => location.assign('/')}>Main menu</button>
      </div>
      {living.map((s, i) => (
        <img
          key={s.id}
          alt={s.name}
          style={{ right: 2 + i * 8 + '%', height: 25 + (i % 2) * 3 + '%' }}
          src={'/assets/house/' + (12 + n.survivors.indexOf(s)) + '.webp'}
        />
      ))}
      {history && (
        <div className="shade">
          <section className="paper">
            <h2>Survival log</h2>
            <div className="log">
              {n.log?.map((v, i) => (
                <p key={i}>{v}</p>
              ))}
            </div>
            <button onClick={() => show(false)}>Back</button>
          </section>
        </div>
      )}
    </main>
  )
}
function Below() {
  const n = useNotebook()
  if (n.survivors.length && n.survivors.every((s) => !s.alive)) return <GameOver />
  if (n.ending) return <Results key={n.ending} />
  return <Bunker />
}
function Settings({ resume }: { resume: () => void }) {
  const [, render] = useState(0)
  return (
    <div className="shade">
      <section className="paper">
        <h2>Time out</h2>
        {(['master', 'ambient', 'music', 'effects'] as const).map((k) => (
          <label key={k}>
            {k}
            <input
              type="range"
              min="0"
              max="1"
              step=".01"
              value={mixer[k]}
              onChange={(e) => {
                mixer[k] = +e.target.value
                mix()
                render((v) => v + 1)
              }}
            />
          </label>
        ))}
        <button
          onClick={() => {
            mixer.mute = !mixer.mute
            mix()
            render((v) => v + 1)
          }}
        >
          {mixer.mute ? 'Unmute' : 'Mute'}
        </button>
        <button onClick={resume}>Resume</button>
        <button onClick={() => location.assign('/')}>Save &amp; leave</button>
      </section>
    </div>
  )
}
export default function App() {
  const { data, error } = useCampaign()
  const [page, setPage] = useState<'menu' | 'game'>(preview ? 'game' : 'menu')
  const active = page === 'game' && !preview
  const paused = !!data?.paused
  const phase =
    page !== 'game'
      ? 'menu'
      : paused
        ? 'pause'
        : data?.opening || data?.trip
          ? data.opening?.mission || data.trip?.mode === 'EXPEDITION' ? 'expedition' : 'house'
          : data?.ending
            ? data.ending === 'DECEASED'
              ? 'loss'
              : 'win'
            : 'bunker'
  useEffect(() => {
    ambience(phase)
  }, [phase])
  useEffect(() => {
    if (!preview) void command('state')
  }, [])
  useEffect(() => {
    const gesture = () => {
      unlock()
      sound('tap')
    }
    const key = (e: KeyboardEvent) => {
      unlock()
      if (e.key === 'F2' && import.meta.env.DEV && !preview) {
        e.preventDefault()
        location.assign('/?preview=1&panel=1')
      }
      if (e.key === 'Escape' && page === 'game' && !preview && !data?.ending && !e.repeat) {
        if (!paused && document.querySelector('.nb-register:not(.nb-docked),.nb-skip')) return
        void command('pause')
      }
    }
    window.addEventListener('pointerdown', gesture)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointerdown', gesture)
      window.removeEventListener('keydown', key)
    }
  }, [page, paused, data?.ending])
  useEffect(() => {
    if (page !== 'menu') return
    void import('./scavenge/Scavenging')
  }, [page])
  const [starting, setStarting] = useState(false)
  const canResume = !!data?.day && !data.ending
  async function start(fresh: boolean) {
    if (!data || starting) return
    setStarting(true)
    unlock()
    const ready = fresh ? (await command('new')).accepted : !data.paused || (await command('pause')).accepted
    if (ready) setPage('game')
    setStarting(false)
  }
  return (
    <Suspense fallback={<div className="loading">Opening the hatch…</div>}>
      {error ? (
        <div className="shade">
          <section className="paper">
            <p>{error}</p>
            <button onClick={() => location.reload()}>Reconnect</button>
          </section>
        </div>
      ) : page !== 'game' ? (
        <>
          <MenuHand />
          <main className="stage introduction">
            <button className="start-scene" disabled={!data || starting} onClick={() => start(!canResume)}>
              <span>Click to start</span>
            </button>
            {!!data?.day && (
              <button className="save-action" disabled={starting} onClick={() => start(canResume)}>
                {canResume ? 'New game' : 'Last entry'}
              </button>
            )}
          </main>
        </>
      ) : data?.opening ? (
        <Scavenging opening={data.opening} paused={paused} />
      ) : data?.trip ? (
        <House trip={data.trip} paused={paused} />
      ) : (
        <Below />
      )}
      {active && !data?.ending && !error && (
        <>
          {paused ? (
            <Settings resume={() => command('pause')} />
          ) : (
            <button
              className="pause"
              title="Pause and audio (Esc)"
              aria-label="Pause"
              onClick={() => command('pause')}
            >
              Ⅱ
            </button>
          )}
        </>
      )}
      {preview && DeveloperPanel && <DeveloperPanel />}
    </Suspense>
  )
}
