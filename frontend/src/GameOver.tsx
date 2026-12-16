import { useRef, useState } from 'react'
import { causeOfDeath, notebookStore, useNotebook } from './notebook/runtime'
import { SURVIVOR_IDS, type Survivor } from './notebook/model'
import { characterStore } from './state/characterStore'
import './game-over.css'

const paths = {
  restart: 'M12 2A10 10 0 1 1 2 13H5A7 7 0 1 0 12 5V9L4 4L12 0Z',
  log: 'M2 14H8V22H2ZM9 3H15V22H9ZM16 8H22V22H16Z',
  menu: 'M0 10L12 0L24 10L22 12L12 4L2 12ZM4 12L12 6L20 12V22H14V15H10V22H4Z',
  water: 'M12 0C10 6 3 11 3 15A9 9 0 0 0 21 15C21 10 14 5 12 0ZM18 14Q19 21 11 21Q17 20 18 14Z',
  food: 'M0 10H24Q23 18 15 20V22H9V20Q1 18 0 10ZM6 8Q9 6 6 4Q4 2 8 0Q7 2 9 4Q11 7 6 8ZM14 8Q17 6 14 4Q12 2 16 0Q15 2 17 4Q19 7 14 8Z',
  cross: 'M9 1H15V9H23V15H15V23H9V15H1V9H9Z',
}
function Icon({ kind }: { kind: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path fill="currentColor" d={paths[kind]} />
    </svg>
  )
}

function epitaph(s: Survivor) {
  const cause = causeOfDeath(s)
  if (cause === 'the blast') return 'The hatch closed before ' + s.name + ' reached it.'
  if (cause === 'dehydration') return `Died of dehydration after ${s.daysWithoutWater} days without water.`
  if (cause === 'starvation') return `Died of starvation after ${s.daysWithoutFood} days without food.`
  return cause ? `Died of ${cause}.` : 'Cause of death unknown.'
}

function restart() {
  characterStore.reset()
  notebookStore.restart()
}

export default function GameOver() {
  const { survivors, day } = useNotebook()
  const finalDay = Math.max(...survivors.map((s) => s.deathDay ?? day))
  const panel = useRef<HTMLDialogElement>(null)
  const [log, setLog] = useState(false)
  function open(showLog: boolean) {
    setLog(showLog)
    panel.current?.showModal()
  }
  return (
    <main className="memorial">
      <section className="memorial-scene">
        <h1 aria-label={`Game over. You survived Day ${finalDay}`}>
          {finalDay} {finalDay === 1 ? 'day' : 'days'}
        </h1>
        {survivors.map((s) => {
          const slot = SURVIVOR_IDS.indexOf(s.id)
          const cause = causeOfDeath(s)
          return (
            <article key={s.id}>
              <h2 style={{ left: [18.2, 39, 60.5, 81.8][slot] + '%' }}>{s.name}</h2>
              <div className="epitaph" style={{ left: [12.3, 36.4, 63.3, 87.7][slot] + '%' }}>
                <Icon kind={cause === 'dehydration' ? 'water' : cause === 'starvation' ? 'food' : 'cross'} />
                <span>{epitaph(s)}</span>
              </div>
            </article>
          )
        })}
        <button style={{ left: '30.2%' }} onClick={restart}>
          <Icon kind="restart" />
          Try Again
        </button>
        <button style={{ left: '49.7%' }} onClick={() => open(true)}>
          <Icon kind="log" />
          Survival Log
        </button>
        <button style={{ left: '68.5%' }} onClick={() => location.assign('/')}>
          <Icon kind="menu" />
          Main Menu
        </button>
      </section>
      <dialog ref={panel} aria-labelledby="journal-heading">
        <h2 id="journal-heading">{log ? 'Survival Log' : 'The Underground'}</h2>
        {log ? (
          [...survivors]
            .sort((a, b) => (a.deathDay ?? day) - (b.deathDay ?? day))
            .map((s) => (
              <p key={s.id}>
                {s.deathDay && `Day ${s.deathDay} · `}
                {s.name}
                <br />
                {epitaph(s)}
              </p>
            ))
        ) : (
          <>
            <button onClick={restart}>New Game</button>
            <button onClick={() => setLog(true)}>Survival Log</button>
          </>
        )}
        <button onClick={() => panel.current?.close()}>Back to Results</button>
      </dialog>
    </main>
  )
}
