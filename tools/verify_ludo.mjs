import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome'})
try {
 const page=await browser.newPage({viewport:{width:1670,height:941}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const out='verification/ludo/'
 await mkdir(out,{recursive:true})
 await page.goto('http://localhost:5173',{waitUntil:'networkidle'})
 const click=name=>page.getByRole('button',{name,exact:true}).click({timeout:4000})
 await click('Scenes')
 await click('Ludo board game')
 await page.keyboard.press('F2')
 await page.getByLabel('Loop throws').uncheck()
 await click('Replay throw')
 await page.keyboard.press('F2')
 const start=Date.now()
 const frames=[]
 for(const [name,time] of [['palm',170],['air',740],['bounce',1240],['rest',2060],['stopped',4100]]){
   await page.waitForTimeout(Math.max(0,start+time-Date.now()))
   frames.push(await page.screenshot({path:out+name+'.png',clip:{x:530,y:416,width:500,height:290}}))
 }
 assert.ok(!frames[0].equals(frames[1]))
 assert.ok(frames[3].equals(frames[4]))
 await page.screenshot({path:out+'scene.png'})
 await page.keyboard.press('F2')
 await page.getByLabel('Loop throws').check()
 await click('Replay throw')
 await page.keyboard.press('F2')
 const loopStart=Date.now()
 for(const [time,resting] of [[2180,true],[3470,true],[4530,false]]){
   await page.waitForTimeout(Math.max(0,loopStart+time-Date.now()))
   const frame=await page.screenshot({clip:{x:530,y:416,width:500,height:290}})
   assert.equal(frame.equals(frames[3]),resting,'loop at '+time)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
