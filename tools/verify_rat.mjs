import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome'})
try {
 const page=await browser.newPage({viewport:{width:1670,height:941}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const out='verification/rat-catcher/'
 await mkdir(out,{recursive:true})
 await page.goto('http://localhost:5173',{waitUntil:'networkidle'})
 const click=name=>page.getByRole('button',{name,exact:true}).click({timeout:4000})
 await click('Scenes')
 await click('Rat Catcher')
 await page.keyboard.press('F2')
 await page.getByLabel('Loop catch').uncheck()
 await click('Replay catch')
 await page.keyboard.press('F2')
 const start=Date.now()
 const frames=[]
 for(const [name,time] of [['open',300],['reaction',1830],['hold',2770],['reset',4950],['stopped',5500]]){
   await page.waitForTimeout(Math.max(0,start+time-Date.now()))
   frames.push(await page.screenshot({path:out+name+'.png',clip:{x:0,y:400,width:1670,height:541}}))
 }
 assert.notDeepEqual(frames[0],frames[1])
 assert.deepEqual(frames[3],frames[4])
 // Compare the static cast and furniture above and beside the action.
 const motion=await page.evaluate(async frames=>{
   const canvas=document.createElement('canvas')
   canvas.width=1670
   canvas.height=541
   const c=canvas.getContext('2d')
   const [a,b]=await Promise.all(frames.map(async frame=>{
     const img=new Image()
     img.src='data:image/png;base64,'+frame
     await img.decode()
     c.drawImage(img,0,0)
     return c.getImageData(0,0,1670,541).data
   }))
   const counts={hands:0,rat:0,outside:0}
   for(let i=0;i<a.length;i+=4){
     if(a[i]===b[i] && a[i+1]===b[i+1] && a[i+2]===b[i+2]) continue
     const x=i/4%1670,y=Math.floor(i/4/1670)+400
     if(x>730 && x<980 && y>790) counts.rat++
     else if(x>1080 && x<1310 && y>620 && y<780) counts.hands++
     else counts.outside++
   }
   return counts
 },frames.slice(0,2).map(f=>f.toString('base64')))
 console.log(motion)
 assert.ok(motion.rat>1000 && motion.hands>100 && motion.outside===0)
 await page.keyboard.press('F2')
 await page.getByLabel('Loop catch').check()
 await click('Replay catch')
 await page.keyboard.press('F2')
 await page.waitForTimeout(6450)
 const second=await page.screenshot({clip:{x:0,y:400,width:1670,height:541}})
 assert.ok(!frames[0].equals(second))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
