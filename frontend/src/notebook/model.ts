import rawCatalogue from './eventCatalogue.json' with { type: 'json' }

export const ITEM_NAMES = [
  '',
  'Food',
  'Water',
  'Medkit',
  'Gas mask',
  'Gun',
  'Axe',
  'Radio',
  'Map',
  'Board games',
  'Rat catcher',
  'Bug spray',
  'Flashlight',
  'Suitcase',
  'First-aid handbook',
  'Playing cards',
] as const
export type ItemId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15
/** Mirrors ItemRules.slots in exploration-core. */
export const ITEM_SLOTS: Record<ItemId, number> = {
  1: 1,
  2: 1,
  3: 1,
  4: 1,
  5: 2,
  6: 2,
  7: 2,
  8: 1,
  9: 2,
  10: 1,
  11: 1,
  12: 1,
  13: 2,
  14: 1,
  15: 1,
}
export type Section = 'diary' | 'rations' | 'expedition' | 'events'
export type EventKind =
  | 'INFORMATION'
  | 'YES_NO'
  | 'ITEM_SELECTION'
  | 'CHARACTER_SELECTION'
  | 'CHARACTER_AND_ITEM'
  | 'MULTIPLE_CHOICE'
export type SurvivorId = 'ahsan' | 'bakar' | 'ayesha' | 'kiran'
export const SURVIVOR_IDS: SurvivorId[] = ['ahsan', 'bakar', 'ayesha', 'kiran']
export interface Survivor {
  id: SurvivorId
  name: string
  alive: boolean
  deathDay?: number
  cause?: string
  tired?: boolean
  away: boolean
  sick: boolean
  injured: boolean
  exhausted: boolean
  daysWithoutFood: number
  daysWithoutWater: number
  hungry: boolean
  dehydrated: boolean
  morale: number
  health?: number
}
export interface EventChoice {
  id: string
  label: string
  result?: string
  itemId?: ItemId
  cost?: number
  characterId?: SurvivorId
  enabled?: boolean
}
export interface NotebookEvent {
  id: string
  title: string
  narrative: string[]
  kind: EventKind
  choices: EventChoice[]
  question?: string
  animation?: string
  resolved?: boolean
}
export interface DiaryEntry {
  id: string
  paragraphs: string[]
  deltas?: { itemId: ItemId; amount: number }[]
}
export interface NotebookSnapshot {
  day: number
  open: boolean
  section: Section
  page: number
  eventIndex: number
  diary: DiaryEntry[]
  survivors: Survivor[]
  inventory: Record<ItemId, number>
  events: NotebookEvent[]
  pendingRations: Record<SurvivorId, { food: boolean; water: boolean }>
  expedition: {
    preparing: boolean
    survivorId?: SurvivorId
    equipment: ItemId[]
    pending: boolean
    returnDay?: number
    capacity: number
    report?: DiaryEntry
  }
  eventSelections: Record<string, string>
  eventCharacters: Record<string, SurvivorId | undefined>
  eventItems: Record<string, ItemId | undefined>
  schedule?: import('./mockScheduler.ts').RunSchedule
  notice: string
  busy: boolean
  ending?: string
  log?: string[]
  damaged?: ItemId[]
  travelled?: boolean
}
export const SCENE_FOR_ITEM: Partial<Record<ItemId, string>> = {
  3: '',
  7: 'USING_RADIO',
  8: 'USING_MAP',
  9: 'PLAYING_BOARD_GAMES',
  10: 'RAT_CATCHER',
  11: 'BUG_SPRAY',
  15: 'PLAYING_CARDS',
}
export interface MockRule {
  id: number
  title: string
  narrative: string
  from: number
  until: number
  repeatable: boolean
  weight: number
  choices: {
    id: string
    label: string
    result: string
    itemId?: number
    cost?: number
    food?: number
    water?: number
    morale?: number
    health?: number
    follow?: number
    delay?: number
  }[]
}
export const catalogue: MockRule[] = rawCatalogue
export const eventCatalogue: NotebookEvent[] = catalogue.map((raw) => {
  const itemId = raw.choices[0].itemId as ItemId | undefined
  return {
    id: `event-${raw.id}`,
    title: raw.title,
    narrative: [raw.narrative],
    kind: itemId ? 'ITEM_SELECTION' : 'YES_NO',
    choices: raw.choices.map((choice, index) => ({
      id: choice.id,
      label: choice.label,
      result: choice.result,
      itemId: index === 0 ? itemId : undefined,
      cost: choice.cost,
    })),
    animation: raw.id===13?'USING_RADIO':raw.id===36?'ARM_WRESTLING':itemId ? SCENE_FOR_ITEM[itemId] : undefined,
  }
})
export const extraPreviewEvents: NotebookEvent[] = [
  {
    id: 'preview-info',
    title: 'Quiet morning',
    narrative: ['The ventilation fan is humming again. For once, nothing else is asking for our attention.'],
    kind: 'INFORMATION',
    choices: [],
  },
  {
    id: 'preview-person',
    title: 'At the hatch',
    narrative: ['A faint tapping came from the hatch. Someone should check it.'],
    question: 'Who should investigate?',
    kind: 'CHARACTER_SELECTION',
    choices: SURVIVOR_IDS.map((id) => ({ id, label: id[0].toUpperCase() + id.slice(1), characterId: id })),
  },
  {
    id: 'preview-combined',
    title: 'In the abandoned rooms',
    narrative: ['We found a path into the ruined rooms above. Whoever goes should bring one useful item.'],
    question: 'Who should go, and what should they take?',
    kind: 'CHARACTER_AND_ITEM',
    choices: [{ id: 'go', label: 'Investigate' }],
  },
  {
    id: 'preview-trade',
    title: 'A cautious trader',
    narrative: ['A stranger offered to exchange supplies at the hatch.'],
    question: 'What should we trade?',
    kind: 'MULTIPLE_CHOICE',
    choices: [
      { id: 'food', label: 'Two cans for a medkit', itemId: 1, cost: 2 },
      { id: 'water', label: 'Two bottles for a map', itemId: 2, cost: 2 },
      { id: 'refuse', label: 'Refuse' },
    ],
  },
]
export const allPreviewEvents = [...eventCatalogue, ...extraPreviewEvents]
export const nameFor = (id: SurvivorId) => id[0].toUpperCase() + id.slice(1)
export function statusFor(s: Survivor) {
  if (!s.alive) return 'Deceased'
  if (s.away) return 'Away on expedition'
  return (
    [
      s.injured && 'Injured',
      s.sick && 'Sick',
      s.exhausted ? 'Exhausted' : s.tired && 'Tired',
      s.morale<35 && 'Low spirits',
      s.daysWithoutWater>=4?'Dehydrated':s.dehydrated && 'Thirsty',
      s.daysWithoutFood>=5?'Starving':s.hungry && 'Hungry',
    ]
      .filter(Boolean)
      .join(', ') || 'Holding up'
  )
}
export const eligible = (s: Survivor) => s.alive && !s.away

// The original catalogue names specific volunteers. Keep its wording when
// they are here, and use a neutral version when they are dead or away.
export function eventForSurvivors(event: NotebookEvent, survivors: Survivor[]): NotebookEvent {
  const present = (id: SurvivorId) => survivors.some((s) => s.id === id && eligible(s))
  if (event.id === 'event-1' && !present('ahsan')) {
    return {
      ...event,
      narrative: [
        'There is a tiny committee meeting beside the food shelf. Every member has six legs, and none of them was invited. The bug spray might break up the meeting.',
      ],
    }
  }
  if (event.id === 'event-2' && (!present('ayesha') || !present('kiran'))) {
    return {
      ...event,
      narrative: [
        'Something has been working a night shift in the cupboard. The evidence is a chewed wrapper and a very smug-looking rat. Should we set the catcher?',
      ],
    }
  }
  if (event.id === 'event-7' && !present('bakar')) {
    return {
      ...event,
      narrative: [
        'We have counted the rivets and named the stains on the ceiling. Maybe a board game would help pass the time.',
      ],
    }
  }
  if (event.id === 'event-8' && !present('ayesha')) {
    return {
      ...event,
      choices: event.choices.map((c) =>
        c.id === 'a'
          ? { ...c, result: 'A few rounds of cards took our minds off the bunker. A small victory.' }
          : c,
      ),
    }
  }
  if (event.id === 'event-13' && !present('kiran')) {
    return {
      ...event,
      narrative: [
        'The radio has decided to communicate exclusively in crackles. We should check the tuning before the next useful broadcast passes us by.',
      ],
    }
  }
  return event
}
