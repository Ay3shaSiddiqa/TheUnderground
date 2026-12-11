/** Requires npm install and the Vite server on localhost:5173. */
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const out = new URL('../verification/phase-01/', import.meta.url)
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []
const page = await browser.newPage({ viewport: { width: 1670, height: 941 }, deviceScaleFactor: 1 })
page.on('pageerror', e => errors.push(e.message))
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`) })
try {
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle' })
  await page.waitForFunction(() => {
    const gl = document.querySelector('canvas')?.getContext('webgl2')
    return gl && gl.getParameter(gl.CURRENT_PROGRAM) !== null
  })
  const checks = []
  for (const [width, height] of [[1670,941],[1920,1080],[1440,900],[1280,720],[800,600],[390,844]]) {
    await page.setViewportSize({ width, height })
    // Allow ResizeObserver and R3F's demand frame to settle.
    await page.waitForTimeout(400)
    const state = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      const gl = canvas.getContext('webgl2')
      return { canvas: [canvas.width, canvas.height], viewport: [innerWidth,innerHeight], scroll: [document.documentElement.scrollWidth,document.documentElement.scrollHeight], webgl2: gl instanceof WebGL2RenderingContext, visibleText: document.body.innerText.trim(), images: document.images.length }
    })
    assert.deepEqual(state.canvas, [width,height])
    assert.deepEqual(state.scroll, [width,height])
    assert.equal(state.visibleText, '')
    assert.equal(state.images, 0)
    assert.equal(state.webgl2, true)
    await page.screenshot({ path: new URL(`${width}x${height}.png`,out).pathname })
    checks.push(state)
  }
  await page.setViewportSize({ width: 1670, height: 941 })
  await page.waitForTimeout(400)
  const before = await page.screenshot()
  await page.mouse.move(600,400)
  await page.mouse.wheel(0,400)
  await page.mouse.down(); await page.mouse.move(850,500); await page.mouse.up()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('+')
  await page.waitForTimeout(300)
  const after = await page.screenshot()
  assert.ok(before.equals(after), 'Mouse/wheel/keyboard must not move camera')
  assert.deepEqual(errors, [], 'Browser must have no errors')
  await writeFile(new URL('browser-checks.json',out), JSON.stringify({ checks, cameraLocked: true, browserErrors: errors },null,2)+'\n')
  console.log('Browser checks passed at six viewport sizes; camera input invariance passed; no console/network/page errors.')
} finally { await browser.close() }
