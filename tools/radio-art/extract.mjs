// Extract independent textures from the illustrated sheets. Coordinates are source pixels.
import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'

const local = path => new URL(path, import.meta.url)
const sources = await Promise.all(['source.png', '../map-art/seated.png'].map(async file =>
  'data:image/png;base64,' + await readFile(local(file), 'base64')))
const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage()
  const assets = await page.evaluate(async sources => {
    const [sheet, seated] = await Promise.all(sources.map(async src => {
      const image = new Image()
      image.src = src
      await image.decode()
      return image
    }))
    const output = {}
    function extract(name, image, x, y, w, h, mask, finish) {
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      ctx.translate(-x,-y)
      if (mask) ctx.clip(new Path2D(mask))
      ctx.drawImage(image,0,0)
      finish?.(ctx)
      output[name] = canvas.toDataURL().split(',')[1]
    }
    extract('areeba', sheet, 80,0,400,610,'M80 0 H500 V240 L378 270 V343 L440 362 V610 H80 Z')
    extract('grip', sheet, 300,240,280,110,'M300 240 H580 V350 H390 L317 344 Z')
    extract('riya', sheet, 710,0,450,610)
    extract('riya-hands', sheet, 710,0,450,610,
      'M780 300 H1050 L1040 346 L1000 347 L956 344 L903 347 L866 362 L834 359 L838 345 L795 361 L780 360 Z')
    extract('ahsan',sheet,110,620,380,655)
    extract('ahsan-arms',sheet,110,620,380,655,
      'M130 905 H465 L439 982 L405 979 L310 987 L245 986 L206 980 L160 983 Z')
    extract('hamza',seated,750,630,340,633)
    extract('hamza-arms',seated,750,630,340,633,
      'M779 903 H1070 L1076 940 L1057 950 L1051 960 L1023 964 Q995 950 974 966 L932 968 Q914 980 886 973 L851 979 L827 972 L825 965 L808 962 L789 948 Z')
    extract('case',sheet,660,670,540,500,null,ctx=>{
      // Continue the glass scale behind the moving needle and clear the fixed dial face.
      ctx.drawImage(sheet,969,914,11,72,982,914,11,72)
      ctx.beginPath()
      ctx.arc(891,1064,45,0,Math.PI*2)
      ctx.fillStyle='#29160e'
      ctx.fill()
    })
    extract('needle',sheet,981,917,12,69,'M985 917 H989 V977 H991 V985 H983 V977 H985 Z')
    return output
  },sources)
  for(const [name, data] of Object.entries(assets)) {
    await writeFile(local('../../frontend/public/assets/radio/'+name+'.png'),Buffer.from(data,'base64'))
  }
} finally { await browser.close() }
