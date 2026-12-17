import { useSyncExternalStore } from 'react'
import {
  eventCatalogue,
  eventForSurvivors,
  SURVIVOR_IDS,
  statusFor,
  eligible,
  type Survivor,
  type DiaryEntry,
  type NotebookSnapshot,
  type ItemId,
  type SurvivorId,
  type Section,
} from './model'

export const preview = import.meta.env.DEV && new URLSearchParams(location.search).has('preview')
const fixture = preview ? await import('./service') : null
type Position = { x: number; z: number }
export type Trip = Position & {
  mode: 'EXPEDITION' | 'SCAVENGING'
  actorId: number
  health: number
  remainingMs: number
  slots: number[]
  capacity: number
  selectedItem: number
  deposited: number[]
  rescued: number[]
  tiles: number[][]
  notice: string
  enemies: (Position & { id: number; type: string; state: string; health: number })[]
  loot: (Position & { id: number; itemId: number; crate: boolean; locked: boolean })[]
}
export type Opening = Position & {
  vx: number
  vz: number
  ready: boolean
  remainingMs: number
  slots: number[]
  capacity: number
  deposited: number[]
  loot: (Position & { id: number; itemId: ItemId; y: number })[]
  people: (Position & { id: number; yaw: number })[]
  rescued: number[]
  mission: null | {
    actorId: number
    health: number
    gear: number
    crates: number[]
    uses: number
    enemies: (Position & { id: number; yaw: number; mode: string })[]
  }
  nearby: number
  zone: boolean
  notice: string
  action: number
}
interface ResponseState {
  rats: boolean
  roaches: boolean
  opening: Opening | null
  revision: number
  day: number
  paused: boolean
  ending: string | null
  people: (Omit<Survivor, 'id'> & {
    id: number
    fed: boolean
    watered: boolean
    hunger: number
    thirst: number
  })[]
  stock: { id: ItemId; quantity: number; condition: string }[]
  events: {
    id: number
    choice: number
    delta: number[] | null
    instance: string
    actions: { item: 0 | ItemId; cost: number; enabled: boolean; animation: string }[]
  }[]
  trip: Trip | null
  lastTrip: number
  report: string
  log: string[]
  recovered: number[]
  changes: number[]
  patient: number
}
type Screen = { data?: ResponseState; error?: string }
let screen: Screen = {}
let snapshot: NotebookSnapshot
const listeners = new Set<() => void>(),
  screens = new Set<() => void>()
function update(patch: Partial<NotebookSnapshot>) {
  snapshot = { ...snapshot, ...patch }
  listeners.forEach((fn) => fn())
}
function publish(value: Screen) {
  screen = value
  screens.forEach((fn) => fn())
}
export function useCampaign() {
  return useSyncExternalStore(
    (fn) => {
      screens.add(fn)
      return () => screens.delete(fn)
    },
    () => screen,
  )
}
const idOf = (id: SurvivorId) => SURVIVOR_IDS.indexOf(id) + 1
function deltas(list: number[]) {
  return list.flatMap((amount, index) => (amount ? [{ itemId: index as ItemId, amount }] : []))
}
function diaryFor(
  data: ResponseState,
  people: Survivor[],
  inventory: NotebookSnapshot['inventory'],
): DiaryEntry[] {
  const day = data.day
  const words: string[] = []
  if (day === 1)
    words.push(
      'The hatch slammed shut. The house upstairs is now a very expensive lid.',
      'We made a list of what got downstairs. Nobody volunteered to make the other list.',
    )
  else {
    const voices = {
      ahsan: [
        'Ahsan counted the tins twice. The second count was a formal appeal.',
        'Ahsan drew up a fire escape plan. It is one arrow long.',
      ],
      bakar: [
        'Bakar is taking requests for dinner. So far he can do soup, or soup in a different bowl.',
        'Bakar has taught the fan a duet. The fan carries it.',
      ],
      ayesha: [
        'Ayesha made a bookmark from a tin label. At least one thing in here knows its place.',
        'Ayesha wants to turn the empty tins into a telephone. Nobody knows who to call.',
      ],
      kiran: [
        'Kiran put a time limit on complaining. The meeting ran over.',
        'Kiran fixed the squeaky stool. We had been calling that music.',
      ],
    }
    const here = people.filter((s) => eligible(s) && !s.sick && !s.injured)
    const speaker = here[day % here.length]
    if (!data.events.length)
      words.push(
        [
          'A quiet shift. The fan is still on speaking terms with us.',
          'Nothing knocked today. For once the hatch earned its keep.',
          'We got through a whole afternoon without an emergency. It felt suspicious.',
          'A little peace. We left the radio alone and listened to the pipes cool.',
          'No calls, no visitors. The dust has settled in for the long haul.',
        ][day % 5],
      )
    if (speaker) words.push(voices[speaker.id][Math.floor(day / Math.max(1, here.length)) % 2])
    if (data.log.some((l) => l.startsWith('Day ' + (day - 1) + ' · Argument — Let')))
      words.push('Breakfast was silent. Apparently yesterday’s argument is still doing the rounds.')
  }
  if (inventory[1] < 3) words.push('Our dinner plans now fit on the back of a spoon.')
  if (inventory[2] < 3) words.push('We have started measuring drinks in mouthfuls.')
  const lost = people.filter((s) => s.deathDay === day - 1 || (day === 1 && !s.alive))
  if (lost.length)
    words.push(
      lost.map((s) => s.name).join(', ') +
        (day === 1 ? ' never reached the hatch.' : ' didn’t make it through the night.'),
    )
  for (const s of people) {
    if (s.alive && statusFor(s) !== 'Holding up')
      words.push(s.name + ' — ' + statusFor(s).toLowerCase() + '.')
  }
  return [
    {
      id: 'day-' + day,
      paragraphs: words,
      // Keep arrival and standalone treatment changes here. Events and trips have their own rows.
      deltas: deltas(
        data.changes.map(
          (amount, id) =>
            amount -
            data.events.reduce((sum, e) => sum + (e.delta?.[id] ?? 0), 0) -
            (data.report ? data.recovered[id] : 0),
        ),
      ),
    },
  ]
}
const visualFor: Record<string, string> = {
  USING_BUG_SPRAY: 'BUG_SPRAY',
  CATCHING_RAT: 'RAT_CATCHER',
  TUNING_RADIO: 'USING_RADIO',
  READING_MAP: 'USING_MAP',
  PLAYING_BOARD_GAME: 'PLAYING_BOARD_GAMES',
  PLAYING_CARDS: 'PLAYING_CARDS',
  ARM_WRESTLING: 'ARM_WRESTLING',
}
function sync(data: ResponseState, op: string) {
  const arrived = !!(screen.data?.opening || screen.data?.trip)
  const dayChanged = !snapshot || snapshot.day !== data.day || arrived
  const people: Survivor[] = data.people.map((p) => ({
    ...p,
    id: SURVIVOR_IDS[p.id - 1],
    deathDay: p.deathDay || undefined,
    hungry: p.hunger >= 60,
    dehydrated: p.thirst >= 50,
    tired: p.health !== undefined && p.health < 70 && !p.exhausted,
  }))
  const inventory = Object.fromEntries(
    data.stock.map((item) => [item.id, item.quantity]),
  ) as NotebookSnapshot['inventory']
  const pendingRations = Object.fromEntries(
    data.people.map((s) => [SURVIVOR_IDS[s.id - 1], { food: s.fed, water: s.watered }]),
  ) as NotebookSnapshot['pendingRations']
  const damaged = data.stock.filter((i) => i.condition === 'DAMAGED').map((i) => i.id)
  const diary = diaryFor(data, people, inventory)
  if (data.report) diary.push({ id: 'trip', paragraphs: [data.report], deltas: deltas(data.recovered) })
  const events = data.events.map(({ id, choice, instance, actions, delta }) => {
    const template = eventCatalogue.find((e) => e.id === 'event-' + id)!
    const event = eventForSurvivors(template, people)
    const choices = event.choices.map((c, i) => ({
      ...c,
      enabled: actions[i].enabled,
      cost: actions[i].cost,
      itemId: actions[i].item || undefined,
    }))
    if (choice >= 0)
      diary.push({
        id: 'result-' + event.id,
        paragraphs: [choices[choice].result || choices[choice].label],
        deltas: deltas(delta ?? []),
      })
    const repeats = data.log.filter((l) => l.includes(' · ' + event.title + ' —')).length
    const alternate: Record<number, string> = {
      1: 'The six-legged tenants are back. This time they brought the extended family.',
      2: 'Another tail disappeared behind the tins. We have apparently opened a restaurant.',
      7: 'The board is out again. Nobody has forgotten the last disputed roll.',
      8: 'The argument started over a spoon. The spoon has since been cleared of wrongdoing.',
      10: 'A familiar knock. Our merchant remembers us, and more importantly remembers the price.',
    }
    const patient = id === 5 || id === 34 ? people[data.patient - 1]?.name : undefined
    return {
      ...event,
      choices,
      narrative: patient
        ? [patient + ' needs our help. ' + event.narrative[0]]
        : repeats && alternate[id]
          ? [alternate[id]]
          : event.narrative,
      resolved: choice >= 0,
      instance,
      animation: visualFor[actions[0].animation],
    }
  })
  // Java has already reserved these rations. The paper shows the pre-allocation count.
  inventory[1] += data.people.filter((p) => p.fed).length
  inventory[2] += data.people.filter((p) => p.watered).length
  const returned = arrived && !!data.report
  const patch: Partial<NotebookSnapshot> = dayChanged
    ? {
        open: true,
        section: returned ? 'expedition' : 'diary',
        page: returned ? 3 : 0,
        eventIndex: Math.max(
          0,
          events.findIndex((e) => !e.resolved),
        ),
        eventSelections: {},
        eventCharacters: {},
        eventItems: {},
        expedition: {
          preparing: false,
          pending: false,
          capacity: 4,
          equipment: [],
          report: data.report
            ? { id: 'trip', paragraphs: [data.report], deltas: deltas(data.recovered) }
            : undefined,
        },
      }
    : {}
  update({
    ...patch,
    day: data.day,
    inventory,
    pendingRations,
    survivors: people,
    damaged,
    events,
    diary,
    log: data.log,
    travelled: data.day === data.lastTrip,
    ending: data.ending ?? undefined,
    busy: false,
    notice: op === 'treat' ? 'The bandages are back in the box.' : '',
  })
}

let chain = Promise.resolve()
export function command(op: string, params: Record<string, string | number> = {}) {
  const issuedDuringTrip = !!(screen.data?.opening || screen.data?.trip)
  const job = chain.then(async () => {
    if (screen.data?.paused && ['move', 'take', 'deposit', 'ready', 'use'].includes(op))
      return { accepted: false, message: 'Paused' }
    if (issuedDuringTrip && !screen.data?.opening && !screen.data?.trip && op !== 'state')
      return { accepted: false, message: 'The trip has ended.' }
    try {
      const response = await fetch('/api/game', {
        method: 'POST',
        keepalive: op === 'pause',
        headers: { 'X-Underground': '1' },
        body: new URLSearchParams({
          op,
          revision: String(screen.data?.revision ?? 0),
          ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
        }),
      })
      if (!response.ok) throw Error((await response.text()) || 'The Java game server is unavailable.')
      const data: ResponseState = await response.json()
      if (data.day && !data.opening && !data.trip) sync(data, op)
      publish({ data })
      return { accepted: true, message: '' }
    } catch (error) {
      const message = (error as Error).message
      if (snapshot && !screen.data?.trip) update({ notice: message })
      if (!screen.data || screen.data.opening || screen.data.trip || message.includes('register has changed'))
        publish({ ...screen, error: message })
      return { accepted: false, message }
    }
  })
  chain = job.then(() => {})
  return job
}
export function depart() {
  const trip = snapshot.expedition
  if (trip.survivorId) return command('leave', { id: idOf(trip.survivorId), gear: trip.equipment.join(',') })
}
const live = {
  getSnapshot: () => snapshot,
  subscribe(fn: () => void) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },
  open() {
    update({ open: true })
  },
  close() {
    update({ open: false })
  },
  toggle() {
    update({ open: !snapshot.open })
  },
  section(section: Section) {
    update({
      section,
      page: section === 'expedition' && snapshot.expedition.report ? 3 : 0,
      eventIndex:
        section === 'events'
          ? Math.max(
              0,
              snapshot.events.findIndex((e) => !e.resolved),
            )
          : 0,
      notice: '',
    })
  },
  page(page: number) {
    update({ page, notice: '' })
  },
  eventIndex(eventIndex: number) {
    update({ eventIndex, notice: '' })
  },
  notice(notice: string) {
    update({ notice })
  },
  restart() {
    void command('new')
  },
  selectRation(id: SurvivorId, kind: 'food' | 'water') {
    void command('ration', { id: idOf(id), item: kind === 'food' ? 1 : 2 })
  },
  async treat(id: SurvivorId) {
    return (await command('treat', { id: idOf(id) })).accepted
  },
  prepare() {
    update({ expedition: { ...snapshot.expedition, preparing: !snapshot.expedition.preparing } })
  },
  explorer(survivorId: SurvivorId) {
    update({ expedition: { ...snapshot.expedition, survivorId } })
  },
  equipment(item: ItemId) {
    const trip = snapshot.expedition
    if (item !== 4 || !snapshot.inventory[item] || snapshot.damaged?.includes(item)) return
    const equipment = trip.equipment.includes(item) ? [] : [item]
    const capacity = 4
    update({ expedition: { ...trip, equipment, capacity }, notice: '' })
  },
  selectEvent(choice: string) {
    const e = snapshot.events[snapshot.eventIndex]
    update({ eventSelections: { ...snapshot.eventSelections, [e.id]: choice }, notice: '' })
  },
  async confirmEvent() {
    const event = snapshot.events[snapshot.eventIndex],
      choice = event.choices.findIndex((c) => c.id === snapshot.eventSelections[event.id])
    if (choice < 0) return { accepted: false, message: 'Make a choice first.', animation: undefined }
    const result = await command('decide', { day: snapshot.day, id: Number(event.id.slice(6)), choice })
    return { ...result, animation: result.accepted && choice === 0 ? event.animation : undefined }
  },
  finishDay() {
    return command('next', { day: snapshot.day })
  },
}
export const notebookStore = fixture?.notebookStore ?? live
export function useNotebook() {
  return useSyncExternalStore(notebookStore.subscribe, notebookStore.getSnapshot)
}
export function causeOfDeath(s: Survivor) {
  return s.cause ?? fixture?.causeOfDeath(s) ?? ''
}
export function choosePerson(id: SurvivorId) {
  fixture?.notebookStore.eventPerson(id)
}
export function chooseItem(id: ItemId) {
  fixture?.notebookStore.eventItem(id)
}
