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
    for (const id of process.argv.slice(2).map(Number).length
      ? process.argv.slice(2).map(Number)
      : [1, 2, 3, 4]) {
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
      const errors = []
      p.on('pageerror', (e) => {
        console.error(e.message)
        errors.push(e.message)
      })
      p.on('console', (m) => {
        if (m.type() === 'error') console.log(m.text().slice(0, 180))
      })
      await send('new', { layout: 'grid', seed: 42 })
      for (const token of id === 1 ? [4, 12] : [100 + id]) {
        const t = state.trip.loot.find((v) => v.itemId === token)
        await walk(t.x, t.z)
        await send('take', { id: t.id })
        await walk(2, 12)
        await send('take')
      }
      await send('exit')
      let s
      p.on('response', async (r) => {
        if (!r.url().endsWith('/api/game')) return
        try {
          const d = await r.json()
          if (d.opening?.mission) s = d.opening
          state = d
        } catch {}
      })
      await p.goto(url)
      await p.getByText('Click to start').click()
      await p.getByLabel('expedition', { exact: true }).click()
      await p.getByLabel('Prepare an expedition').click()
      const next = () => p.getByLabel('Next page').click()
      await next()
      await p
        .locator('.nb-portrait-choice')
        .nth(id - 1)
        .click()
      await next()
      if (id === 1) {
        const options = p.locator('.nb-equipment:enabled')
        assert.equal(await options.count(), 2)
        await options.first().click()
        await options.last().click()
        assert.equal(await p.locator('.nb-equipment.selected').count(), 1)
        await p.screenshot({ path: 'verification/ruins/prepare.jpg', quality: 90 })
      }
      await next()
      const wait = async (test, limit = 5000) => {
        const until = Date.now() + limit
        while (!test()) {
          if (Date.now() > until) throw Error([id, test, s?.x, s?.z, s?.notice, errors])
          await p.waitForTimeout(15)
        }
      }
      const shot = async (name) =>
        p.screenshot({ path: 'verification/ruins/' + id + '-' + name + '.jpg', quality: 90 })
      await wait(() => s?.ready, 18000)
      assert.equal(s.mission.actorId, id)
      assert.equal(s.mission.gear, id === 1 ? 12 : 0)
      await p.waitForSelector('[data-motion="Idle"]')
      await shot('idle')
      await p.keyboard.down('a')
      await p.waitForSelector('[data-motion="Walk"]')
      await p.keyboard.down('Shift')
      await p.waitForSelector('[data-motion="Run"]')
      await shot('run')
      await wait(() => s.x < 12.4)
      await p.keyboard.up('a')
      await p.keyboard.up('Shift')
      await p.waitForTimeout(360)
      console.log(id, s.x, s.z, s.nearby)
      const item = s.loot.find((l) => l.id === s.nearby)
      assert(item)
      await p.keyboard.press('e')
      if (s.mission.crates.includes(item.id)) {
        await wait(() => !s.mission.crates.includes(item.id))
        await p.keyboard.press('e')
      }
      await wait(() => !s.loot.some((l) => l.id === item.id))
      await p.mouse.click(730, 450)
      await wait(() => s.mission.uses > 0)
      await p.keyboard.down('d')
      await p.keyboard.down('Shift')
      await wait(() => s.x > 15.6)
      await p.keyboard.up('d')
      await p.keyboard.up('Shift')
      await wait(() => s.zone)
      await p.keyboard.press('f')
      await p.waitForSelector('.nb-register')
      await wait(() => state.report)
      assert.equal(state.stock[item.itemId - 1].quantity, item.itemId <= 2 ? 3 : 1)
      assert(!state.people[id - 1].away)
      assert.deepEqual(errors, [])
      if (id === 1) {
        await p.waitForTimeout(550)
        await shot('report')
      }
      console.log(state.report)
      await p.close()
    }
  } finally {
    await b.close()
  }
})()
