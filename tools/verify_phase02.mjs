import { FLY_SEQUENCES } from '../frontend/src/animations/flyMovement.ts'
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
const out=new URL('../verification/phase-02/',import.meta.url)
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const context=await browser.newContext({viewport:{width:1670,height:941},deviceScaleFactor:1,recordVideo:{dir:out.pathname,size:{width:1280,height:722}}})
const page=await context.newPage()
const errors=[]
let fiberUrl
page.on('request',r=>{if (r.url().includes('/deps/@react-three_fiber.js')) fiberUrl=r.url()})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
page.on('response',r=>{if(r.status()>=400) errors.push(`${r.status()} ${r.url()}`)})
try {
  await page.goto('http://localhost:5173',{waitUntil:'networkidle'})
  assert.ok(fiberUrl)
  // Test-only access to R3F's existing scene store; no application debug API added.
  await page.evaluate(async url=>{
    const {_roots}=await import(url)
    window.readScene=()=>{
      const state=_roots.get(document.querySelector('canvas')).store.getState()
      const objects={}
      state.scene.traverse(o=>{if(o.name) objects[o.name]={position:o.position.toArray(),waypointIndex:o.userData.waypointIndex,characterId:o.userData.characterId}})
      const background=state.scene.getObjectByName('approved-bunker-artwork')
      return {objects,camera:state.camera.projectionMatrix.toArray(),cameraPosition:state.camera.position.toArray(),background:background.geometry.parameters,frameLoop:state.frameloop,now:performance.now()}
    }
  },fiberUrl)
  await page.waitForFunction(()=>window.readScene().objects['fly-2']?.waypointIndex!==undefined)
  const initial=await page.evaluate(()=>window.readScene())
  assert.equal(initial.frameLoop,'always')
  assert.deepEqual(initial.cameraPosition,[0,0,100])
  assert.deepEqual([initial.background.width,initial.background.height],[1670,941])
  for(const id of ['character-1','character-2','character-3','character-4']) assert.equal(initial.objects[id].characterId,id)
  assert.equal(Object.keys(initial.objects).filter(n=>/^fly-\d$/.test(n)).length,2)
  const samples=[]
  for(let i=0;i<76;i++) {
    samples.push(await page.evaluate(()=>window.readScene()))
    await page.waitForTimeout(100)
  }
  const timing={}
  for(const id of ['fly-1','fly-2']) {
    const transitions=[]; const visited=new Set()
    let prev=samples[0].objects[id]
    visited.add(prev.waypointIndex)
    for(const sample of samples.slice(1)) {
      const current=sample.objects[id]; visited.add(current.waypointIndex)
      if(current.waypointIndex===prev.waypointIndex) assert.deepEqual(current.position,prev.position,'Position must be stationary within a hold')
      else {
        const order=FLY_SEQUENCES[id]
        assert.equal(current.waypointIndex,order[(order.indexOf(prev.waypointIndex)+1)%6])
        transitions.push({index:current.waypointIndex,time:sample.now,position:current.position})
      }
      prev=current
    }
    assert.equal(visited.size,6)
    assert.ok(transitions.length>=6)
    for(let i=1;i<transitions.length;i++) assert.ok(Math.abs(transitions[i].time-transitions[i-1].time-1000)<200)
    timing[id]=transitions
  }
  assert.ok(Math.abs(Math.abs(timing['fly-1'][0].time-timing['fly-2'][0].time)-500)<200)
  const viewportChecks=[]
  for (const [width,height] of [[1670,941],[1920,1080],[1440,900],[1280,720],[800,600],[390,844]]) {
    await page.setViewportSize({width,height});await page.waitForTimeout(350)
    const state=await page.evaluate(()=>({scene:window.readScene(),text:document.body.innerText.trim(),scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight]}))
    assert.equal(state.text,''); assert.deepEqual(state.scroll,[width,height])
    for(const id of ['character-1','character-2','character-3','character-4']) assert.deepEqual(state.scene.objects[id].position,initial.objects[id].position)
    await page.screenshot({path:new URL(`${width}x${height}.png`,out).pathname})
    viewportChecks.push({width,height,camera:state.scene.camera})
  }
  await page.setViewportSize({width:1670,height:941});await page.waitForTimeout(350)
  const before=await page.evaluate(()=>window.readScene())
  await page.mouse.move(600,400);await page.mouse.wheel(0,400)
  await page.mouse.down();await page.mouse.move(850,500);await page.mouse.up()
  await page.keyboard.press('ArrowUp');await page.keyboard.press('+')
  const after=await page.evaluate(()=>window.readScene())
  assert.deepEqual(after.camera,before.camera);assert.deepEqual(after.cameraPosition,before.cameraPosition)
  assert.deepEqual(errors,[])
  await writeFile(new URL('browser-checks.json',out),JSON.stringify({timing,viewportChecks,cameraLocked:true,browserErrors:errors,samples},null,2)+'\n')
  console.log('Phase 02 verified: four independent numbered characters; two six-point stepped flies; one-second holds; half-second offset; six viewports; locked camera; no browser errors.')
} finally {
  const video=page.video()
  await context.close()
  if(video) await video.saveAs(new URL('fly-cycle.webm',out).pathname)
  await browser.close()
}
