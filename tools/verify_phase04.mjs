import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const out='verification/phase-04/'
const browser=await chromium.launch({channel:'chrome'})
const context=await browser.newContext({viewport:{width:1670,height:941},deviceScaleFactor:1,recordVideo:{dir:out,size:{width:1280,height:722}}})
const page=await context.newPage();let fiberUrl;const errors=[]
page.on('request',r=>{if(r.url().includes('/deps/@react-three_fiber.js'))fiberUrl=r.url()})
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
try {
 await page.goto('http://127.0.0.1:5173',{waitUntil:'networkidle'})
 await page.evaluate(async url=>{
  const {_roots}=await import(url)
  const state=()=>_roots.get(document.querySelector('canvas')).store.getState()
  window.read=()=>{
   const s=state(),scene=s.scene,objects={}
   scene.traverse(o=>{if(o.name)objects[o.name]={uuid:o.uuid,position:o.position.toArray(),visible:o.visible,waypoint:o.userData.waypointIndex}})
   const pool=scene.getObjectByName('bug-spray-particles')?.userData.pool
   return {objects,camera:s.camera.projectionMatrix.toArray(),cameraId:s.camera.uuid,bg:scene.getObjectByName('approved-bunker-artwork').material.map.uuid,particles:pool?{time:pool.time,count:pool.liveCount,positions:Array.from(pool.positions),opacity:Array.from(pool.opacities)}:null}
  }
  window.environment=()=>{
   for(const n of ['character-floor-contact-shadows','layer-10-rear-character-bodies','layer-30-rear-character-foreground-arms','layer-40-foreground-characters','bug-spray-event','fly-1','fly-2']){const o=state().scene.getObjectByName(n);if(o)o.visible=false}
  }
 },fiberUrl)
 const initial=await page.evaluate(()=>window.read())
 const invariant=s=>{
  assert.deepEqual(s.camera,initial.camera);assert.equal(s.cameraId,initial.cameraId);assert.equal(s.bg,initial.bg)
  for(const n of ['fly-1','fly-2','layer-20-original-table-occlusion'])assert.equal(s.objects[n].uuid,initial.objects[n].uuid)
 }
 await page.keyboard.press('F2')
 await page.getByRole('button',{name:'Cockroach infestation — Bug spray'}).click();await page.keyboard.press('F2')
 await page.waitForTimeout(600);const first=await page.evaluate(()=>window.read());invariant(first)
 assert.ok(first.particles.count>20)
 assert.equal(first.objects['bug-spray-riya-hands'], undefined, 'Riya must have no foreground arm overlay')
 assert.ok(first.objects['bug-spray-riya'].position[2] < first.objects['bug-spray-ahsan'].position[2])
 for(const n of ['ahsan','riya','hamza','areeba','cockroach'])assert.ok(first.objects['bug-spray-'+n])
 await page.waitForTimeout(350);const moved=await page.evaluate(()=>window.read());invariant(moved)
 assert.notDeepEqual(moved.particles.positions,first.particles.positions)
 for(const n of ['ahsan','riya','hamza','areeba','cockroach'])assert.deepEqual(moved.objects['bug-spray-'+n].position,first.objects['bug-spray-'+n].position)
 await page.screenshot({path:out+'spraying.png'})
 // Observe an entire loop: quiet interval followed by fresh emission.
 const counts=[];for(let i=0;i<45;i++){counts.push((await page.evaluate(()=>window.read())).particles.count);await page.waitForTimeout(100)}
 assert.ok(counts.includes(0));assert.ok(counts.slice(counts.indexOf(0)+1).some(c=>c>0))
 await page.keyboard.press('F2');await page.getByRole('button',{name:'Start spraying',exact:true}).click();await page.waitForTimeout(600)
 await page.getByRole('button',{name:'Stop spraying',exact:true}).click()
 const stopped=await page.evaluate(()=>window.read());assert.ok(stopped.particles.count>0)
 await page.waitForTimeout(900);assert.equal((await page.evaluate(()=>window.read())).particles.count,0)
 await page.getByRole('button',{name:'Replay animation',exact:true}).click();await page.waitForTimeout(300);assert.ok((await page.evaluate(()=>window.read())).particles.count>0)
 await page.getByLabel('Loop spray').uncheck();await page.getByRole('button',{name:'Replay animation',exact:true}).click()
 await page.waitForTimeout(4100);const completed=await page.evaluate(()=>window.read());invariant(completed)
 assert.equal(completed.particles,null);assert.equal(completed.objects['bug-spray-cockroach'],undefined)
 assert.ok(completed.objects['layer-40-foreground-characters'].visible)
 await page.getByRole('button',{name:'Hunger, dehydration and exhaustion',exact:true}).click();await page.waitForTimeout(150)
 assert.ok((await page.evaluate(()=>window.read())).objects['ahsan-exhaustion-15'])
 await page.getByRole('button',{name:'Cockroach infestation — Bug spray'}).click();await page.waitForTimeout(150)
 await page.getByRole('button',{name:'Reset scene',exact:true}).click();await page.waitForTimeout(150)
 invariant(await page.evaluate(()=>window.read()))
 await page.keyboard.press('F2');await page.evaluate(()=>window.environment());await page.waitForTimeout(80);await page.screenshot({path:out+'idle-environment.png'})
 await page.keyboard.press('F2');await page.getByRole('button',{name:'Cockroach infestation — Bug spray'}).click();await page.keyboard.press('F2');await page.evaluate(()=>window.environment());await page.waitForTimeout(80);await page.screenshot({path:out+'event-environment.png'})
 // Fresh mount for small-screen layout verification.
 await page.reload({waitUntil:'networkidle'});await page.setViewportSize({width:390,height:844});await page.keyboard.press('F2');await page.getByRole('button',{name:'Cockroach infestation — Bug spray'}).click();await page.keyboard.press('F2');await page.waitForTimeout(700);await page.screenshot({path:out+'mobile.png'})
 assert.deepEqual(errors,[])
 await writeFile(out+'browser-checks.json',JSON.stringify({movingParticles:true,stationaryEventSprites:true,loopCounts:counts,stopDrains:true,replay:true,oneShotRestoresIdle:true,exhaustionTransition:true,stableCameraBackgroundAndFlies:true,browserErrors:errors},null,2)+'\n')
 console.log('Phase 04 browser checks passed.')
}finally{const video=page.video();await context.close();await video.saveAs(out+'bug-spray.webm');await browser.close()}
