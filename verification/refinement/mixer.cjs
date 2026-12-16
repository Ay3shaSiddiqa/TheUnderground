const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const p = await browser.newPage()
    p.setDefaultTimeout(6000)
    await p.addInitScript(() => {
      const connect = AudioNode.prototype.connect
      AudioNode.prototype.connect = function (dest, ...args) {
        if (dest instanceof AudioDestinationNode) {
          const meter = this.context.createAnalyser()
          connect.call(this, meter)
          window.level = () => {
            const samples = new Float32Array(meter.fftSize)
            meter.getFloatTimeDomainData(samples)
            return Math.max(...samples.map(Math.abs))
          }
        }
        return connect.call(this, dest, ...args)
      }
    })
    await p.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/')
    await p.getByText('Click to start').click()
    await p.waitForSelector('.carry', { timeout: 20000 })
    const peak = await (await p.waitForFunction(() => window.level() || false)).jsonValue()
    assert(peak > 0 && peak < 1)
    await p.getByLabel('Pause', { exact: true }).click()
    await p.getByText('Mute', { exact: true }).click()
    await p.waitForTimeout(600)
    const muted = await p.evaluate(() => window.level())
    assert(muted < 0.001)
    await p.reload()
    await p.getByText('Click to start').click()
    await p.waitForSelector('.carry', { timeout: 20000 })
    await p.getByLabel('Pause', { exact: true }).click()
    await p.getByText('Unmute', { exact: true }).waitFor()
    console.log({ peak, muted, restored: true })
  } finally {
    await browser.close()
  }
})()
