import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const out='verification/medkit/'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try {
 const page=await browser.newPage({viewport:{width:1670,height:941}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://localhost:5173',{waitUntil:'networkidle'})
 for(const name of ['Ahsan','Riya','Hamza','Areeba']){
   await page.keyboard.press('F2')
   await page.getByRole('button',{name:'Treat '+name,exact:true}).click({timeout:5000})
   await page.getByRole('button',{name:'Replay treatment'}).click()
   await page.keyboard.press('F2')
   await page.waitForTimeout(450)
   const initial=await page.screenshot({path:out+name+'.png'})
   await page.waitForTimeout(1070)
   const next=await page.screenshot()
   const changed=await page.evaluate(async ({frames})=>{
     const canvas=document.createElement('canvas')
     canvas.width=1670
     canvas.height=941
     const ctx=canvas.getContext('2d')
     const pixels=[]
     for(const frame of frames){
       const img=new Image()
       img.src='data:image/png;base64,'+frame
       await img.decode()
       ctx.drawImage(img,0,0)
       pixels.push(ctx.getImageData(0,0,1670,941).data)
     }
     let motion=0, outside=0
     for(let i=0;i<pixels[0].length;i+=4){
       if(pixels[0][i]===pixels[1][i] && pixels[0][i+1]===pixels[1][i+1] && pixels[0][i+2]===pixels[1][i+2]) continue
       const x=i/4%1670, y=Math.floor(i/4/1670)
       if(y<400 && x>450 && x<1150) continue // fly paths
       if(y>600 && y<805 && x>1300 && x<1490) motion++
       else outside++
     }
     return {motion,outside}
   },{frames:[initial.toString('base64'),next.toString('base64')]})
   assert.ok(changed.motion>100,name)
   assert.equal(changed.outside,0,name)
   console.log(name,changed)
 }
 assert.deepEqual(errors,[])
} finally {await browser.close()}
