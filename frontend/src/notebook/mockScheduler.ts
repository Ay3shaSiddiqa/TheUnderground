// Browser-only preview. The Java engine owns production draws and outcomes.
import { catalogue, eligible, eventCatalogue, type NotebookSnapshot, type SurvivorId } from './model.ts'

export const defaultChances = { quiet: 35, single: 60, double: 5 }
export interface RunSchedule {
  generatedDay: number
  seed: number
  random: number
  chances: typeof defaultChances
  ready: Record<number, number>
  history: { id: number; day: number; choice?: string; forced: boolean }[]
  due: { id: number; day: number }[]
  patient?: SurvivorId
}

export function newSchedule(
  seed = crypto.getRandomValues(new Uint32Array(1))[0],
  chances = defaultChances,
): RunSchedule {
  const values = Object.values(chances)
  if (values.some((v) => !Number.isInteger(v) || v < 0) || values.reduce((a, b) => a + b, 0) !== 100)
    throw new RangeError('Expected percentages summing to 100')
  return {
    generatedDay: 1,
    seed,
    random: seed >>> 0,
    chances: { ...chances },
    ready: {},
    history: [],
    due: [],
  }
}

function draw(run: RunSchedule, bound: number) {
  // Mulberry32. Save the cursor alongside the pending decisions.
  run.random = (run.random + 0x6d2b79f5) >>> 0
  let x = run.random
  x = Math.imul(x ^ (x >>> 15), x | 1)
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
  return Math.floor((((x ^ (x >>> 14)) >>> 0) / 4294967296) * bound)
}

function group(id: number) {
  if ([7, 8, 18, 25, 36].includes(id)) return 7
  if ([13, 14, 23, 27, 35].includes(id)) return 13
  return id === 26 ? 10 : id
}

const rules = new Map(catalogue.map((e) => [e.id, e]))
const templates = new Map(eventCatalogue.map((e) => [e.id, e]))

export function scheduleDay(state: NotebookSnapshot) {
  const { day, inventory: stock, expedition } = state
  const schedule = structuredClone(state.schedule ?? newSchedule())
  if (schedule.generatedDay === day) return { schedule, survivors: state.survivors, events: state.events }
  schedule.generatedDay = day
  const { history, ready, chances } = schedule
  const here = state.survivors.filter(
    (s) => eligible(s) && (!expedition.pending || s.id !== expedition.survivorId),
  )
  const vulnerable = here.filter(
    (s) => s.sick || s.injured || s.hungry || s.dehydrated || s.exhausted || (s.health ?? 100) < 75,
  )
  const morale = Math.min(...here.map((s) => s.morale))
  const players = here.filter((s) => !s.sick && !s.injured && !s.exhausted).length
  const danger = day <= 7 ? 1 : day <= 15 ? 3 : day <= 23 ? 6 : 10
  const pending = (id: number) => schedule.due.some((d) => d.id === id)
  const seen = (id: number) => history.some((e) => e.id === id)
  function weight(e: (typeof catalogue)[number]) {
    const { id, weight: w } = e
    if (
      day < e.from ||
      day > e.until ||
      (!e.repeatable && seen(id)) ||
      day < ready[group(id)] ||
      day < ready[id]
    )
      return 0
    switch (id) {
      case 1:
      case 2:
        return pending(e.choices[1].follow!) ? 0 : w * danger
      case 4:
        return stock[2] ? w * danger : 0
      case 5:
        return vulnerable.length && !pending(34) ? 12 * danger : 0
      case 36:
        return here.filter(s=>(s.id==='bakar'||s.id==='ayesha')&&!vulnerable.includes(s)).length===2?w*3:0
      case 7:
      case 18:
        return players >= 2 && stock[id === 7 ? 9 : 15] ? w * 3 : 0
      case 8:
        return here.length >= 2 ? (6 + Math.floor((100 - morale) / 3)) * danger : 0
      case 9:
      case 17:
        return seen(22) || pending(22) ? 0 : w * 3
      case 10:
        return pending(26) ? 0 : w * 3
      case 12:
      case 21:
        return w * danger
      case 13:
        return stock[7] ? w * danger : 0
      case 14:
        return stock[7] ? w * (day >= 24 ? 12 : 3) : 0
      case 20:
        return Object.entries(stock).some(([k, v]) => +k >= 4 && +k !== 11 && v > 0) ? w * danger : 0
      case 23:
        return expedition.pending && day > (expedition.returnDay ?? 30) ? 70 : 0
      case 25:
        return morale < 35 && players >= 2 && stock[9] ? 16 * danger : 0
      default:
        return w * 3
    }
  }
  let survivors = state.survivors
  const events: NotebookSnapshot['events'] = []
  function add(id: number, forced: boolean) {
    const key = group(id)
    const delay =
      key === 10
        ? 6 + draw(schedule, 5)
        : key === 1 || key === 2
          ? 5 + draw(schedule, 4)
          : 3 + draw(schedule, 3)
    ready[key] = Math.max(ready[key] ?? 0, day + delay)
    if (id === 8) ready[id] = day + 4 + draw(schedule, 3)
    if (id === 5) {
      const patient = vulnerable[draw(schedule, vulnerable.length)].id
      schedule.patient = patient
      survivors = survivors.map((s) => (s.id === patient ? { ...s, sick: true } : s))
    }
    history.push({ id, day, forced })
    events.push({ ...templates.get('event-' + id)!, resolved: false })
  }
  if (day === 15) add(27, true)
  if (day === 30 && !here.length) add(30, true)
  if (day === 1 || !here.length) return { schedule, survivors, events }
  schedule.due.sort((a, b) => a.day - b.day)
  while (events.length < (day === 30 ? 1 : 2) && schedule.due.length && schedule.due[0].day <= day) {
    const { id } = schedule.due.shift()!
    if (id === 34 && !here.some((s) => s.id === schedule.patient && s.sick)) continue
    if (id === 33 && !stock[1]) continue
    if (day === 15 && group(id) === 13) {
      schedule.due.push({ id, day: 16 })
      continue
    }
    add(id, true)
  }
  if (day === 30) add(30, true)
  if (!events.length) {
    const roll = draw(schedule, 100)
    const count = roll < chances.quiet ? 0 : roll < chances.quiet + chances.single ? 1 : 2
    for (let i = 0; i < count; i++) {
      const pool = catalogue.map((e) => ({ id: e.id, w: weight(e) })).filter((e) => e.w > 0)
      if (!pool.length) break
      let ticket = draw(
        schedule,
        pool.reduce((total, e) => total + e.w, 0),
      )
      add(pool.find((e) => (ticket -= e.w) < 0)!.id, false)
    }
  }
  return { schedule, survivors, events }
}

export function consequences(state: NotebookSnapshot, eventId: string, choiceId: string) {
  const id = Number(eventId.replace('event-', ''))
  const choice = rules.get(id)?.choices.find((c) => c.id === choiceId)
  const schedule = structuredClone(state.schedule ?? newSchedule())
  const entry = schedule.history.find((e) => e.day === state.day && e.id === id)
  if (entry) entry.choice = choiceId
  if (entry && choice?.follow) {
    const follow = rules.get(choice.follow)!
    const day = Math.max(follow.from, state.day + (choice.delay ?? 0) + draw(schedule, 3))
    if (
      day <= follow.until &&
      !schedule.due.some((d) => d.id === follow.id) &&
      (follow.repeatable || !schedule.history.some((e) => e.id === follow.id))
    )
      schedule.due.push({ id: follow.id, day })
  }
  const survivors = state.survivors.map((s) => {
    if (!eligible(s) || !choice) return s
    const patient = (id === 5 || id === 34) && s.id === schedule.patient
    const healthChange = (id === 5 || id === 34) && !patient ? 0 : (choice.health ?? 0)
    const health = Math.max(1, Math.min(100, (s.health ?? 100) + healthChange))
    return {
      ...s,
      health,
      morale: Math.max(0, Math.min(100, s.morale + (choice.morale ?? 0))),
      sick: patient && choiceId === 'a' ? false : s.sick,
      exhausted: patient && id === 34 && choiceId === 'b' ? true : s.exhausted,
    }
  })
  return { schedule, survivors, food: choice?.food ?? 0, water: choice?.water ?? 0 }
}
