import { consequences, newSchedule, scheduleDay } from './mockScheduler.ts'
import { useSyncExternalStore } from 'react'
import {
  allPreviewEvents,
  eventForSurvivors,
  eligible,
  eventCatalogue,
  nameFor,
  SURVIVOR_IDS,
  type DiaryEntry,
  type ItemId,
  type NotebookSnapshot,
  type Section,
  type SurvivorId,
  type Survivor,
  statusFor,
} from './model.ts'

const inventory = {
  1: 8,
  2: 10,
  3: 2,
  4: 1,
  5: 0,
  6: 1,
  7: 1,
  8: 1,
  9: 1,
  10: 1,
  11: 1,
  12: 1,
  13: 1,
  14: 1,
  15: 1,
} as Record<ItemId, number>
const blankRations = () =>
  Object.fromEntries(
    SURVIVOR_IDS.map((id) => [id, { food: false, water: false }]),
  ) as NotebookSnapshot['pendingRations']
const limits = {
  water: { warning: 2, fatal: 5 },
  food: { warning: 3, fatal: 6 },
} as const

function completeDay(
  s: Survivor,
  day: number,
  ration: NotebookSnapshot['pendingRations'][SurvivorId],
): Survivor {
  if (!eligible(s)) return s
  const daysWithoutWater = ration.water ? 0 : s.daysWithoutWater + 1
  const daysWithoutFood = ration.food ? 0 : s.daysWithoutFood + 1
  const alive = daysWithoutWater < limits.water.fatal && daysWithoutFood < limits.food.fatal
  return {
    ...s,
    morale: Math.max(0, s.morale - 2 - (daysWithoutWater >= 2 ? 4 : 0) - (daysWithoutFood >= 3 ? 3 : 0)),
    alive,
    deathDay: alive ? undefined : day,
    daysWithoutFood,
    daysWithoutWater,
    dehydrated: daysWithoutWater >= limits.water.warning,
    hungry: daysWithoutFood >= limits.food.warning,
  }
}

export function causeOfDeath(s: Survivor) {
  const causes = []
  if (s.daysWithoutWater >= limits.water.fatal) causes.push('dehydration')
  if (s.daysWithoutFood >= limits.food.fatal) causes.push('starvation')
  return causes.join(' and ')
}

function deathReport(s: Survivor) {
  return `${s.name} died of ${causeOfDeath(s)}.`
}

const reflections = [
  'No knocks at the hatch today. We took turns resting and counting out the rations.',
  'Someone started humming over breakfast. By the last verse we were all singing along.',
  'We spent the afternoon trying to remember the names of the streets above us.',
  'For once the only noise was the fan. We let the next shift sleep a little longer.',
  'We swept the floor and took stock. The room felt a little bigger afterwards.',
]

const makeDiary = (day: number, survivors: Survivor[], deaths: string[] = []): DiaryEntry[] => [
  {
    id: `morning-${day}`,
    paragraphs:
      day === 1
        ? [
            'The hatch slammed shut just as the world above us stopped sounding familiar.',
            'We counted the supplies, checked who made it downstairs, and decided that the first order of business was finding somewhere to sit.',
            'The cupboard looks bigger than it did upstairs. Unfortunately, that does not make it fuller.',
            'Ahsan insists we should organize everything. Bakar insists he should supervise. Neither has actually moved yet.',
          ]
        : [
            `Day ${day} began with the familiar hum of the ventilation fan. We checked the cupboard before deciding what to do next.`,
            ...deaths,
            ...survivors.filter((s) => s.alive).map((s) => `${s.name} is ${statusFor(s).toLowerCase()}.`),
          ],
  },
]
const survivors = SURVIVOR_IDS.map((id) => ({
  id,
  name: nameFor(id),
  alive: true,
  away: false,
  sick: false,
  injured: false,
  exhausted: false,
  daysWithoutFood: 0,
  daysWithoutWater: 0,
  hungry: false,
  dehydrated: false,
  morale: 65,
}))
const initialSnapshot: NotebookSnapshot = {
  day: 1,
  open: !import.meta.env?.DEV,
  section: 'diary',
  page: 0,
  eventIndex: 0,
  diary: makeDiary(1, survivors),
  survivors,
  inventory,
  events: [],
  pendingRations: blankRations(),
  expedition: { preparing: false, equipment: [], pending: false, capacity: 4 },
  eventSelections: {},
  eventCharacters: {},
  eventItems: {},
  notice: '',
  busy: false,
}
const saveKey = 'underground.mock.run.v1'
function fresh(seed?: number): NotebookSnapshot {
  return { ...initialSnapshot, schedule: newSchedule(seed) }
}
function restore(): NotebookSnapshot {
  if (typeof window !== 'undefined') {
    try {
      // Preview snapshots also use the original names as object keys and animation IDs.
      const raw = window.localStorage.getItem(saveKey) ?? 'null'
      const saved = JSON.parse(raw
        .replaceAll('hamza', 'bakar').replaceAll('Hamza', 'Bakar').replaceAll('HAMZA', 'BAKAR')
        .replaceAll('riya', 'ayesha').replaceAll('Riya', 'Ayesha').replaceAll('RIYA', 'AYESHA')
        .replaceAll('areeba', 'kiran').replaceAll('Areeba', 'Kiran').replaceAll('AREEBA', 'KIRAN'))
      if (saved?.schedule && Array.isArray(saved.events) && Array.isArray(saved.survivors))
        return { ...saved, busy: false }
    } catch {
      /* Storage may be unavailable in private browsing. */
    }
  }
  return fresh()
}
let snapshot = restore()
function persist() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(saveKey, JSON.stringify(snapshot))
  } catch {
    /* Keep playing in memory if storage is blocked. */
  }
}
persist()
const listeners = new Set<() => void>()
const emit = () => {
  persist()
  listeners.forEach((l) => l())
}
const set = (update: Partial<NotebookSnapshot>) => {
  snapshot = { ...snapshot, ...update }
  emit()
}
const selectedCount = (kind: 'food' | 'water') =>
  snapshot.survivors.filter((s) => eligible(s) && snapshot.pendingRations[s.id][kind]).length
const itemAvailable = (id: ItemId, cost = 1) => snapshot.inventory[id] >= cost
const currentEvent = () => snapshot.events[snapshot.eventIndex]
export interface GameService {
  getSnapshot(): NotebookSnapshot
  subscribe(listener: () => void): () => void
  resolveEvent(
    eventId: string,
    choiceId: string,
  ): Promise<{ accepted: boolean; message: string; animation?: string }>
  finishDay(): Promise<{ accepted: boolean; message: string }>
}
/** Preview service. No HTTP transport is configured. Only this mock uses the browser scheduler. */
export const mockGameService: GameService = {
  getSnapshot: () => snapshot,
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  async resolveEvent(eventId, choiceId) {
    const source = snapshot.events.find((e) => e.id === eventId)
    const event = source && eventForSurvivors(source, snapshot.survivors)
    const choice =
      event?.kind === 'INFORMATION'
        ? { id: 'info', label: 'Continue', result: 'We recorded the quiet morning.' }
        : event?.choices.find((c) => c.id === choiceId)
    if (
      snapshot.ending ||
      !event ||
      event.resolved ||
      !choice ||
      ('enabled' in choice && choice.enabled === false)
    )
      return { accepted: false, message: 'That decision is no longer available.' }
    const reserved =
      choice.itemId === 1 ? selectedCount('food') : choice.itemId === 2 ? selectedCount('water') : 0
    if (choice.itemId && !itemAvailable(choice.itemId, (choice.cost ?? 1) + reserved))
      return { accepted: false, message: 'We do not have the supplies for that.' }
    if (choice.characterId && !snapshot.survivors.some((s) => s.id === choice.characterId && eligible(s)))
      return { accepted: false, message: 'That survivor cannot help right now.' }
    const result = choice.result || `We chose to ${choice.label.toLowerCase()}.`
    const deltas: DiaryEntry['deltas'] = []
    if (choice.itemId && choice.cost) deltas.push({ itemId: choice.itemId, amount: -choice.cost })
    const { schedule, survivors, food, water } = consequences(snapshot, eventId, choiceId)
    // Rations already set aside are safe from pantry losses.
    const foodDelta =
      food < 0 ? Math.max(food, Math.min(0, selectedCount('food') - snapshot.inventory[1])) : food
    if (foodDelta) deltas.push({ itemId: 1, amount: foodDelta })
    if (water) deltas.push({ itemId: 2, amount: water })
    if (choice.id === 'a' && event.id === 'event-26') deltas.push({ itemId: 3, amount: 1 })
    if (event.id === 'preview-trade' && choice.id === 'food') deltas.push({ itemId: 3, amount: 1 })
    if (event.id === 'preview-trade' && choice.id === 'water') deltas.push({ itemId: 8, amount: 1 })
    const nextInventory = { ...snapshot.inventory }
    for (const delta of deltas)
      nextInventory[delta.itemId] = Math.max(0, nextInventory[delta.itemId] + delta.amount)
    const diary = [...snapshot.diary, { id: `result-${event.id}`, paragraphs: [result], deltas }]
    set({
      schedule,
      survivors,
      events: snapshot.events.map((e) => (e.id === eventId ? { ...e, resolved: true } : e)),
      inventory: nextInventory,
      diary,
      notice: result,
    })
    return { accepted: true, message: result, animation: choice.id === 'a' ? event.animation : undefined }
  },
  async finishDay() {
    if (snapshot.events.some((e) => !e.resolved))
      return { accepted: false, message: 'There are still decisions to make today.' }
    if (snapshot.ending) return { accepted: false, message: snapshot.ending }
    const food = selectedCount('food'),
      water = selectedCount('water')
    if (food > snapshot.inventory[1] || water > snapshot.inventory[2]) {
      return { accepted: false, message: 'There are not enough supplies for the selected rations.' }
    }
    const nextSurvivors = snapshot.survivors.map((s) =>
      completeDay(s, snapshot.day, snapshot.pendingRations[s.id]),
    )
    const deaths = nextSurvivors.filter((s, i) => !s.alive && snapshot.survivors[i].alive).map(deathReport)
    const day = Math.min(snapshot.day + 1, 30)
    const accepted = (id: number) => snapshot.schedule?.history.some((e) => e.id === id && e.choice === 'a')
    const ending = nextSurvivors.every((s) => !s.alive)
      ? 'No one survived in the bunker.'
      : snapshot.day >= 30
        ? accepted(29)
          ? 'The military rescue team reached the bunker.'
          : accepted(22)
            ? 'Our neighbour led us to safety.'
            : 'Thirty days passed. No rescue came.'
        : undefined
    const expedition = snapshot.expedition
    const explorer = nextSurvivors.find((s) => s.id === expedition.survivorId)
    const inventory = {
      ...snapshot.inventory,
      1: snapshot.inventory[1] - food,
      2: snapshot.inventory[2] - water,
    }
    const draw = ending
      ? { events: [], survivors: nextSurvivors, schedule: snapshot.schedule }
      : scheduleDay({ ...snapshot, day, inventory, survivors: nextSurvivors })
    const diary = ending
      ? [{ id: 'ending', paragraphs: [...deaths, ending] }]
      : makeDiary(day, draw.survivors, deaths)
    if (!ending && !draw.events.length)
      diary[0].paragraphs.push(reflections[(draw.schedule?.random ?? day) % reflections.length])
    set({
      day,
      section: 'diary',
      page: 0,
      eventIndex: 0,
      inventory,
      diary,
      ...draw,
      expedition: explorer && !explorer.alive ? { ...expedition, survivorId: undefined } : expedition,
      pendingRations: blankRations(),
      eventSelections: {},
      eventCharacters: {},
      eventItems: {},
      notice: '',
      ending,
    })
    return { accepted: true, message: ending ?? 'A new day begins.' }
  },
}
export const notebookStore = {
  ...mockGameService,
  restart(seed?: number) {
    snapshot = fresh(seed)
    emit()
  },
  /** A future Java transport can publish its mapped state here without changing notebook pages. */
  loadAuthoritativeSnapshot(next: NotebookSnapshot) {
    snapshot = next
    emit()
  },
  open() {
    set({ open: true })
  },
  close() {
    set({ open: false })
  },
  toggle() {
    set({ open: !snapshot.open })
  },
  section(section: Section) {
    set({ section, page: 0, eventIndex: section === 'events' ? snapshot.eventIndex : 0, notice: '' })
  },
  page(page: number) {
    set({ page: Math.max(0, page), notice: '' })
  },
  eventIndex(eventIndex: number) {
    set({ eventIndex: Math.max(0, Math.min(snapshot.events.length - 1, eventIndex)), notice: '' })
  },
  selectRation(id: SurvivorId, kind: 'food' | 'water') {
    const survivor = snapshot.survivors.find((s) => s.id === id)
    if (!survivor || !eligible(survivor)) return
    const current = snapshot.pendingRations[id][kind]
    const itemId = kind === 'food' ? 1 : 2
    if (!current && selectedCount(kind) >= snapshot.inventory[itemId]) {
      set({ notice: `There is no ${kind} left to allocate.` })
      return
    }
    set({
      pendingRations: {
        ...snapshot.pendingRations,
        [id]: { ...snapshot.pendingRations[id], [kind]: !current },
      },
      notice: '',
    })
  },
  async treat(id: SurvivorId) {
    const s = snapshot.survivors.find((s) => s.id === id)
    if (!s || !eligible(s) || (!s.injured && !s.sick) || !itemAvailable(3)) {
      set({ notice: 'Treatment is unavailable.' })
      return false
    }
    const fever = snapshot.events.find((e) => !e.resolved && (e.id === 'event-5' || e.id === 'event-34'))
    if (fever && snapshot.schedule?.patient === id) {
      const result = await mockGameService.resolveEvent(fever.id, 'a')
      if (!result.accepted) return false
      if (s.injured)
        set({ survivors: snapshot.survivors.map((v) => (v.id === id ? { ...v, injured: false } : v)) })
      return true
    }
    const schedule = snapshot.schedule
    set({
      inventory: { ...snapshot.inventory, 3: snapshot.inventory[3] - 1 },
      schedule:
        schedule?.patient === id ? { ...schedule, due: schedule.due.filter((d) => d.id !== 34) } : schedule,
      survivors: snapshot.survivors.map((v) => (v.id === id ? { ...v, injured: false, sick: false } : v)),
      notice: `${s.name} received the medkit.`,
    })
    return true
  },
  prepare() {
    set({ expedition: { ...snapshot.expedition, preparing: !snapshot.expedition.preparing }, notice: '' })
  },
  explorer(id: SurvivorId) {
    const s = snapshot.survivors.find((v) => v.id === id)
    if (s && eligible(s) && !s.injured && !s.sick && !snapshot.expedition.pending)
      set({ expedition: { ...snapshot.expedition, survivorId: id }, notice: '' })
  },
  equipment(itemId: ItemId) {
    if (itemId !== 4 || !itemAvailable(itemId) || snapshot.damaged?.includes(itemId)) return
    const equipment = snapshot.expedition.equipment.includes(itemId) ? [] : [itemId]
    set({ expedition: { ...snapshot.expedition, equipment, capacity: 4 }, notice: '' })
  },
  selectEvent(choiceId: string) {
    const e = currentEvent()
    if (e) set({ eventSelections: { ...snapshot.eventSelections, [e.id]: choiceId }, notice: '' })
  },
  eventPerson(id: SurvivorId) {
    const e = currentEvent()
    const s = snapshot.survivors.find((v) => v.id === id)
    if (e && s && eligible(s))
      set({ eventCharacters: { ...snapshot.eventCharacters, [e.id]: id }, notice: '' })
  },
  eventItem(itemId: ItemId) {
    const e = currentEvent()
    if (e && itemAvailable(itemId))
      set({ eventItems: { ...snapshot.eventItems, [e.id]: itemId }, notice: '' })
  },
  async confirmEvent() {
    const e = currentEvent()
    if (!e || e.resolved) return { accepted: false, message: 'No decision is waiting.' }
    const selected =
      e.kind === 'CHARACTER_SELECTION'
        ? snapshot.eventCharacters[e.id] || ''
        : snapshot.eventSelections[e.id] || (e.kind === 'CHARACTER_AND_ITEM' ? 'go' : '')
    if (e.kind === 'CHARACTER_SELECTION' || e.kind === 'CHARACTER_AND_ITEM') {
      if (!snapshot.eventCharacters[e.id]) return { accepted: false, message: 'Choose someone first.' }
      if (e.kind === 'CHARACTER_AND_ITEM' && !snapshot.eventItems[e.id])
        return { accepted: false, message: 'Choose equipment first.' }
    }
    if (!selected) return { accepted: false, message: 'Make a choice before continuing.' }
    return mockGameService.resolveEvent(e.id, selected)
  },
  previewDay(day: number) {
    day = Math.max(1, Math.min(30, Math.floor(day)))
    if (day === snapshot.day) return
    const draw = scheduleDay({ ...snapshot, day, events: [], schedule: newSchedule(snapshot.schedule?.seed) })
    set({
      day,
      ...draw,
      diary: makeDiary(day, draw.survivors),
      eventIndex: 0,
      page: 0,
      notice: '',
      ending: undefined,
      eventSelections: {},
      eventCharacters: {},
      eventItems: {},
    })
  },
  previewEvent(id: string) {
    const found = allPreviewEvents.find((e) => e.id === id)
    if (found)
      set({
        events: [{ ...found, resolved: false }],
        eventIndex: 0,
        section: 'events',
        page: 0,
        notice: '',
        eventSelections: {},
        eventCharacters: {},
        eventItems: {},
      })
  },
  previewMultiple() {
    const chosen = [eventCatalogue[0], eventCatalogue[1], eventCatalogue[13]]
      .filter(Boolean)
      .map((e) => ({ ...e, resolved: false }))
    set({ events: chosen, section: 'events', eventIndex: 0, notice: '' })
  },
  previewDiaryLong() {
    set({
      diary: [
        ...makeDiary(snapshot.day, snapshot.survivors),
        {
          id: 'long',
          paragraphs: Array.from(
            { length: 12 },
            (_, i) =>
              `The ${i + 1}th note in the register tells us that the bunker is still standing, but each day asks a little more of everyone.`,
          ),
        },
      ],
      section: 'diary',
      page: 0,
    })
  },
  previewSupplyDelta() {
    set({
      diary: [
        {
          id: 'supplies',
          paragraphs: [
            'We found a forgotten parcel beneath the cupboard. It contained supplies the bunker can use.',
            'For once, the morning has given us something back.',
          ],
          deltas: [
            { itemId: 1, amount: 2 },
            { itemId: 2, amount: 1 },
            { itemId: 3, amount: 1 },
          ],
        },
      ],
      section: 'diary',
      page: 0,
    })
  },
  previewReturn() {
    set({
      survivors: snapshot.survivors.map((s) =>
        s.id === snapshot.expedition.survivorId ? { ...s, away: false } : s,
      ),
      expedition: {
        ...snapshot.expedition,
        pending: false,
        returnDay: undefined,
        report: {
          id: 'return',
          paragraphs: [
            'We heard three knocks followed by a familiar voice. Our explorer returned from the ruins, exhausted but still standing.',
            'The recovered supplies are recorded below.',
          ],
          deltas: [
            { itemId: 1, amount: 3 },
            { itemId: 2, amount: 2 },
            { itemId: 8, amount: 1 },
          ],
        },
      },
      section: 'expedition',
      page: 3,
      notice: '',
    })
  },
  previewExpeditionStep(step: 0 | 1 | 2) {
    set({
      expedition: {
        ...snapshot.expedition,
        preparing: step > 0,
        survivorId: step === 2 ? snapshot.expedition.survivorId || 'ahsan' : snapshot.expedition.survivorId,
        pending: false,
      },
      section: 'expedition',
      page: step,
      notice: '',
    })
  },
  previewRationScenario(kind: 'hungry' | 'limited' | 'injured') {
    set({
      section: 'rations',
      page: 0,
      inventory: kind === 'limited' ? { ...snapshot.inventory, 1: 1, 2: 1 } : snapshot.inventory,
      survivors: snapshot.survivors.map((s, i) => ({
        ...s,
        daysWithoutFood: kind === 'hungry' ? limits.food.warning : 0,
        daysWithoutWater: kind === 'hungry' ? limits.water.warning : 0,
        hungry: kind === 'hungry',
        dehydrated: kind === 'hungry',
        injured: kind === 'injured' && i === 0,
      })),
      pendingRations: blankRations(),
      notice: '',
    })
  },
  previewEnding(ending: string) {
    set({
      day: 30,
      ending,
      diary: [
        {
          id: 'ending',
          paragraphs: [`The thirtieth day has ended. The survival engine reported: ${ending}.`],
        },
      ],
      section: 'diary',
      page: 0,
    })
  },
  stock(id: ItemId, quantity: number) {
    set({ inventory: { ...snapshot.inventory, [id]: Math.max(0, quantity) }, notice: '' })
  },
  previewSevere(id: SurvivorId, kind: 'food' | 'water') {
    set({
      survivors: snapshot.survivors.map((s) =>
        s.id !== id
          ? s
          : kind === 'food'
            ? { ...s, hungry: true, daysWithoutFood: 5 }
            : { ...s, dehydrated: true, daysWithoutWater: 4 },
      ),
    })
  },
  previewMorale(id: SurvivorId, morale: number) {
    set({ survivors: snapshot.survivors.map((s) => (s.id === id ? { ...s, morale } : s)) })
  },
  condition(
    id: SurvivorId,
    condition: keyof Pick<
      NotebookSnapshot['survivors'][number],
      'alive' | 'away' | 'sick' | 'injured' | 'exhausted' | 'hungry' | 'dehydrated' | 'tired'
    >,
    value: boolean,
  ) {
    set({
      survivors: snapshot.survivors.map((s) =>
        s.id === id
          ? {
              ...s,
              [condition]: value,
              ...(condition === 'alive'
                ? { deathDay: value ? undefined : (s.deathDay ?? snapshot.day) }
                : {}),
              ...(condition === 'hungry' ? { daysWithoutFood: value ? limits.food.warning : 0 } : {}),
              ...(condition === 'dehydrated' ? { daysWithoutWater: value ? limits.water.warning : 0 } : {}),
            }
          : s,
      ),
    })
  },
  expeditionPending(pending: boolean) {
    set({
      survivors: snapshot.survivors.map((s) =>
        s.id === snapshot.expedition.survivorId ? { ...s, away: pending } : s,
      ),
      expedition: { ...snapshot.expedition, pending, returnDay: pending ? snapshot.day + 2 : undefined },
    })
  },
  notice(message: string) {
    set({ notice: message })
  },
  busy(busy: boolean) {
    set({ busy })
  },
}
export const useNotebook = () => useSyncExternalStore(notebookStore.subscribe, notebookStore.getSnapshot)
