import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const out='/tmp/underground-motion/'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:1670,height:941},deviceScaleFactor:.5})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(m.type()==='error'||/PropertyBinding|THREE.*Animation/.test(m.text())) errors.push(m.text())
  })
  await page.goto('http://localhost:5173',{waitUntil:'networkidle'})
  const click=name=>page.getByRole('button',{name}).click({timeout:4000})
  const names=['Normal','Hunger','Cockroach','Ludo','UNO','Rat','Map','Radio','Treat Ahsan','Treat Hamza','Treat Riya','Treat Areeba']
  for(const name of names){
    await page.keyboard.press('F2')
    await click(new RegExp('^'+name))
    await page.keyboard.press('F2')
    const clip={x:160,y:401,width:1510,height:536}
    await page.waitForTimeout(180)
    const a=await page.screenshot({clip})
    await page.waitForTimeout(name==='Rat'?1450:800)
    const b=await page.screenshot({clip,path:out+name+'.png'})
    assert.deepEqual(errors,[])
    assert.equal(a.equals(b),name==='Map',name)
    console.log(name,'OK')
  }
  await page.keyboard.press('F2')
  await click('Pause animation')
  await page.keyboard.press('F2')
  const crop={clip:{x:1290,y:625,width:238,height:155}}
  await page.waitForTimeout(150)
  const paused=await page.screenshot(crop)
  await page.waitForTimeout(500)
  assert.ok(paused.equals(await page.screenshot(crop)))
  await page.keyboard.press('F2')
  await click('Resume animation')
  await page.keyboard.press('F2')
  await page.waitForTimeout(500)
  assert.ok(!paused.equals(await page.screenshot(crop)))
  assert.deepEqual(errors,[])
}finally {await browser.close()}
