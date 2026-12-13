import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const out='verification/phase-05/'
const browser=await chromium.launch({channel:'chrome'})
const context=await browser.newContext({viewport:{width:1670,height:941},deviceScaleFactor:1})
const page=await context.newPage();const errors=[];let fiber
page.on('request',r=>{if(r.url().includes('/deps/@react-three_fiber.js'))fiber=r.url()})
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
try{
 await page.goto('http://localhost:5173',{waitUntil:'networkidle'})
 await page.evaluate(async url=>{
  const {_roots}=await import(url);const state=()=>_roots.get(document.querySelector('canvas')).store.getState()
  window.read=()=>{
   const s=state(),o={};s.scene.traverse(x=>{if(x.name)o[x.name]={id:x.uuid,p:x.position.toArray(),r:x.rotation.toArray(),scale:x.scale.toArray(),visible:x.visible,point:x.userData.waypointIndex,
    plate:x.name==='map-examination-event'?x.children.map(c=>({texture:c.material.map.uuid,
      size:[c.geometry.parameters.width,c.geometry.parameters.height],uv:Array.from(c.geometry.attributes.uv.array)})):undefined}})
   return {o,camera:s.camera.projectionMatrix.toArray(),cameraId:s.camera.uuid,bg:s.scene.getObjectByName('approved-bunker-artwork').material.map.uuid}
  }
  window.hide=()=>{for(const n of ['map-examination-event','bug-spray-event','character-floor-contact-shadows','layer-10-rear-character-bodies','layer-30-rear-character-foreground-arms','layer-40-foreground-characters','fly-1','fly-2']){const x=state().scene.getObjectByName(n);if(x)x.visible=false}}
  window.flies=visible=>{for(const n of ['fly-1','fly-2'])state().scene.getObjectByName(n).visible=visible}
 },fiber)
 await page.keyboard.press('F2');await page.getByRole('button',{name:'Normal idle sitting',exact:true}).click()
 const initial=await page.evaluate(()=>window.read())
 const invariant=s=>{assert.deepEqual(s.camera,initial.camera);assert.equal(s.cameraId,initial.cameraId);assert.equal(s.bg,initial.bg);for(const n of ['fly-1','fly-2','layer-20-original-table-occlusion'])assert.equal(s.o[n].id,initial.o[n].id)}
 await page.keyboard.press('F2');await page.evaluate(()=>window.flies(false));await page.waitForTimeout(80);await page.screenshot({path:out+'idle-no-flies.png'});await page.evaluate(()=>window.flies(true))
 await page.keyboard.press('F2');await page.getByRole('button',{name:'Map Examination',exact:true}).click();await page.keyboard.press('F2');await page.waitForTimeout(150)
 const map=await page.evaluate(()=>window.read());invariant(map)
 const event=map.o['map-examination-event']
 assert.equal(event.plate.length,1)
 assert.deepEqual(event.plate[0].size,[1670,941])
 assert.deepEqual(event.plate[0].uv,[0,1,1,1,0,0,1,0])
 assert.deepEqual(event.scale,[1,1,1])
 assert.deepEqual(event.p,[0,0,3])
 assert.equal(map.o['bug-spray-event'],undefined)
 await page.screenshot({path:out+'map-examination.png'})
 const samples=[];for(let i=0;i<28;i++){samples.push(await page.evaluate(()=>window.read()));await page.waitForTimeout(120)}
 for(const s of samples){invariant(s);assert.deepEqual(s.o['map-examination-event'],event)}
 assert.ok(new Set(samples.map(s=>s.o['fly-1'].point)).size>1)
 await page.keyboard.press('F2');await page.getByRole('button',{name:'Return to previous scene',exact:true}).click();await page.waitForTimeout(80)
 assert.equal((await page.evaluate(()=>window.read())).o['map-examination-event'],undefined)
 await page.keyboard.press('F2');await page.evaluate(()=>window.flies(false));await page.waitForTimeout(80);await page.screenshot({path:out+'restored-idle-no-flies.png'});await page.evaluate(()=>window.flies(true))
 await page.keyboard.press('F2');await page.getByRole('button',{name:'Hunger, dehydration and exhaustion',exact:true}).click();await page.getByRole('button',{name:'Map Examination',exact:true}).click();await page.getByRole('button',{name:'Return to previous scene',exact:true}).click();await page.waitForTimeout(100)
 assert.ok((await page.evaluate(()=>window.read())).o['ahsan-exhaustion-15'])
 await page.getByRole('button',{name:'Cockroach infestation — Bug spray'}).click();await page.getByRole('button',{name:'Map Examination',exact:true}).click();await page.getByRole('button',{name:'Return to previous scene',exact:true}).click();await page.waitForTimeout(100)
 assert.ok((await page.evaluate(()=>window.read())).o['bug-spray-particles'])
 await page.getByRole('button',{name:'Map Examination',exact:true}).click();await page.keyboard.press('F2')
 for(const[width,height]of[[1280,720],[800,600],[390,844]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(150);const s=await page.evaluate(()=>window.read());assert.deepEqual(s.o['map-examination-event'].p,event.p)
  await page.screenshot({path:out+`${width}x${height}.png`})
 }
 await page.setViewportSize({width:1670,height:941});await page.evaluate(()=>window.hide());await page.waitForTimeout(100);await page.screenshot({path:out+'map-environment.png'})
 await page.keyboard.press('F2');await page.getByRole('button',{name:'Normal idle sitting',exact:true}).click();await page.keyboard.press('F2');await page.evaluate(()=>window.hide());await page.waitForTimeout(100);await page.screenshot({path:out+'idle-environment.png'})
 assert.deepEqual(errors,[])
 await writeFile(out+'browser-checks.json',JSON.stringify({staticFullFrameInteractionLayer:true,flyContinues:true,stableSceneIdentities:true,restorePreviousIdleExhaustionBugSpray:true,responsiveAlignment:true,browserErrors:errors},null,2)+'\n')
 console.log('Phase 05 browser checks passed: static map/characters, registered interaction layer, stable environment and flies, previous-state restoration, four viewports.')
}finally{await context.close();await browser.close()}
