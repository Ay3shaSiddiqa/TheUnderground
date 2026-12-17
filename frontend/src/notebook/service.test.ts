import { newSchedule } from './mockScheduler.ts'
import { storedProps } from '../scenes/bunker/storage.ts'
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { notebookStore as store } from './service.ts'

const state = store.getSnapshot
const initial = { ...state(), schedule: newSchedule(123, { quiet: 100, single: 0, double: 0 }) }
beforeEach(() => store.loadAuthoritativeSnapshot(initial))

async function finish() {
  for (const event of state().events) {
    const result = await store.resolveEvent(event.id, event.choices[1].id)
    assert.equal(result.accepted, true)
  }
  assert.equal((await store.finishDay()).accepted, true)
}

test('warnings start after two full days without water and three without food', async () => {
  await finish()
  assert.equal(state().survivors[0].dehydrated, false)
  store.previewEvent('event-3')
  assert.equal((await store.finishDay()).accepted, false)
  assert.equal(state().survivors[0].daysWithoutWater, 1)
  await finish()
  assert.equal(state().survivors[0].dehydrated, true)
  assert.equal(state().survivors[0].hungry, false)
  await finish()
  assert.equal(state().survivors[0].hungry, true)
  assert.equal(state().survivors[0].dehydrated, true)
})

test('water and food reset independently for each survivor, including on the last safe day', async () => {
  for (let i = 0; i < 4; i++) await finish()
  store.selectRation('ahsan', 'water')
  store.selectRation('bakar', 'food')
  store.selectRation('ayesha', 'water')
  await finish()
  const [ahsan, bakar, ayesha] = state().survivors
  assert.deepEqual([ahsan.alive, ahsan.daysWithoutWater, ahsan.hungry], [true, 0, true])
  assert.equal(bakar.alive, false)
  assert.equal(bakar.daysWithoutWater, 5)
  assert.match(state().diary[0].paragraphs.join(' '), /Bakar died of dehydration/)
  assert.equal(ayesha.alive, true)
  store.selectRation('bakar', 'water')
  assert.equal(state().pendingRations.bakar.water, false)
  store.selectRation('ahsan', 'food')
  await finish()
  const [fed, dead, starved] = state().survivors
  assert.deepEqual([fed.alive, fed.daysWithoutFood, fed.daysWithoutWater, fed.hungry], [true, 0, 1, false])
  assert.deepEqual(dead, bakar)
  assert.equal(starved.daysWithoutFood, 6)
  assert.equal(starved.alive, false)
  assert.match(state().diary[0].paragraphs.join(' '), /Ayesha died of starvation/)
  assert.equal(state().inventory[1], initial.inventory[1] - 2)
  assert.equal(state().inventory[2], initial.inventory[2] - 2)
})

test('five missed water rations end the game if nobody survived', async () => {
  for (let i = 0; i < 5; i++) await finish()
  assert.ok(state().ending)
  assert.equal(state().events.length, 0)
  assert.equal((await store.finishDay()).accepted, false)
  assert.equal(state().day, 6)
})

test('games can be played without their usual featured player', async () => {
  store.condition('bakar', 'alive', false)
  store.condition('ayesha', 'alive', false)
  store.condition('kiran', 'away', true)
  for (const [id, animation] of [
    ['event-7', 'PLAYING_BOARD_GAMES'],
    ['event-8', 'PLAYING_CARDS'],
  ]) {
    store.previewEvent(id)
    store.selectEvent('a')
    const result = await store.confirmEvent()
    assert.equal(result.accepted, true)
    assert.equal(result.animation, animation)
    assert.doesNotMatch(result.message, /Ayesha|Bakar|Kiran/)
  }
})

test('shelves cap rations at two and only show one medkit', () => {
  for (const amount of [0, 1, 2, 8]) {
    for (const id of [1, 2, 3] as const) store.stock(id, amount)
    const props = storedProps(state(), 'IDLE_SITTING')
    assert.equal(props.cans, Math.min(2, amount))
    assert.equal(props.bottles, Math.min(2, amount))
    assert.equal(props.medkit, amount > 0)
    assert.equal(state().inventory[3], amount)
  }
})

test('consumption removes empty supplies and restocking restores them', async () => {
  const props = () => storedProps(state(), 'IDLE_SITTING')
  for (const id of [1, 2, 3] as const) store.stock(id, 1)
  store.condition('ahsan', 'injured', true)
  assert.equal(await store.treat('ahsan'), true)
  assert.equal(props().medkit, false)
  store.selectRation('bakar', 'food')
  store.selectRation('bakar', 'water')
  await finish()
  assert.equal(props().cans, 0)
  assert.equal(props().bottles, 0)
  store.previewEvent('event-1')
  store.selectEvent('a')
  assert.equal((await store.confirmEvent()).accepted, true)
  assert.equal(props().spray, false)
  store.stock(11, 1)
  assert.equal(props().spray, true)
})

test('equipment follows stock and disappears from its shelf while in use', () => {
  assert.equal(storedProps(state(), 'USING_RADIO').radio, false)
  assert.equal(storedProps(state(), 'USING_MAP').map, false)
  assert.equal(storedProps(state(), 'MEDKIT_AHSAN').medkit, false)
  assert.equal(storedProps(state(), 'PLAYING_CARDS').cards, false)
  assert.equal(storedProps(state(), 'PLAYING_BOARD_GAMES').board, false)
  assert.equal(storedProps(state(), 'RAT_CATCHER').catcher, false)
  for (const id of [3,4,5,6,7,8,9,10,11,12,13,14,15] as const) store.stock(id, 0)
  const { cans, bottles, ...equipment } = storedProps(state(), 'IDLE_SITTING')
  assert.equal(cans + bottles, 4)
  assert.ok(Object.values(equipment).every((value) => !value))
})

test('the last death preserves earlier memorial dates and restarting clears the run', async () => {
  for (let day = 1; day <= 5; day++) {
    if (day === 4) store.selectRation('ayesha', 'water')
    await finish()
  }
  assert.equal(state().ending, undefined)
  assert.equal(state().survivors.find((s) => s.id === 'ayesha')?.alive, true)
  await finish()
  assert.ok(state().ending)
  for (const survivor of state().survivors) {
    assert.equal(survivor.deathDay, survivor.id === 'ayesha' ? 6 : 5)
  }
  store.restart()
  assert.deepEqual(state(), { ...initial, schedule: state().schedule })
  assert.deepEqual(state().schedule?.history, [])
})

test('a pending or resolved double day survives reload, navigation and duplicate requests', async () => {
  store.loadAuthoritativeSnapshot({
    ...initial,
    schedule: newSchedule(52, { quiet: 0, single: 0, double: 100 }),
  })
  await finish()
  assert.equal(state().events.length, 2)
  const [first, second] = state().events
  const saved = JSON.stringify(state())
  store.section('events')
  store.eventIndex(1)
  store.close()
  store.open()
  assert.deepEqual(state().events, [first, second])
  store.loadAuthoritativeSnapshot(JSON.parse(saved))
  assert.ok((await store.resolveEvent(first.id, 'b')).accepted)
  store.loadAuthoritativeSnapshot(JSON.parse(JSON.stringify(state())))
  const after = state()
  assert.ok(!(await store.resolveEvent(first.id, 'b')).accepted)
  assert.equal(state(), after)
  assert.ok(!(await store.finishDay()).accepted)
  await store.resolveEvent(second.id, 'b')
  await store.finishDay()
  const next = JSON.stringify(state())
  store.loadAuthoritativeSnapshot(JSON.parse(saved))
  await finish()
  assert.equal(JSON.stringify(state()), next)
})

test('mock runs replay from a seed and end on day 30 with ordered military decisions', async () => {
  const runs = new Set<string>()
  async function play(seed: number) {
    store.restart(seed)
    store.stock(1, 150)
    store.stock(2, 150)
    const log: string[] = []
    for (let day = 1; day <= 30; day++) {
      assert.equal(state().day, day)
      for (const s of state().survivors) {
        store.selectRation(s.id, 'food')
        store.selectRation(s.id, 'water')
      }
      const events = state().events
      if (day === 1) assert.equal(events.length, 0)
      if (day === 15) assert.equal(events[0].id, 'event-27')
      if (day === 30) assert.equal(events.at(-1)?.id, 'event-30')
      assert.ok(events.length <= 2)
      assert.equal(new Set(events.map((e) => e.id)).size, events.length)
      for (const e of events) {
        log.push(day + ':' + e.id)
        const choice = ['event-27', 'event-28', 'event-29', 'event-30'].includes(e.id) ? 'a' : 'b'
        assert.ok((await store.resolveEvent(e.id, choice)).accepted)
      }
      assert.ok((await store.finishDay()).accepted)
    }
    assert.match(state().ending ?? '', /military/)
    assert.equal((await store.finishDay()).accepted, false)
    return log.join(',')
  }
  for (let seed = 1; seed <= 100; seed++) runs.add(await play(seed))
  assert.equal(runs.size, 100)
  assert.equal(await play(1), [...runs][0])
})

test('danger can appear without its remedy and untreated fever can be cancelled by a medkit', async () => {
  store.loadAuthoritativeSnapshot({
    ...initial,
    day: 8,
    inventory: { ...initial.inventory, 11: 0 },
    schedule: {
      ...newSchedule(17),
      patient: 'ahsan',
      due: [{ id: 34, day: 10 }],
    },
  })
  store.condition('ahsan', 'sick', true)
  assert.ok(await store.treat('ahsan'))
  assert.deepEqual(state().schedule?.due, [])
  let found = false
  for (let seed = 0; seed < 100; seed++) {
    store.restart(seed)
    store.stock(11, 0)
    await finish()
    if (!state().events.some((e) => e.id === 'event-1')) continue
    assert.equal((await store.resolveEvent('event-1', 'a')).accepted, false)
    assert.equal((await store.resolveEvent('event-1', 'b')).accepted, true)
    assert.ok(state().schedule!.due.some((e) => e.id === 32 && e.day >= 5))
    found = true
    break
  }
  assert.ok(found)
})

test('expedition selection accepts only an owned mask and does not consume it', () => {
  store.stock(4, 0)
  store.equipment(4)
  store.stock(3, 1)
  store.equipment(3)
  assert.deepEqual(state().expedition.equipment, [])
  store.stock(4, 1)
  store.equipment(4)
  assert.deepEqual(state().expedition.equipment, [4])
  assert.equal(state().inventory[4], 1)
  store.equipment(4)
  assert.deepEqual(state().expedition.equipment, [])
})
