const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const p = await b.newPage({ viewport: { width: 1280, height: 780 } })
  let s, day, start, end
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', async (r) => {
    if (!r.url().endsWith('/api/game')) return
    let d
    try {
      d = await r.json()
    } catch {
      return
    }
    if (d.opening) {
      s = d.opening
      if (!start && s.ready) start = Date.now()
    } else if (d.day && !day) {
      day = d
      end = Date.now()
    }
  })
  const wait = async (fn, timeout = 4000) => {
    const deadline = Date.now() + timeout
    while (!fn()) {
      if (Date.now() > deadline)
        throw Error('Timed out ' + fn + ' ' + [s?.x, s?.z, s?.notice, s?.nearby, errors])
      await p.waitForTimeout(12)
    }
  }
  async function snap(n) {
    console.log(n, s.x.toFixed(2), s.z.toFixed(2), s.remainingMs, s.slots, s.nearby, s.notice)
    await p.screenshot({ path: 'verification/juniper/' + n + '.jpg', quality: 93 })
  }
  async function move(axis, dest, run = false) {
    let diff = dest - s[axis]
    if (Math.abs(diff) < 0.09) return
    const key = axis === 'x' ? (diff > 0 ? 'd' : 'a') : diff > 0 ? 's' : 'w'
    if (run) await p.keyboard.down('Shift')
    await p.keyboard.down(key)
    await wait(() => Math.sign(diff) * (dest - s[axis]) < (run ? 0.44 : 0.21))
    await p.keyboard.up(key)
    if (run) await p.keyboard.up('Shift')
    await p.waitForTimeout(360)
  }
  async function press(key) {
    const n = s.action
    await p.keyboard.press(key)
    await wait(() => s.action > n)
    await p.waitForTimeout(230)
  }
  try {
    await p.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/')
    await p.getByText('Click to start').click()
    await wait(() => s?.ready, 18000)
    await p.waitForSelector('[data-motion="Idle"]')
    await snap('hatch')
    await move('x', 14.45)
    await move('z', 9.98)
    await move('x', 13.94)
    await snap('pickup')
    assert(s.nearby)
    await press('e')
    assert.equal(s.notice, 'Picked up')
    await snap('reach')
    await press('f')
    assert.equal(s.notice, 'Return to the hatch')
    assert(s.deposited.every((n) => n === 0))
    await move('x', 14.45)
    await move('z', 6.7)
    await move('x', 16.2)
    assert(s.zone)
    await press('f')
    assert.equal(s.notice, 'Supplies deposited')
    const bank = s.deposited
    assert.equal(bank[1] + bank[2], 3)
    await snap('deposit')
    await press('f')
    assert.deepEqual(s.deposited, bank)
    await move('x', 14.82)
    await move('z', 4.12)
    await move('x', 18)
    await move('z', 3.32)
    assert.equal(s.nearby, 104)
    await snap('rescue')
    await press('e')
    assert.deepEqual(s.slots, [104,104,0,0])
    assert.equal(s.people.length, 2)
    await p.getByAltText('Areeba').waitFor({ timeout: 2000 })
    await snap('passenger')
    await move('z', 4.12)
    await move('x', 14.82)
    await move('z', 6.7)
    await move('x', 16.2)
    await press('f')
    assert.deepEqual(s.rescued, [1,4])
    assert.deepEqual(s.slots, [0,0,0,0])
    await snap('rescued')
    await p.keyboard.down('a')
    await p.waitForSelector('[data-motion="Walk"]')
    await snap('walk')
    await p.keyboard.down('Shift')
    await p.waitForSelector('[data-motion="Run"]')
    await snap('run')
    await wait(() => s.x < 4)
    await p.keyboard.up('Shift')
    await p.keyboard.up('a')
    await p.waitForTimeout(420)
    await snap('living')
    await move('x', 2.94)
    await move('z', 3.54)
    await move('x', 3.12)
    await snap('lounge')
    if (s.nearby) await press('e')
    await wait(() => s.remainingMs <= 9600, 61000)
    await snap('warning')
    await wait(() => day, 15000)
    await p.waitForSelector('.nb-register')
    await p.waitForTimeout(900)
    await snap('arrival')
    assert.deepEqual(
      day.stock.map((i) => i.quantity),
      bank.slice(1),
    )
    assert.equal(day.day, 1)
    assert.deepEqual(day.people.filter((person) => person.alive).map(p=>p.id), [1,4])
    assert.deepEqual(errors, [])
    console.log(
      'elapsed',
      end - start,
      'ms. Day 1',
      day.stock.map((i) => i.quantity),
    )
  } finally {
    await b.close()
  }
})()
