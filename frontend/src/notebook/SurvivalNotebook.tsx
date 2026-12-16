import { sound } from '../sound'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { characterStore } from '../state/characterStore'
import {
  eligible,
  eventForSurvivors,
  ITEM_NAMES,
  ITEM_SLOTS,
  statusFor,
  SURVIVOR_IDS,
  type DiaryEntry,
  type ItemId,
  type NotebookEvent,
  type Section,
  type SurvivorId,
} from './model'
import { notebookStore, useNotebook, depart, preview, choosePerson, chooseItem } from './runtime'
import { ItemIcon, Portrait } from './art'
import './notebook.css'

const sections: Section[] = ['diary', 'rations', 'expedition', 'events']
const equipment: ItemId[] = [3, 4, 5, 6, 7, 8, 12, 13]
const benefit: Partial<Record<ItemId, string>> = {
  3: 'Click to heal after taking damage.',
  4: 'Filters smoke around the embers.',
  5: 'Click to drive off creatures at range.',
  6: 'Click to drive off nearby creatures.',
  7: 'Click to scatter nearby creatures with static.',
  8: 'Click for the direction of nearby loot.',
  12: 'Reduces the distance at which creatures notice you.',
  13: 'Expands the bag to eight slots.',
}
const art = '/assets/ui/journal/'
function Decision({ yes = false }: { yes?: boolean }) {
  return <img className="nb-decision" src={art + (yes ? 'yes' : 'no') + '.png'} alt="" draggable={false} />
}
const conditionLine = (s: ReturnType<typeof useNotebook>['survivors'][number]) =>
  `${s.name} is ${statusFor(s).toLowerCase()}.`
function ResourceDeltas({ deltas }: { deltas?: DiaryEntry['deltas'] }) {
  return deltas?.length ? (
    <div className="nb-deltas">
      {deltas.map((d, i) => (
        <span key={i}>
          {d.amount > 0 ? '+' : ''}
          {d.amount}
          <ItemIcon id={d.itemId} size={39} />
        </span>
      ))}
    </div>
  ) : null
}
function useDiaryPages(entries: DiaryEntry[]) {
  const measureRef = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState<DiaryEntry[][]>([entries])
  useLayoutEffect(() => {
    const target = measureRef.current
    if (!target) return
    const calculate = () => {
      const width = target.clientWidth,
        height = target.clientHeight
      if (!width || !height) return
      const probe = document.createElement('div')
      probe.className = 'nb-measure-probe'
      probe.style.width = `${width}px`
      target.append(probe)
      const out: DiaryEntry[][] = [[]]
      let used = 0
      for (const entry of entries) {
        for (const paragraph of entry.paragraphs) {
          const p = document.createElement('p')
          p.textContent = paragraph
          probe.append(p)
          const h = p.offsetHeight + 12
          p.remove()
          if (used + h > height && out[out.length - 1].length) {
            out.push([])
            used = 0
          }
          out[out.length - 1].push({
            id: `${entry.id}-${out.length}-${out[out.length - 1].length}`,
            paragraphs: [paragraph],
          })
          used += h
        }
        if (entry.deltas?.length) {
          const h = Math.ceil(entry.deltas.length / 4) * 48 + 10
          if (used + h > height && out[out.length - 1].length) {
            out.push([])
            used = 0
          }
          out[out.length - 1].push({ id: `delta-${entry.id}`, paragraphs: [], deltas: entry.deltas })
          used += h
        }
      }
      probe.remove()
      setPages(out)
    }
    calculate()
    document.fonts.ready.then(() => {
      if (target.isConnected) calculate()
    })
    const observer = new ResizeObserver(calculate)
    observer.observe(target)
    return () => observer.disconnect()
  }, [entries])
  return { pages, measureRef }
}
function DiaryPage({ page, entries }: { page: number; entries: DiaryEntry[] }) {
  const { pages, measureRef } = useDiaryPages(entries)
  const actual = Math.min(page, pages.length - 1)
  return (
    <>
      <div className="nb-diary nb-measure-area" ref={measureRef} aria-hidden="true" />
      <div className="nb-diary nb-diary-visible">
        {pages[actual]?.map((entry) => (
          <div key={entry.id} className="nb-diary-block">
            {entry.paragraphs.map((text, i) => (
              <p key={i}>{text}</p>
            ))}
            <ResourceDeltas deltas={entry.deltas} />
          </div>
        ))}
      </div>
      <span className="nb-page-count">
        {actual + 1} / {pages.length}
      </span>
      <span hidden data-diary-pages={pages.length} />
    </>
  )
}
function ResourceRow({ id, count }: { id: ItemId; count: number }) {
  return (
    <div className="nb-resource-row" aria-label={`${count} ${ITEM_NAMES[id]}`}>
      <span className="nb-resource-name">{ITEM_NAMES[id]}</span>
      {Array.from({ length: Math.min(count, 6) }, (_, i) => (
        <ItemIcon key={i} id={id} size={42} />
      ))}
      {count > 6 && <span>+{count - 6}</span>}
      {count === 0 && <span>none</span>}
    </div>
  )
}
// Return reusable equipment to storage when the scene hands control back.
let returnTimer: number | undefined
function skipPlayback() {
  if (returnTimer === undefined) return
  window.clearTimeout(returnTimer)
  returnTimer = undefined
  characterStore.reset()
  notebookStore.open()
}
function showItemInUse() {
  const scene = characterStore.getSnapshot().scene
  characterStore.loopCards(false)
  characterStore.loopDice(false)
  characterStore.loopTreatment(false)
  characterStore.loopRat(false)
  sound(
    scene.startsWith('MEDKIT')
      ? 'wrap'
      : scene === 'PLAYING_CARDS'
        ? 'slide'
        : scene === 'ARM_WRESTLING'
          ? 'creak'
          : scene === 'USING_RADIO'
            ? 'radio'
            : scene === 'BUG_SPRAY'
              ? 'spray'
              : scene === 'PLAYING_BOARD_GAMES'
                ? 'dice'
                : 'paper',
  )
  notebookStore.close()
  window.clearTimeout(returnTimer)
  returnTimer = window.setTimeout(
    () => {
      returnTimer = undefined
      if (characterStore.getSnapshot().scene !== scene) return
      characterStore.reset()
      notebookStore.open()
    },
    scene.startsWith('MEDKIT') || scene === 'RAT_CATCHER' ? 4900 : 3800,
  )
}

function RationsPage() {
  const n = useNotebook()
  const leftFood = n.inventory[1] - SURVIVOR_IDS.filter((id) => n.pendingRations[id].food).length
  const leftWater = n.inventory[2] - SURVIVOR_IDS.filter((id) => n.pendingRations[id].water).length
  return (
    <div className="nb-rations">
      <p className="nb-lead">Time to ration supplies...</p>
      <div className="nb-ration-people">
        {n.survivors.map((s) => (
          <div className={`nb-ration-person ${eligible(s) ? '' : 'nb-unavailable'}`} key={s.id}>
            <Portrait survivor={s} />
            <span className="nb-person-name">{s.name}</span>
            <span className="nb-condition">{statusFor(s)}</span>
            <div className="nb-ration-buttons">
              {(['water', 'food'] as const).map((kind) => {
                const id = kind === 'water' ? 2 : 1
                const selected = n.pendingRations[s.id][kind]
                return (
                  <button
                    type="button"
                    key={kind}
                    className={`nb-icon-choice ${selected ? 'selected' : 'muted'}`}
                    disabled={!eligible(s) || (!selected && (kind === 'food' ? leftFood : leftWater) <= 0)}
                    onClick={() => notebookStore.selectRation(s.id, kind)}
                    aria-pressed={selected}
                    aria-label={`${selected ? 'Remove' : 'Give'} ${kind} ${selected ? 'from' : 'to'} ${s.name}`}
                    title={`${kind} for ${s.name}`}
                  >
                    <ItemIcon id={id} size={50} />
                  </button>
                )
              })}
            </div>
            {(s.injured || s.sick) && (
              <button
                className="nb-medkit-action"
                disabled={!eligible(s) || n.inventory[3] < 1}
                onClick={async () => {
                  if (await notebookStore.treat(s.id)) {
                    characterStore.treat(
                      `MEDKIT_${s.id.toUpperCase()}` as Parameters<typeof characterStore.treat>[0],
                    )
                    showItemInUse()
                  }
                }}
                aria-label={`Treat ${s.name} with medkit`}
              >
                <ItemIcon id={3} size={39} />
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="nb-remaining">
        <p>What's left...</p>
        <ResourceRow id={1} count={leftFood} />
        <ResourceRow id={2} count={leftWater} />
        <ResourceRow id={3} count={n.inventory[3]} />
      </div>
    </div>
  )
}
function SelectablePortrait({
  id,
  selected,
  onClick,
  disabled = false,
}: {
  id: SurvivorId
  selected: boolean
  onClick: () => void
  disabled?: boolean
}) {
  const n = useNotebook()
  const survivor = n.survivors.find((s) => s.id === id)!
  return (
    <button
      className={`nb-portrait-choice ${selected ? 'selected' : ''}`}
      disabled={disabled || !eligible(survivor)}
      onClick={onClick}
      aria-pressed={selected}
      title={`${survivor.name}: ${statusFor(survivor)}`}
    >
      <Portrait survivor={survivor} />
      <span>{survivor.name}</span>
    </button>
  )
}
function ExpeditionPage() {
  const n = useNotebook()
  const step = n.page
  const trip = n.expedition
  const explorer = n.survivors.find((s) => s.id === trip.survivorId)
  const review = explorer && (
    <p className="nb-small-note">
      {explorer.name} · Health {explorer.health ?? 100}/100 · {explorer.daysWithoutFood}d without food ·{' '}
      {explorer.daysWithoutWater}d without water · {explorer.exhausted ? 'Exhausted' : 'Rested'}
    </p>
  )
  if (trip.pending)
    return (
      <div className="nb-expedition">
        <p className="nb-lead">The hatch is quiet while our explorer is away.</p>
        <p>We expect a return around Day {trip.returnDay}. There is no second trip to prepare yet.</p>
      </div>
    )
  if (step === 0)
    return (
      <div className="nb-expedition">
        <p className="nb-lead">
          The world above us still looks unsafe. The air beyond the hatch is difficult to judge.
        </p>
        <div className="nb-condition-list">
          {n.survivors.map((s) => (
            <div key={s.id}>
              <Portrait survivor={s} size="small" />
              <span>{conditionLine(s)}</span>
            </div>
          ))}
        </div>
        <p className="nb-expedition-question">
          {n.travelled
            ? 'We have already been out today.'
            : n.day === 30
              ? 'We are staying for the final call.'
              : 'Should we prepare an expedition?'}
        </p>
        <button
          className={`nb-large-item ${trip.preparing ? 'selected' : 'muted'}`}
          onClick={() => notebookStore.prepare()}
          aria-pressed={trip.preparing}
          disabled={n.travelled || n.day >= 30}
          aria-label="Prepare an expedition"
        >
          <ItemIcon id={13} size={94} />
        </button>
      </div>
    )
  if (step === 1)
    return (
      <div className="nb-expedition">
        <p className="nb-lead">Someone has to go outside. The question is, who?</p>
        <div className="nb-portrait-row">
          {SURVIVOR_IDS.map((id) => {
            const s = n.survivors.find((v) => v.id === id)!
            return (
              <SelectablePortrait
                key={id}
                id={id}
                selected={trip.survivorId === id}
                onClick={() => notebookStore.explorer(id)}
                disabled={s.injured || s.sick || s.exhausted}
              />
            )
          })}
        </div>
        {review ?? (
          <p className="nb-small-note">Injured, sick, exhausted and absent survivors must stay behind.</p>
        )}
      </div>
    )
  if (step === 2)
    return (
      <div className="nb-expedition">
        <p className="nb-lead">Choose one item or leave empty-handed.</p>
        {review}
        <div className="nb-equipment-grid">
          {equipment.map((id) => (
            <button
              key={id}
              className={`nb-equipment ${trip.equipment.includes(id) ? 'selected' : 'muted'}`}
              disabled={n.inventory[id] < 1 || n.damaged?.includes(id)}
              onClick={() => notebookStore.equipment(id)}
              aria-pressed={trip.equipment.includes(id)}
              title={`${ITEM_NAMES[id]} — ${n.inventory[id]} available, ${ITEM_SLOTS[id]} slots`}
            >
              <ItemIcon id={id} size={67} />
              <span>
                {ITEM_NAMES[id]} ×{n.inventory[id]}
              </span>
            </button>
          ))}
        </div>
        <p className="nb-small-note">
          {benefit[trip.equipment[0]] ?? 'Select Next to leave.'} Press F at the hatch to return.
        </p>
      </div>
    )
  return (
    <div className="nb-expedition">
      {trip.report ? (
        <>
          <p className="nb-lead">{trip.report.paragraphs[0]}</p>
          {trip.report.paragraphs.slice(1).map((text, i) => (
            <p key={i}>{text}</p>
          ))}
          <ResourceDeltas deltas={trip.report.deltas} />
        </>
      ) : (
        <>
          <p className="nb-lead">We heard footsteps outside the hatch.</p>
          <p>We left room on this page for the story of our next trip upstairs.</p>
        </>
      )}
    </div>
  )
}
function EventControls({ event }: { event: NotebookEvent }) {
  const n = useNotebook()
  const selected = n.eventSelections[event.id]
  const person = n.eventCharacters[event.id]
  const item = n.eventItems[event.id]
  if (event.resolved)
    return (
      <p className="nb-event-result">
        {n.diary.find((d) => d.id === 'result-' + event.id)?.paragraphs[0] ||
          'This decision has been recorded.'}
      </p>
    )
  if (event.id === 'event-10' || event.id === 'event-26') {
    const offer = event.choices[0],
      gift = event.id === 'event-10' ? 2 : 3
    return (
      <div className="nb-binary">
        <button
          aria-label={offer.label}
          disabled={offer.enabled === false}
          className={selected === offer.id ? 'selected' : ''}
          aria-pressed={selected === offer.id}
          onClick={() => notebookStore.selectEvent(offer.id)}
        >
          <span className="nb-trade">
            2 <ItemIcon id={1} size={48} /> → {gift === 2 ? 3 : 1} <ItemIcon id={gift} size={48} />
          </span>
          <span>Trade</span>
        </button>
        <button
          className={selected === event.choices[1].id ? 'selected' : ''}
          aria-pressed={selected === event.choices[1].id}
          onClick={() => notebookStore.selectEvent(event.choices[1].id)}
        >
          <Decision />
          <span>Decline</span>
        </button>
      </div>
    )
  }
  if (event.kind === 'INFORMATION') return <p className="nb-small-note">There is nothing to decide.</p>
  if (event.kind === 'YES_NO')
    return (
      <div className="nb-binary">
        {event.choices.map((c, i) => (
          <button
            key={c.id}
            className={selected === c.id ? 'selected' : ''}
            aria-pressed={selected === c.id}
            aria-label={c.label}
            disabled={c.enabled === false}
            title={c.label}
            onClick={() => notebookStore.selectEvent(c.id)}
          >
            <Decision yes={i === 0} />
            <span>{c.label}</span>
          </button>
        ))}
      </div>
    )
  if (event.kind === 'ITEM_SELECTION')
    return (
      <div className="nb-event-item-options">
        {event.choices.map((c) => (
          <button
            key={c.id}
            className={selected === c.id ? 'selected' : ''}
            disabled={c.enabled === false || (!!c.itemId && n.inventory[c.itemId] < (c.cost || 1))}
            aria-pressed={selected === c.id}
            onClick={() => notebookStore.selectEvent(c.id)}
            title={c.itemId ? `${ITEM_NAMES[c.itemId]}: ${n.inventory[c.itemId]} available` : c.label}
          >
            {c.itemId ? <ItemIcon id={c.itemId} size={95} /> : <Decision />}
            <span>{c.label}</span>
          </button>
        ))}
      </div>
    )
  if (event.kind === 'CHARACTER_SELECTION' || event.kind === 'CHARACTER_AND_ITEM')
    return (
      <>
        <div className="nb-portrait-row">
          {SURVIVOR_IDS.map((id) => (
            <SelectablePortrait key={id} id={id} selected={person === id} onClick={() => choosePerson(id)} />
          ))}
        </div>
        {event.kind === 'CHARACTER_AND_ITEM' && (
          <>
            <p>What should they take?</p>
            <div className="nb-equipment-grid nb-event-equipment">
              {equipment
                .filter((id) => n.inventory[id] > 0)
                .map((id) => (
                  <button
                    key={id}
                    className={item === id ? 'selected' : 'muted'}
                    aria-pressed={item === id}
                    onClick={() => chooseItem(id)}
                  >
                    <ItemIcon id={id} size={58} />
                    <span>
                      {ITEM_NAMES[id]} ×{n.inventory[id]}
                    </span>
                  </button>
                ))}
            </div>
          </>
        )}
      </>
    )
  return (
    <div className="nb-multiple">
      {event.choices.map((c) => (
        <button
          key={c.id}
          className={selected === c.id ? 'selected' : ''}
          disabled={c.enabled === false || (!!c.itemId && n.inventory[c.itemId] < (c.cost || 1))}
          aria-pressed={selected === c.id}
          onClick={() => notebookStore.selectEvent(c.id)}
        >
          <span className="nb-choice-mark">{selected === c.id ? '✓' : '○'}</span>
          {c.itemId && (
            <>
              <span>{c.cost}</span>
              <ItemIcon id={c.itemId} size={38} />
              <span>→</span>
            </>
          )}
          <span>{c.label}</span>
        </button>
      ))}
    </div>
  )
}
function EventPage() {
  const n = useNotebook()
  const source = n.events[n.eventIndex]
  const event = source && eventForSurvivors(source, n.survivors)
  if (n.ending) return <p className="nb-lead">{n.ending}</p>
  return (
    <div className="nb-event">
      {event ? (
        <>
          <p className="nb-lead">{event.narrative[0]}</p>
          {event.narrative.slice(1).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {event.question && <p className="nb-event-question">{event.question}</p>}
          <EventControls event={event} />
          <span className="nb-page-count">
            {n.eventIndex + 1} / {n.events.length}
          </span>
        </>
      ) : (
        <>
          <p className="nb-lead">The bunker is quiet today.</p>
          <p>We have no new incident waiting for an answer.</p>
        </>
      )}
    </div>
  )
}
function Arrow({
  direction,
  label,
  onClick,
  disabled = false,
}: {
  direction: 'left' | 'right' | 'finish'
  label: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      className={`nb-arrow nb-arrow-${direction}`}
      onClick={onClick}
      aria-label={label}
      title={label}
      disabled={disabled}
    >
      <img
        src={art + { left: 'prev', right: 'next', finish: 'end' }[direction] + '.png'}
        alt=""
        draggable={false}
      />
    </button>
  )
}
export default function SurvivalNotebook() {
  useEffect(
    () => () => {
      window.clearTimeout(returnTimer)
      returnTimer = undefined
      characterStore.reset()
    },
    [],
  )
  const n = useNotebook()
  const [finishConfirm, setFinishConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const diaryRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('.shade')) return
      if (returnTimer !== undefined && ['Enter', ' ', 'Escape', 'j'].includes(e.key)) {
        e.stopImmediatePropagation()
        skipPlayback()
        return
      }
      if (
        e.key.toLowerCase() === 'j' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault()
        notebookStore.toggle()
      }
      if (e.key === 'Escape' && n.open) {
        notebookStore.close()
        setFinishConfirm(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [n.open])
  useEffect(() => {
    setFinishConfirm(false)
  }, [n.section, n.day])
  useEffect(() => {
    sound('clasp')
  }, [n.open])
  useEffect(() => {
    sound('paper')
  }, [n.open, n.section, n.page, n.eventIndex])
  const goSection = (section: Section) => {
    setFinishConfirm(false)
    skipPlayback()
    if (!n.open) notebookStore.open()
    if (n.open || n.section !== section) notebookStore.section(section)
  }
  const previous = () => {
    if (busyRef.current) return
    setFinishConfirm(false)
    if (n.section === 'diary' && n.page > 0) notebookStore.page(n.page - 1)
    else if (n.section === 'events' && n.eventIndex > 0) notebookStore.eventIndex(n.eventIndex - 1)
    else if (n.section === 'expedition' && n.page > 0) notebookStore.page(n.page - 1)
    else {
      const i = sections.indexOf(n.section)
      if (i > 0) notebookStore.section(sections[i - 1])
    }
  }
  const confirmEvent = async () => {
    if (busyRef.current) return false
    busyRef.current = true
    setBusy(true)
    let result
    try {
      result = await notebookStore.confirmEvent()
    } finally {
      busyRef.current = false
      setBusy(false)
    }
    if (!result.accepted) {
      notebookStore.notice(result.message)
      return false
    }
    if (
      result.accepted &&
      ['event-5', 'event-34'].includes(n.events[n.eventIndex]?.id) &&
      n.eventSelections[n.events[n.eventIndex].id] === 'a'
    ) {
      const patient = n.survivors.find(
        (s) =>
          s.sick && eligible(s) && !notebookStore.getSnapshot().survivors.find((p) => p.id === s.id)?.sick,
      )
      if (patient) {
        characterStore.treat(
          `MEDKIT_${patient.id.toUpperCase()}` as Parameters<typeof characterStore.treat>[0],
        )
        showItemInUse()
      }
    }
    if (result.animation && n.survivors.some(eligible)) {
      switch (result.animation) {
        case 'BUG_SPRAY':
          characterStore.startBugSpray(false)
          break
        case 'RAT_CATCHER':
          characterStore.catchRat()
          break
        case 'USING_RADIO':
          characterStore.showRadio()
          break
        case 'USING_MAP':
          characterStore.showMap()
          break
        case 'PLAYING_BOARD_GAMES':
          characterStore.throwDice()
          break
        case 'ARM_WRESTLING':
          characterStore.wrestle()
          break
        case 'PLAYING_CARDS':
          characterStore.pickCard()
          break
      }
      showItemInUse()
    }
    return true
  }
  const next = async () => {
    if (busy || busyRef.current) return
    const diaryPages = Number(
      diaryRef.current?.querySelector('[data-diary-pages]')?.getAttribute('data-diary-pages') || 1,
    )
    if (n.section === 'diary' && n.page < diaryPages - 1) {
      notebookStore.page(n.page + 1)
      return
    }
    if (n.section === 'diary') {
      goSection('rations')
      return
    }
    if (n.section === 'rations') {
      goSection('expedition')
      return
    }
    if (n.section === 'expedition') {
      if (n.expedition.preparing && n.page === 1 && !n.expedition.survivorId) {
        notebookStore.notice('Choose an explorer first.')
        return
      }
      if (n.expedition.preparing && n.page < 2) {
        notebookStore.page(n.page + 1)
        return
      }
      if (!preview && n.expedition.preparing && n.page === 2) {
        if (!busyRef.current) {
          busyRef.current = true
          try {
            await depart()
          } finally {
            busyRef.current = false
          }
        }
        return
      }
      goSection('events')
      return
    }
    if (n.section === 'events') {
      const e = n.events[n.eventIndex]
      if (e && !e.resolved) {
        if (e.kind === 'INFORMATION') {
          notebookStore.selectEvent(e.choices[0]?.id || 'info')
        }
        const accepted = await confirmEvent()
        if (!accepted || n.eventIndex === n.events.length - 1) return
      }
      if (n.eventIndex < n.events.length - 1) {
        notebookStore.eventIndex(n.eventIndex + 1)
        return
      }
      setFinishConfirm(true)
    }
  }
  const finish = async () => {
    if (busyRef.current) return
    if (n.ending) {
      characterStore.reset()
      notebookStore.restart()
      setFinishConfirm(false)
      return
    }
    busyRef.current = true
    setBusy(true)
    let result
    try {
      result = await notebookStore.finishDay()
    } finally {
      busyRef.current = false
      setBusy(false)
    }
    if (!result.accepted) notebookStore.notice(result.message)
    setFinishConfirm(false)
  }
  const atEnd = n.section === 'events' && n.eventIndex >= n.events.length - 1
  return (
    <div className="notebook-ui">
      {!n.open && returnTimer !== undefined && (
        <button className="nb-skip" onClick={skipPlayback}>
          Skip ↠
        </button>
      )}
      {!n.open && (
        <button className="nb-peek" aria-label="Open notebook" onClick={() => goSection('diary')}>
          Day {n.day}
        </button>
      )}
      <div
        className={n.open ? 'nb-register' : 'nb-register nb-docked'}
        role="region"
        aria-label={`Survival register, day ${n.day}`}
      >
        <button
          className="nb-ribbon"
          hidden={!n.open}
          aria-label="Hide notebook"
          onClick={() => notebookStore.close()}
        >
          <img src={art + 'back.png'} alt="" draggable={false} />
        </button>
        <div className="nb-paper" inert={!n.open}>
          <header className="nb-header">
            <span>DAY {n.day}</span>
          </header>
          <div
            hidden={finishConfirm}
            className="nb-page-surface"
            key={`${n.section}-${n.page}-${n.eventIndex}`}
          >
            <div className="nb-page-inner" ref={diaryRef}>
              {n.section === 'diary' ? (
                <DiaryPage page={n.page} entries={n.diary} />
              ) : n.section === 'rations' ? (
                <RationsPage />
              ) : n.section === 'expedition' ? (
                <ExpeditionPage />
              ) : (
                <EventPage />
              )}
            </div>
          </div>
          {n.notice && !(n.section === 'events' && n.events[n.eventIndex]?.resolved) && (
            <output className="nb-notice" aria-live="polite">
              {n.notice}
            </output>
          )}
          {finishConfirm && (
            <div className="nb-finish-confirm">
              <p>{n.ending ? 'Start a new game?' : "Close today's entry and begin tomorrow?"}</p>
              <button onClick={() => setFinishConfirm(false)} aria-label="Keep writing">
                <Decision />
              </button>
              <button onClick={finish} aria-label={n.ending ? 'Start new game' : 'Finish the day'}>
                <Decision yes />
              </button>
            </div>
          )}
          <footer hidden={finishConfirm} className="nb-footer">
            <Arrow
              direction="left"
              label="Previous page"
              onClick={previous}
              disabled={n.section === 'diary' && n.page === 0}
            />
            <Arrow
              direction={atEnd ? 'finish' : 'right'}
              label={atEnd ? (n.ending ? 'Start new game' : 'Finish or record this day') : 'Next page'}
              onClick={next}
              disabled={busy}
            />
          </footer>
        </div>
        <nav hidden={!n.open} className="nb-tabs" aria-label="Register sections">
          {sections.map((section) => (
            <button
              key={section}
              className="nb-tab"
              aria-label={section}
              aria-current={n.section === section ? 'page' : undefined}
              onClick={() => goSection(section)}
              title={section}
            />
          ))}
        </nav>
      </div>
    </div>
  )
}
