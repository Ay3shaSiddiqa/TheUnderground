// Drive the actual 20 Hz service with a fresh cookie. Same strategy as CampaignChecks.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
function direction(t, x, z) {
  const queue = [[t.x, t.z, null]],
    seen = new Set()
  for (const [u, v, first] of queue) {
    if (u === x && v === z) return first
    if (seen.has(u + v * 18)) continue
    seen.add(u + v * 18)
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      if ([0, 3, 4].includes(t.tiles[v + dz][u + dx])) queue.push([u + dx, v + dz, first || { x: dx, z: dz }])
    }
  }
  throw Error('No path')
}
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
    const url = process.env.GAME_URL || 'http://127.0.0.1:4173/'
    let state
    async function send(op, params = {}) {
      const result = await p.request.post(new URL('/api/game', url).href, {
        headers: { 'X-Underground': '1' },
        form: { revision: state?.revision || 0, op, ...params },
      })
      if (!result.ok()) throw Error(await result.text())
      state = await result.json()
    }
    async function walk(x, z) {
      while (true) {
        const dir = direction(state.trip, x, z)
        if (!dir) break
        const { x: u, z: v } = state.trip
        await send('move', dir)
        while (u === state.trip.x && v === state.trip.z) {
          await p.waitForTimeout(45)
          await send('state')
        }
      }
      await send('move', { x: 0, z: 0 })
    }
    await send('new', { layout: 'grid', seed: 42 })
    for (const batch of [
      [7, 8, 12],
      [1, 1, 1, 1],
      [2, 2, 2, 2],
      [2, 14, 3, 11],
    ]) {
      for (const id of batch) {
        const t = state.trip
        const dist = (l) => Math.abs(l.x - t.x) + Math.abs(l.z - t.z)
        const target = t.loot.filter((l) => l.itemId === id).sort((a, b) => dist(a) - dist(b))[0]
        await walk(target.x, target.z)
        await send('take')
      }
      await walk(2, 12)
      await send('take')
    }
    console.log('Time left', state.trip.remainingMs)
    await send('exit')
    assert.equal(state.stock[0].quantity, 12)
    assert.equal(state.stock[1].quantity, 15)
    while (!state.ending) {
      const {
        day,
        people: [actor],
      } = state
      if (actor.daysWithoutFood >= 2 && state.stock[0].quantity) await send('ration', { id: 1, item: 1 })
      if (actor.daysWithoutWater >= 1 && state.stock[1].quantity) await send('ration', { id: 1, item: 2 })
      while (state.events.some((e) => e.choice < 0) && !state.ending) {
        const event = state.events.find((e) => e.choice < 0)
        const a = event.actions[0]
        await send('decide', { day, id: event.id, choice: a.enabled && ![1, 2].includes(a.item) ? 0 : 1 })
      }
      if (!state.ending) await send('next', { day })
    }
    console.log('Ending', state.ending, state.day)
    assert.equal(state.day, 30)
    assert.equal(state.ending, 'MILITARY_RESCUE')
    await p.goto(url)
    await p.getByText('Last entry').click()
    await p.getByText('Above ground').waitFor()
    await p.waitForTimeout(1200)
    await p.screenshot({ path: 'verification/refinement/success-live.jpg', quality: 94 })
    await p.getByText('Survival log').click()
    await p.locator('.log').waitFor()
    assert.match(await p.locator('.log').textContent(), /Identification signal/)
  } finally {
    await b.close()
  }
})()
