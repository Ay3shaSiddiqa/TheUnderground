import { Exposure, HealthBar } from './Exposure'
import { memo, useEffect, useRef } from 'react'
import { command, type Trip } from './notebook/runtime'
import { ITEM_NAMES, type ItemId, SURVIVOR_IDS, nameFor } from './notebook/model'
import { sound } from './sound'
const art = (index: number) => '/assets/house/' + index + '.webp'
const icon = (id: number) => (id > 100 ? art(id - 89) : '/assets/ui/journal/' + id + '.webp')
const label = (id: number) => (id > 100 ? nameFor(SURVIVOR_IDS[id - 101]) : ITEM_NAMES[id as ItemId])
const pos = (x: number, z: number) => ({
  left: ((x + 0.5) / 18) * 100 + '%',
  top: ((z + 0.5) / 14) * 100 + '%',
})
// Floor and wall geometry come from the same tile centers as the Java collision map.
const Floor = memo(function Floor({ map, ruins }: { map: string; ruins: boolean }) {
  const tiles: number[][] = JSON.parse(map)
  return (
    <svg className="floor" viewBox="0 0 1080 756" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id="wood" width="144" height="54" patternUnits="userSpaceOnUse">
          <path fill={ruins ? '#805c43' : '#bf8c59'} d="M0 0H144V54H0Z" />
          <path
            stroke="#492916"
            opacity=".52"
            d="M0 0H144M0 18H144M0 36H144M0 54H144M25 0V18M87 18V36M131 36V54M7 14h26m19 8h25m20 27h35"
          />
          <path stroke="#ffde98" opacity=".35" d="M0 2H144M0 20H144M0 38H144M42 14h50M20 28h12" />
        </pattern>
        <pattern id="tile" width="62" height="62" patternUnits="userSpaceOnUse">
          <path fill={ruins ? '#716957' : '#b7a882'} d="M0 0H62V62H0Z" />
          <path fill={ruins ? '#454943' : '#737d6b'} d="M0 0H31V31H0ZM31 31H62V62H31Z" />
        </pattern>
        <pattern id="paper" patternUnits="userSpaceOnUse" width="420" height="310">
          <image href="/assets/ui/journal/book.webp" x="-180" y="-190" width="790" height="1060" />
        </pattern>
        <radialGradient id="shade">
          <stop offset=".52" stopColor="#fdb864" stopOpacity=".05" />
          <stop offset="1" stopColor="#210e06" stopOpacity=".58" />
        </radialGradient>
      </defs>
      <path fill="url(#wood)" d="M0 0H1080V756H0Z" />
      <path fill="url(#tile)" d="M536 0H1080V324H536Z" />
      <g stroke="#512917" strokeWidth="6">
        <rect x="135" y="106" width="252" height="165" rx="8" fill="#8f4833" />
        <rect x="670" y="430" width="280" height="191" rx="7" fill="#63694f" />
      </g>
      <path
        stroke="#e9b66a"
        strokeWidth="3"
        strokeDasharray="8 5"
        fill="none"
        d="M145 116H377V261H145ZM680 440H940V611H680Z"
      />
      {ruins &&
        Array.from({ length: 31 }, (_, i) => (
          <g
            key={i}
            transform={`translate(${((i * 317) % 991) + 45} ${((i * 157) % 630) + 69}) rotate(${i * 213})`}
          >
            <path
              d="M-40 -25L-4 -2L-13 1L4 9L17 44M0 7L17 9L29 26"
              stroke="#23140c"
              fill="none"
              strokeWidth="2"
            />
            <path d="M-11 -9l5 9 -13 2zM0 15l-9 7 -2 -6zM-27 12l8 1 -4 -7z" fill="#504135" stroke="#201815" />
          </g>
        ))}
      {tiles.flatMap((row, z) =>
        row.map((v, x) =>
          v === 1 ? (
            <g key={x + ',' + z} transform={`translate(${x * 60} ${z * 54})`}>
              <rect y="-6" width="61" height="69" fill="#210d06" opacity=".36" />
              <rect
                width="60"
                height="54"
                fill={ruins ? '#49362d' : '#814831'}
                stroke="#2c170e"
                strokeWidth="3"
              />
              <rect
                y="-10"
                width="60"
                height="44"
                fill={ruins ? '#574639' : '#a36e48'}
                stroke="#2c170e"
                strokeWidth="3"
              />
              <path d="M1 -6H59M1 31H57" stroke="#dfa66d" opacity=".7" strokeWidth="2" />
              {(ruins || (x + z) % 4 === 0) && (
                <path
                  d="M14 -8L23 8L17 13L36 34L34 48M19 12L39 9"
                  stroke="#332017"
                  strokeWidth="2"
                  fill="none"
                />
              )}
            </g>
          ) : v === 3 ? (
            <g key={x + ',' + z}>
              <circle cx={60 * x + 30} cy={54 * z + 26} r="28" fill="#ccd64c99" />
              <text x={60 * x + 9} y={54 * z + 40} fontSize="43" fill="#332014">
                ☢
              </text>
            </g>
          ) : null,
        ),
      )}
      <path fill="url(#paper)" opacity=".27" style={{ mixBlendMode: 'multiply' }} d="M0 0H1080V756H0Z" />
      <path fill="url(#shade)" d="M0 0H1080V756H0Z" />
    </svg>
  )
})
const dirs: Record<string, number[]> = {
  w: [0, -1],
  a: [-1, 0],
  s: [0, 1],
  d: [1, 0],
  arrowup: [0, -1],
  arrowleft: [-1, 0],
  arrowdown: [0, 1],
  arrowright: [1, 0],
}
export default function House({ trip: t, paused }: { trip: Trip; paused: boolean }) {
  const current = useRef(t)
  const nearbyEnemy = t.enemies.some((enemy) => enemy.state === 'ATTACKING' || enemy.state === 'CHASING')
  useEffect(() => {
    if (nearbyEnemy && !paused) sound('creature')
  }, [nearbyEnemy, paused])
  current.current = t
  const ruins = t.mode === 'EXPEDITION',
    seconds = Math.ceil(t.remainingMs / 1000)
  const hatch = t.tiles[t.z][t.x] === 4
  const nearby = t.loot
    .filter((l) => Math.abs(l.x - t.x) + Math.abs(l.z - t.z) <= 1)
    .sort((a, b) => Math.abs(a.x - t.x) + Math.abs(a.z - t.z) - Math.abs(b.x - t.x) - Math.abs(b.z - t.z))[0]
  const used = t.slots.filter(Boolean).length
  useEffect(() => {
    if (paused) return
    sound(seconds <= 10 ? 'alarm' : 'tick')
    if (seconds <= 10) {
      const pulse = window.setTimeout(() => sound('tick'), 500)
      return () => clearTimeout(pulse)
    }
  }, [seconds, paused])
  useEffect(() => {
    if (!paused) sound('step')
  }, [t.x, t.z, paused])
  useEffect(() => {
    if (paused) return
    let alive = true,
      timer: number
    const poll = async () => {
      await command('state')
      if (alive) timer = window.setTimeout(poll, 82)
    }
    timer = window.setTimeout(poll, 80)
    const pressed = new Set<string>()
    function move() {
      const [x, z] = dirs[[...pressed].at(-1) ?? ''] ?? [0, 0]
      void command('move', { x, z })
    }
    function stop() {
      if (pressed.size) {
        pressed.clear()
        move()
      }
    }
    function key(e: KeyboardEvent) {
      const k = e.key.toLowerCase()
      if (dirs[k]) {
        e.preventDefault()
        if (e.repeat) return
        if (e.type === 'keydown') pressed.add(k)
        else pressed.delete(k)
        move()
        return
      }
      if (e.type !== 'keydown' || e.repeat) return
      if (k === 'e' || k === ' ') {
        e.preventDefault()
        void command('take')
        sound('grab')
      }
      if (k === 'enter') {
        e.preventDefault()
        void command('exit')
        sound('hatch')
      }
      if (k === 'f') void command('use')
      if (k === 'q') void command('drop', { id: current.current.selectedItem })
      if (/^[0-8]$/.test(k)) void command('select', { id: current.current.slots[+k - 1] || 0 })
    }
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', stop)
    return () => {
      alive = false
      clearTimeout(timer)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', stop)
    }
  }, [paused])
  return (
    <main className={'house stage ' + (ruins ? 'ruins' : '')}>
      <div
        className={
          'rooms ' +
          (t.notice.startsWith('Map reveals')
            ? 'charted'
            : t.notice.startsWith('Flashlight reveals')
              ? 'lit'
              : '')
        }
      >
        <Floor map={JSON.stringify(t.tiles)} ruins={ruins} />
        {t.tiles[2][2] === 2 && t.tiles[2][3] === 2 && (
          <img className="furniture sofa" style={pos(2.5, 2)} src={art(ruins ? 4 : 0)} alt="" />
        )}
        {[
          [2, 2],
          [3, 2],
          [13, 9],
          [13, 10],
        ].map(
          ([x, z]) =>
            t.tiles[z][x] === 2 &&
            !(z === 2 && t.tiles[2][2] === 2 && t.tiles[2][3] === 2) &&
            !(x === 13 && t.tiles[10][13] === 2 && t.tiles[9][13] === 2) && (
              <img key={x + '-' + z} className="wreck" style={pos(x, z)} src={art(6)} alt="" />
            ),
        )}
        {t.tiles[10][13] === 2 && t.tiles[9][13] === 2 && (
          <img className="furniture" style={pos(13, 9.5)} src={art(ruins ? 6 : 1)} alt="" />
        )}
        {[
          [8, 1, 1],
          [16, 0, 3],
          [6, 13, 2],
          [0, 8, 1],
          [10, 13, 1],
        ].map(([x, z, id]) => (
          <img key={x} className="fixture" style={pos(x, z)} src={art(ruins ? 5 : id)} alt="" />
        ))}
        {ruins &&
          [
            [8, 4],
            [5, 6],
            [15, 6],
            [1, 12],
            [16, 2],
          ].map(([x, z]) => <img key={x} className="wreck" style={pos(x, z)} src={art(6)} alt="" />)}
        <img className="exit" style={pos(2, 12)} src={art(8)} alt="Bunker hatch" />
        <span className="hatch-mark" style={pos(2, 12)}>
          HATCH
        </span>
        {t.loot.map((l) => (
          <img
            className={'loot ' + (l.itemId > 100 ? 'friend ' : '') + (nearby?.id === l.id ? 'close' : '')}
            key={l.id}
            style={pos(l.x, l.z)}
            src={l.crate ? art(7) : icon(l.itemId)}
            alt={l.crate ? 'Crate' : label(l.itemId)}
          />
        ))}
        {t.enemies.map((e) => (
          <img
            key={e.id}
            alt={e.type}
            className={'enemy ' + e.type + ' ' + e.state}
            src={art(e.type === 'HOUND' ? 9 : e.type === 'RAT' ? 11 : 10)}
            style={pos(e.x, e.z)}
          />
        ))}
        <img className="actor" src={art(11 + t.actorId)} style={pos(t.x, t.z)} alt={label(100 + t.actorId)} />
      </div>
      <aside>
        <div className={'watch ' + (seconds <= 10 ? 'urgent' : '')}>{seconds}</div>
        <h2>{label(100 + t.actorId)}</h2>
        <div>{ruins ? 'Health ' + t.health : 'Rescued ' + t.rescued.length + ' / 3'}{ruins && <HealthBar health={t.health} />}</div>
        <div className="slots">
          {t.slots.map((id, i) => (
            <button
              key={i}
              onClick={() => command('select', { id })}
              aria-label={id ? label(id) : 'Empty slot'}
              className={id && id === t.selectedItem ? 'chosen' : ''}
            >
              {id > 0 && <img src={icon(id)} alt="" />}
            </button>
          ))}
        </div>
        <div>{t.capacity - used} free slots</div>
        <div className="prompt">
          {hatch
            ? 'E · Deposit\nEnter · Go below'
            : nearby
              ? 'E · ' +
                (nearby.crate ? (nearby.locked ? 'Locked crate' : 'Open crate') : label(nearby.itemId))
              : 'W A S D · Move\nE · Pick up'}
        </div>
        <div className="help">
          {t.selectedItem > 0 && <div>{label(t.selectedItem)}</div>}
          {ruins
            ? '1–8 · Equip   F · Use\nQ · Drop   0 · Hands'
            : 'People take two slots.\nReturn before zero.'}
        </div>
        <p>{t.notice.replace(/Collected (\d+)/, (_, i) => 'Collected ' + label(+i))}</p>
      </aside>
      {!paused && <Exposure ruins={ruins} remaining={t.remainingMs} />}
    </main>
  )
}
