import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
const out = new URL('../verification/phase-03/', import.meta.url)
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const context = await browser.newContext({ viewport: { width: 1670, height: 941 }, deviceScaleFactor: 1, recordVideo: { dir: out.pathname, size: { width: 1280, height: 722 } } })
const page = await context.newPage()
const errors = [], assetRequests = []
let fiberUrl, storeUrl
page.on('request', request => {
  if (request.url().includes('/deps/@react-three_fiber.js')) fiberUrl = request.url()
  if (request.url().includes('/src/state/characterStore.ts')) storeUrl = request.url()
  if (request.url().includes('/assets/characters/')) assetRequests.push(request.url())
})
page.on('pageerror', error => errors.push(error.message))
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`) })
try {
  await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' })
  await page.evaluate(async ({fiberUrl, storeUrl}) => {
    const { _roots } = await import(fiberUrl)
    const { characterStore, exhaustionPlayback } = await import(storeUrl)
    const { characters } = await import('/src/config/characterConfig.ts')
    const state = () => _roots.get(document.querySelector('canvas')).store.getState()
    window.preview = { characterStore, exhaustionPlayback }
    window.readScene = () => {
      const { scene, camera } = state()
      const objects = {}, rigs = {}
      scene.traverse(object => {
        if (object.name) objects[object.name] = { uuid: object.uuid, renderOrder: object.renderOrder, position: object.position.toArray(), state: object.userData.state, waypointIndex: object.userData.waypointIndex }
        if (object.name.includes('-exhaustion-')) {
          const p = object.geometry.attributes.position, uv = object.geometry.attributes.uv
          const name = object.name.split('-')[0]
          const mouth = characters.find(c => c.name === name).exhausted.mouth
          // Read the evaluated morph pose, not the immutable rest buffer.
          const vertex = object.position.clone()
          let lower = 0, upper = 0, nearest = Infinity, mouthIndex = 0
          for (let i = 0; i < p.count; i++) {
            const u = uv.getX(i), v = 1-uv.getY(i)
            object.getVertexPosition(i, vertex)
            const signature = vertex.x*.13 + vertex.y*.73
            if (v >= .60) lower += signature
            else upper += signature
            const d = (u-mouth.u)**2+(v-mouth.v-.01)**2
            if (d < nearest) { nearest = d; mouthIndex = i }
          }
          object.getVertexPosition(mouthIndex, vertex)
          rigs[object.name] = { lower, upper, mouth: [vertex.x,vertex.y] }
        }
      })
      const bg = scene.getObjectByName('approved-bunker-artwork')
      const table = scene.getObjectByName('layer-20-original-table-occlusion').children[0]
      return { objects, rigs, backgroundMap: bg.material.map.uuid, tableMap: table.material.map.uuid, cameraUuid: camera.uuid, cameraPosition: camera.position.toArray(), camera: camera.projectionMatrix.toArray(), seconds: exhaustionPlayback.seconds, statuses: characterStore.getSnapshot() }
    }
    window.fliesVisible = visible => { for (const id of ['fly-1','fly-2']) state().scene.getObjectByName(id).visible = visible }
    window.environmentOnly = hidden => {
      for (const name of ['character-floor-contact-shadows', 'layer-10-rear-character-bodies', 'layer-30-rear-character-foreground-arms', 'layer-40-foreground-characters', 'fly-1', 'fly-2']) state().scene.getObjectByName(name).visible = !hidden
    }
  }, {fiberUrl, storeUrl})
  await page.waitForFunction(() => window.readScene().objects['fly-2']?.waypointIndex !== undefined)
  assert.equal(await page.locator('aside').count(), 0)
  await page.keyboard.press('F2')
  await page.getByRole('button', {name:'Normal idle sitting',exact:true}).click()
  await page.keyboard.press('F2')
  const initial = await page.evaluate(() => window.readScene())
  const invariantNames = ['approved-bunker-artwork', 'layer-20-original-table-occlusion', 'fly-1', 'fly-2', ...[1,2,3,4].map(i => `character-${i}`)]
  function invariants(sample) {
    for (const key of ['backgroundMap', 'tableMap', 'cameraUuid', 'camera', 'cameraPosition']) assert.deepEqual(sample[key], initial[key], key)
    for (const name of invariantNames) assert.equal(sample.objects[name].uuid, initial.objects[name].uuid, `${name} must stay mounted`)
    for (const i of [1,2,3,4]) assert.deepEqual(sample.objects[`character-${i}`].position, initial.objects[`character-${i}`].position)
    assert.equal(Object.keys(sample.objects).filter(name => /^fly-\d$/.test(name)).length, 2)
  }
  await page.screenshot({ path: new URL('idle.png', out).pathname })
  await page.evaluate(() => window.fliesVisible(false)); await page.waitForTimeout(80)
  await page.screenshot({ path: new URL('idle-no-flies.png', out).pathname })
  await page.evaluate(() => window.fliesVisible(true))
  await page.evaluate(() => window.environmentOnly(true)); await page.waitForTimeout(100)
  await page.screenshot({ path: new URL('idle-environment.png', out).pathname })
  await page.evaluate(() => window.environmentOnly(false))
  await page.keyboard.press('F2')
  await page.getByRole('button', { name: 'Hunger, dehydration and exhaustion', exact: true }).click()
  await page.waitForTimeout(100)
  const exhausted = await page.evaluate(() => window.readScene()); invariants(exhausted)
  assert.equal(Object.keys(exhausted.rigs).length, 5)
  for (const name of ['ahsan', 'areeba']) {
    assert.equal(exhausted.objects[`${name}-exhaustion-15`].renderOrder, 15)
    assert.ok(exhausted.objects[`${name}-exhaustion-15`].renderOrder < 20, `${name} must render behind the original table mask`)
    assert.ok(exhausted.objects[`${name}-sweat`].renderOrder < 20)
  }
  assert.equal(exhausted.objects['riya-exhaustion-30'].renderOrder, 30, 'Riya must retain her head/arms above the tabletop')
  assert.ok(exhausted.statuses.characters.every(c => c.visualState === 'DEHYDRATED_EXHAUSTED'))
  assert.equal(exhausted.statuses.characters.find(c => c.id === 'hamza').thirst, 95)
  await page.keyboard.press('F2')
  await page.screenshot({ path: new URL('exhausted.png', out).pathname })
  await page.evaluate(() => window.environmentOnly(true)); await page.waitForTimeout(100)
  await page.screenshot({ path: new URL('exhausted-environment.png', out).pathname })
  await page.evaluate(() => window.environmentOnly(false))
  const samples = []
  for (let i = 0; i < 58; i++) {
    samples.push(await page.evaluate(() => window.readScene()))
    await page.waitForTimeout(120)
  }
  for (const id of ['fly-1','fly-2']) {
    assert.equal(new Set(samples.map(s => s.objects[id].waypointIndex)).size, 6)
    for (let i = 1; i < samples.length; i++) if (samples[i].objects[id].waypointIndex === samples[i-1].objects[id].waypointIndex) assert.deepEqual(samples[i].objects[id].position, samples[i-1].objects[id].position)
  }
  for (const name of Object.keys(exhausted.rigs)) {
    assert.equal(new Set(samples.map(s => s.rigs[name].lower)).size, 1, `${name}: hips/feet must remain fixed`)
    assert.ok(new Set(samples.map(s => s.rigs[name].upper)).size > 5, `${name}: upper body must animate`)
    assert.ok(new Set(samples.map(s => s.rigs[name].mouth[1])).size > 5, `${name}: mouth must move`)
  }
  await page.keyboard.press('F2')
  await page.getByRole('button', { name: 'Pause animation', exact: true }).click()
  await page.waitForTimeout(80)
  const paused = await page.evaluate(() => window.readScene())
  await page.waitForTimeout(1300)
  const held = await page.evaluate(() => window.readScene())
  assert.equal(held.seconds, paused.seconds)
  assert.deepEqual(held.rigs, paused.rigs)
  assert.notEqual(held.objects['fly-1'].waypointIndex, paused.objects['fly-1'].waypointIndex)
  await page.getByRole('button', { name: 'Replay exhaustion animation', exact: true }).click()
  await page.waitForTimeout(80)
  assert.equal((await page.evaluate(() => window.readScene())).seconds, 0)
  await page.getByRole('button', { name: 'Resume animation', exact: true }).click()
  await page.waitForTimeout(160)
  assert.ok((await page.evaluate(() => window.readScene())).seconds > 0)
  await page.getByRole('button', { name: 'Normal idle sitting', exact: true }).click()
  for (const name of ['Ahsan', 'Hamza', 'Riya', 'Areeba']) {
    await page.getByLabel(`${name} visual state`, { exact: true }).selectOption('DEHYDRATED_EXHAUSTED')
    await page.waitForTimeout(80)
    const sample = await page.evaluate(() => window.readScene()); invariants(sample)
    assert.equal(sample.statuses.characters.filter(c => c.visualState === 'DEHYDRATED_EXHAUSTED').length, 1)
    await page.getByLabel(`${name} visual state`, { exact: true }).selectOption('IDLE_SITTING')
  }
  // Repeated switches and an hour-long timeline must neither accumulate transforms nor reload maps.
  for (let i = 0; i < 5; i++) {
    await page.getByRole('button', { name: 'Hunger, dehydration and exhaustion', exact: true }).click()
    await page.waitForTimeout(40)
    await page.evaluate(() => { window.preview.exhaustionPlayback.seconds = 36000 })
    await page.waitForTimeout(40)
    invariants(await page.evaluate(() => window.readScene()))
    await page.getByRole('button', { name: 'Reset character states', exact: true }).click()
    await page.waitForTimeout(40)
  }
  const restored = await page.evaluate(() => window.readScene()); invariants(restored)
  assert.equal(Object.keys(restored.rigs).length, 0)
  assert.ok(!Object.keys(restored.objects).some(name => name.endsWith('-sweat')))
  assert.ok(restored.statuses.characters.every(c => c.visualState === 'IDLE_SITTING'))
  await page.screenshot({ path: new URL('developer-panel.png', out).pathname })
  await page.keyboard.press('F2')
  await page.evaluate(() => window.fliesVisible(false)); await page.waitForTimeout(80)
  await page.screenshot({ path: new URL('restored-no-flies.png', out).pathname })
  await page.evaluate(() => window.environmentOnly(true)); await page.waitForTimeout(80)
  await page.screenshot({ path: new URL('restored-environment.png', out).pathname })
  await page.evaluate(() => window.environmentOnly(false))
  await page.getByRole('button', {name:'Scenes',exact:true}).waitFor()
  await page.keyboard.press('F2'); await page.getByRole('button', { name: 'Hunger, dehydration and exhaustion', exact: true }).click(); await page.keyboard.press('F2')
  const viewportChecks = []
  for (const [width, height] of [[1920,1080],[1440,900],[1280,720],[800,600],[390,844]]) {
    await page.setViewportSize({width,height}); await page.waitForTimeout(180)
    assert.deepEqual(await page.evaluate(() => [document.documentElement.scrollWidth,document.documentElement.scrollHeight]), [width,height])
    const sample = await page.evaluate(() => window.readScene())
    assert.deepEqual(sample.cameraPosition, initial.cameraPosition)
    await page.screenshot({ path: new URL(`${width}x${height}.png`, out).pathname })
    viewportChecks.push({width,height,camera:sample.camera})
  }
  assert.deepEqual(errors, [])
  // Every asset was fetched before initial networkidle; changing states used cached textures.
  assert.equal(assetRequests.length, 12)
  await writeFile(new URL('browser-checks.json', out), JSON.stringify({ invariantNames, immutableSceneObjects: true, frontExhaustedOccludedByTable: true, fixedHipsAndFeet: true, independentMouthAndBodyMotion: true, pauseReplayResume: true, individualStates: true, idleRestoration: true, hourLongTimeline: true, flyContinuesWhilePaused: true, cachedCharacterRequests: assetRequests.length, viewportChecks, browserErrors: errors, samples }, null, 2)+'\n')
  console.log('Phase 03 browser checks passed: independent rigs, fixed feet, mouth motion, pause/replay/resume, individual states, exact idle restoration, stable scene/flies, cached assets and five additional viewports.')
} finally {
  const video = page.video()
  await context.close()
  if (video) await video.saveAs(new URL('exhaustion-cycle.webm', out).pathname)
  await browser.close()
}
