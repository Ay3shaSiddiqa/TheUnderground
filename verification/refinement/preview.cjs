const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] }),
    p = await b.newPage({ viewport: { width: 1440, height: 900 } })
  try {
    p.on('pageerror', (e) => console.log('ERROR', e.message))
    p.setDefaultTimeout(12000)
    const snap = async (n, ms = 650) => {
      await p.waitForTimeout(ms)
      await p.screenshot({ path: 'verification/refinement/' + n + '.jpg', quality: 93 })
      console.log(n)
    }
    await p.goto('http://127.0.0.1:5173/?preview=1')
    await p.waitForSelector('.nb-register', { state: 'attached' })
    await p.waitForTimeout(1300)
    await p.evaluate(async () => {
      const get = async (name) =>
        import(performance.getEntriesByType('resource').find((e) => e.name.includes(name)).name)
      window.n = (await get('/src/notebook/service.ts')).notebookStore
      window.c = (await get('/src/state/characterStore.ts')).characterStore
      window.ids = ['ahsan', 'hamza', 'riya', 'areeba']
      window.reset = () => {
        n.restart(41)
        n.close()
        c.reset()
      }
      reset()
    })
    await snap('healthy', 1200)
    console.log(
      'FPS',
      await p.evaluate(
        () =>
          new Promise((r) => {
            let i = 0,
              start = performance.now()
            requestAnimationFrame(function frame(t) {
              i++
              if (t - start > 2000) r((i * 1000) / (t - start))
              else requestAnimationFrame(frame)
            })
          }),
      ),
    )
    await p.evaluate(() => {
      for (let i = 1; i <= 15; i++) n.stock(i, 3)
    })
    await snap('stocked')
    await p.mouse.move(145, 329)
    await snap('hover')
    console.log('radio hover', await p.locator('.condition-layer').textContent())
    await p.mouse.move(50, 80)
    await p.evaluate(() => c.wrestle())
    await snap('match', 1250)
    await snap('match-win', 2000)
    await p.evaluate(() => c.reset())
    await p.evaluate(() => {
      n.condition('riya', 'sick', true)
    })
    await snap('sick-one')
    await p.evaluate(() => {
      ids.forEach((id) => n.condition(id, 'sick', true))
    })
    await snap('sick-all')
    await p.evaluate(() => {
      reset()
      n.condition('hamza', 'injured', true)
    })
    await snap('injured')
    await p.evaluate(() => {
      ids.forEach((id) => n.condition(id, 'injured', true))
    })
    await snap('injured-all')
    await p.evaluate(() => {
      reset()
      n.condition('areeba', 'away', true)
    })
    await snap('away')
    for (let name of [
      'startBugSpray',
      'catchRat',
      'showRadio',
      'showMap',
      'pickCard',
      'throwDice',
      ...['AHSAN', 'HAMZA', 'RIYA', 'AREEBA'],
    ]) {
      await p.evaluate((k) => {
        reset()
        if (c[k]) c[k]()
        else c.treat('MEDKIT_' + k)
      }, name)
      await snap(name, 1300)
    }
    await p.evaluate(() => {
      reset()
      n.open()
    })
    for (let [width, height] of [
      [1920, 1080],
      [1440, 900],
      [1280, 720],
      [1470, 760],
    ]) {
      await p.setViewportSize({ width, height })
      await snap('diary-' + width)
    }
    for (let [name, cmd] of Object.entries({
      rations: () => n.section('rations'),
      explorer: () => n.previewExpeditionStep(1),
      gear: () => n.previewExpeditionStep(2),
      person: () => n.previewEvent('preview-person'),
      binary: () => n.previewEvent('event-30'),
      trade: () => n.previewEvent('preview-trade'),
      merchant: () => n.previewEvent('event-10'),
      item: () => n.previewEvent('event-1'),
      both: () => n.previewEvent('preview-combined'),
      loss: () => ids.forEach((id) => n.condition(id, 'alive', false)),
      success: () => {
        n.restart(22)
        n.previewEnding('MILITARY_RESCUE')
      },
    })) {
      await p.evaluate(cmd)
      await snap(name, 850)
    }
    await p.evaluate(() => reset())
  } finally {
    await b.close()
  }
})()
