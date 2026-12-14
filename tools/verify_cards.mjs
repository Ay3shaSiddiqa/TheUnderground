import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome'})
try {
 const page=await browser.newPage({viewport:{width:1670,height:941}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const out='verification/cards/'
 await mkdir(out,{recursive:true})
 await page.goto('http://localhost:5173',{waitUntil:'networkidle'})
 const click=name=>page.getByRole('button',{name,exact:true}).click({timeout:4000})
 await click('Scenes')
 await click('UNO card game')
 await page.keyboard.press('F2')
 await page.getByLabel('Loop pickups').uncheck()
 await click('Replay pickup')
 await page.keyboard.press('F2')
 const start=Date.now()
 const frames=[]
 for(const [name,time] of [['reach',370],['grip',920],['lift',1420],['rest',2740],['stopped',4950]]){
   await page.waitForTimeout(Math.max(0,start+time-Date.now()))
   frames.push(await page.screenshot({path:out+name+'.png',clip:{x:820,y:480,width:220,height:210}}))
 }
 assert.equal(new Set(frames.slice(0,4).map(f=>f.toString("base64"))).size,4)
 assert.ok(frames[3].equals(frames[4]))
 await page.screenshot({path:out+'scene.png'})
 await page.keyboard.press('F2')
 await page.getByLabel('Loop pickups').check()
 await click('Replay pickup')
 await page.keyboard.press('F2')
 const loopStart=Date.now()
 for(const [time,resting] of [[2850,true],[4100,true],[5390,false]]){
   await page.waitForTimeout(Math.max(0,loopStart+time-Date.now()))
   const frame=await page.screenshot({clip:{x:820,y:480,width:220,height:210}})
   assert.equal(frame.equals(frames[3]),resting,'loop at '+time)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
