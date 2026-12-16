import { storedProps } from '../scenes/bunker/storage.ts'
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { notebookStore as store } from './service.ts'

const state = store.getSnapshot
const initial = state()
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
  store.selectRation('hamza', 'food')
  store.selectRation('riya', 'water')
  await finish()
  const [ahsan, hamza, riya] = state().survivors
  assert.deepEqual([ahsan.alive, ahsan.daysWithoutWater, ahsan.hungry], [true, 0, true])
  assert.equal(hamza.alive, false)
  assert.equal(hamza.daysWithoutWater, 5)
  assert.match(state().diary[0].paragraphs.join(' '), /Hamza died of dehydration/)
  assert.equal(riya.alive, true)
  store.selectRation('hamza', 'water')
  assert.equal(state().pendingRations.hamza.water, false)
  store.selectRation('ahsan', 'food')
  await finish()
  const [fed, dead, starved] = state().survivors
  assert.deepEqual([fed.alive, fed.daysWithoutFood, fed.daysWithoutWater, fed.hungry], [true, 0, 1, false])
  assert.deepEqual(dead, hamza)
  assert.equal(starved.daysWithoutFood, 6)
  assert.equal(starved.alive, false)
  assert.match(state().diary[0].paragraphs.join(' '), /Riya died of starvation/)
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
  store.condition('hamza', 'alive', false)
  store.condition('riya', 'alive', false)
  store.condition('areeba', 'away', true)
  for (const [id, animation] of [
    ['event-7', 'PLAYING_BOARD_GAMES'],
    ['event-8', 'PLAYING_CARDS'],
  ]) {
    store.previewEvent(id)
    store.selectEvent('a')
    const result = await store.confirmEvent()
    assert.equal(result.accepted, true)
    assert.equal(result.animation, animation)
    assert.doesNotMatch(result.message, /Riya|Hamza|Areeba/)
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
  store.selectRation('hamza', 'food')
  store.selectRation('hamza', 'water')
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
  for (const id of [3, 4, 6, 7, 8, 11, 12, 14] as const) store.stock(id, 0)
  const { cans, bottles, ...equipment } = storedProps(state(), 'IDLE_SITTING')
  assert.equal(cans + bottles, 4)
  assert.ok(Object.values(equipment).every((value) => !value))
})

test('the last death preserves earlier memorial dates and restarting clears the run', async () => {
  for (let day = 1; day <= 5; day++) {
    if (day === 4) store.selectRation('riya', 'water')
    await finish()
  }
  assert.equal(state().ending, undefined)
  assert.equal(state().survivors.find(s => s.id === 'riya')?.alive, true)
  await finish()
  assert.ok(state().ending)
  for (const survivor of state().survivors) {
    assert.equal(survivor.deathDay, survivor.id === 'riya' ? 6 : 5)
  }
  store.restart()
  assert.deepEqual(state(), initial)
})
