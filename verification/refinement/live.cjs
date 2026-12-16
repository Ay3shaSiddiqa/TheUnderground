const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] }),
    p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  try {
    p.on('pageerror', (e) => console.log(e.message))
    p.setDefaultTimeout(5500)
    const snap = async (n) => {
      await p.waitForTimeout(1000)
      await p.screenshot({ path: 'verification/refinement/' + n + '.jpg', quality: 93 })
    }
    await p.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/')
    const api = async (op, fields = {}) => {
      const resp = await p.request.post(new URL('/api/game', p.url()).href, {
        headers: { 'X-Underground': '1' },
        form: { op, ...fields },
      })
      if (!resp.ok()) throw Error(await resp.text())
      return resp.json()
    }
    await snap('intro')
    await p.getByText('Click to start').click()
    await p.waitForSelector('.carry', { timeout: 20000 })
    await snap('scavenge')
    await p.waitForSelector('.nb-register', { timeout: 75000 })
    await snap('arrival')
    await p.keyboard.press('j')
    await snap('depleted')
    await p.keyboard.press('j')
    await p.getByLabel('expedition', { exact: true }).click()
    await p.getByLabel('Prepare an expedition').click()
    const next = async () => {
      await p.waitForTimeout(370)
      await p.getByLabel('Next page').click()
    }
    await next()
    await p.locator('.nb-portrait-choice').first().click()
    await next()
    await next()
    await p.waitForSelector('.expedition-3d .carry',{timeout:20000})
    await snap('ruins')
    await p.keyboard.press('f')
    await snap('report')
    await p.waitForSelector('.nb-register')
    let d = await api('state')
    if (!d.report || d.people[0].away) throw Error('return failed')
    await p.getByLabel('events', { exact: true }).click()
    await p.getByLabel('Finish or record this day').click()
    await p.getByLabel('Finish the day', { exact: true }).click()
    await p.waitForSelector('[aria-label="Survival register, day 2"]')
    d = await api('state')
    const first = JSON.stringify(d.events)
    await p.reload()
    await p.getByText('Click to start').click()
    await p.waitForSelector('.nb-register')
    await p.getByLabel('events', { exact: true }).click()
    await snap('live-events')
    d = await api('state')
    if (d.day !== 2 || JSON.stringify(d.events) !== first) throw Error('Rerolled on refresh')
    if (d.events.length) {
      await p.locator('.nb-event button').last().click()
      await p.locator('.nb-footer button').last().click()
      await p.waitForSelector('.nb-event-result')
      d = await api('state')
      if (d.events[0].choice !== 1) throw Error('Lost choice')
    }
    while (!d.ending) {
      for (const e of d.events)
        if (e.choice < 0 && !d.ending)
          d = await api('decide', { revision: d.revision, day: d.day, id: e.id, choice: 1 })
      if (!d.ending) d = await api('next', { revision: d.revision, day: d.day })
    }
    console.log(
      d.ending,
      d.day,
      d.people.map((s) => s.cause),
    )
    await p.reload()
    await p.getByText('Last entry').click()
    await p.waitForSelector('.memorial')
    await snap('loss-live')
    console.log(await p.locator('.epitaph').allTextContents())
    await p.getByText('Try Again').click()
    await p.waitForSelector('.carry', { timeout: 20000 })
    await p.getByLabel('Pause', { exact: true }).click()
    await p.waitForSelector('.shade')
    const paused = await api('state')
    await p.reload()
    await p.getByText('Click to start').click()
    await p.waitForSelector('.carry', { timeout: 20000 })
    const resumed = await api('state')
    console.log(
      'Reload test',
      paused.paused,
      paused.opening.remainingMs,
      resumed.paused,
      resumed.opening.remainingMs,
    )
    if (!paused.paused || resumed.paused || resumed.opening.remainingMs > paused.opening.remainingMs)
      throw Error('Timer restore')
    // Exercise an incident even when the random opening produced a quiet day.
    await p.getByLabel('Pause', { exact: true }).click()
    await p.waitForSelector('.shade')
    await p.reload()
    await p.waitForSelector('.start-scene:enabled')
    d = await api('state')
    for (let seed = 1; seed < 60; seed++) {
      d = await api('new', { layout: 'grid', seed, revision: d.revision })
      d = await api('exit', { revision: d.revision })
      d = await api('next', { day: 1, revision: d.revision })
      if (d.events.length) break
    }
    if (!d.events.length) throw Error('No incident')
    await p.reload()
    await p.getByText('Click to start').click()
    await p.waitForSelector('.nb-register')
    await p.getByLabel('events', { exact: true }).click()
    await snap('decision-live')
    await p.locator('.nb-event button').last().click()
    await p.locator('.nb-footer button').last().click()
    await p.waitForSelector('.nb-event-result')
    const settled = await api('state')
    if (settled.events[0].choice !== 1) throw Error('No decision recorded')
    const duplicate = await p.request.post(new URL('/api/game', p.url()).href, {
      headers: { 'X-Underground': '1' },
      form: { op: 'decide', day: 2, id: d.events[0].id, choice: 1, revision: d.revision },
    })
    if (duplicate.status() !== 409 || JSON.stringify(settled) !== JSON.stringify(await api('state')))
      throw Error('Duplicate decision')
    console.log('Decision saved, duplicate rejected', d.events[0].instance)
  } finally {
    await b.close()
  }
})()
