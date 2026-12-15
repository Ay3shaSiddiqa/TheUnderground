import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const out = 'verification/radio/'
await mkdir(out, {recursive:true})
const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage({viewport:{width:1670,height:941}})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  let fiber
  page.on('request', request => {
    if(request.url().includes('/deps/@react-three_fiber.js')) fiber = request.url()
  })
  await page.goto('http://localhost:5173',{waitUntil:'networkidle'})
  await page.evaluate(async url => {
    const { _roots } = await import(url)
    const { scene } = _roots.get(document.querySelector('canvas')).store.getState()
    const find = name => scene.getObjectByName(name)
    window.sampleRadio = () => ({
      needle: find('radio-frequency')?.position.x,
      flies: [1,2].map(id => find('fly-'+id).userData.waypointIndex),
      background: find('approved-bunker-artwork').material.map.uuid,
      idle: find('layer-10-rear-character-bodies').visible
    })
  },fiber)
  async function select(name) {
    await page.keyboard.press('F2')
    await page.getByRole('button',{name,exact:true}).click()
    await page.keyboard.press('F2')
  }
  const sample = () => page.evaluate(() => window.sampleRadio())
  await select('Normal idle sitting')
  const idle = await sample()
  assert.ok(idle.idle)
  await select('Radio Tuning')
  await page.waitForFunction(() => window.sampleRadio().needle > 5.8)
  await page.screenshot({path:out+'radio.png'})
  const points = []
  for (let i=0;i<42;i++) {
    const state = await sample()
    assert.equal(state.background,idle.background)
    assert.equal(state.idle,false)
    points.push(state)
    await page.waitForTimeout(100)
  }
  for (const id of [0,1]) assert.ok(new Set(points.map(s=>s.flies[id])).size >= 4)
  assert.ok(points.some(s=>s.needle < -5.8) && points.some(s=>s.needle > 5.8))
  await page.waitForFunction(() => window.sampleRadio().needle < -5.8)
  await page.screenshot({path:out+'return.png'})
  await page.setViewportSize({width:800,height:600})
  await page.waitForTimeout(200)
  await page.screenshot({path:out+'compact.png'})
  await select('Normal idle sitting')
  await page.waitForFunction(() => window.sampleRadio().idle)
  assert.equal((await sample()).needle,undefined)
  assert.deepEqual(errors,[])
  console.log('Radio sweep, fly motion, background identity and idle restoration passed.')
} finally { await browser.close() }
