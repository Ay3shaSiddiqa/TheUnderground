import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
const local = path => new URL(path,import.meta.url)
const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage()
  for (const [file,regions] of Object.entries({
    pairs: {ahsan:[0,0,656,592],riya:[656,0,656,592],hamza:[0,592,656,607],areeba:[656,592,656,607]},
    props: {kit:[65,40,505,520],roll:[705,140,452,375],gauze:[657,885,562,119],watcher:[80,637,420,615]}
  })) {
    const src = 'data:image/png;base64,' + await readFile(local(file+'.png'),'base64')
    const images = await page.evaluate(async ({src,regions}) => {
      const image = new Image()
      image.src = src
      await image.decode()
      return Object.entries(regions).map(([name,[x,y,width,height]])=>{
        const canvas = document.createElement('canvas')
        canvas.width=width
        canvas.height=height
        canvas.getContext('2d').drawImage(image,-x,-y)
        return [name,canvas.toDataURL().split(',')[1]]
      })
    },{src,regions})
    for(const [name,data] of images) await writeFile(local('../../frontend/public/assets/medkit/'+name+'.png'),Buffer.from(data,'base64'))
  }
} finally { await browser.close() }
