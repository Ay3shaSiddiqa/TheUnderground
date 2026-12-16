// Run with node tools/map-art/compose.mjs. The game loads only the baked alpha layer.
// Pass --layers to bake individual survivors and the shared route for partial groups.
import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'

const local = (path) => new URL(path, import.meta.url)
const sources = await Promise.all(
  ['seated', 'sides', 'route'].map(
    async (name) => 'data:image/png;base64,' + (await readFile(local(name + '.png'), 'base64')),
  ),
)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const layers = process.argv[2] === '--layers'
  for (const layer of layers ? ['ahsan', 'hamza', 'riya', 'areeba', 'route'] : ['all']) {
    const result = await page.evaluate(
      async ({ sources, solo, layer }) => {
        const [seated, sides, route] = await Promise.all(
          sources.map(async (src) => {
            const image = new Image()
            image.src = src
            await image.decode()
            return image
          }),
        )
        const canvas = document.createElement('canvas')
        canvas.width = 1670
        canvas.height = 941
        const ctx = canvas.getContext('2d')
        ctx.imageSmoothingQuality = 'high'

        // Native bunker coordinates. Cut out the slab and apron to expose the live artwork.
        const slab = new Path2D(
          'M376 679 L447 622 L1099 625 L1185 679 V710 L1137 713 V725 H425 V713 L376 710 Z',
        )
        // Whole poses. Each has a single uniform scale and rigid transform for every pass.
        const poses = {
          areeba: [seated, 0, 630, 623, 633, 316, 1008, 655, 640, 0.595, 0],
          hamza: [seated, 623, 630, 623, 633, 917, 975, 911, 638, 0.665, 0],
          riya: [sides, 0, 0, 887, 887, 250, 600, 327, 705, 0.51, 0.105],
          ahsan: [sides, 887, 0, 887, 887, 1540, 600, 1236, 706, 0.51, -0.08],
        }
        // Trace the ink contours where the wrists and fingers cross the table or paper.
        const hands = {
          areeba: `M210 925 H260 L260 954 Q273 957 288 976 L301 986 Q306 999 291 995
        L277 983 L280 1002 Q280 1013 268 1009 L261 983 L256 1007 Q251 1016 241 1011
        L243 983 L235 1007 Q230 1016 221 1010 L226 986 L216 1005 Q211 1012 204 1005
        Q217 972 230 960 Z M370 925 H416 L400 959 Q414 973 427 1002 Q424 1011 416 1006
        L405 986 L412 1008 Q406 1016 399 1009 L389 984 L394 1009 Q386 1017 379 1008
        L372 982 L369 1006 Q364 1014 355 1006 L355 983 L341 995 Q326 1000 327 988
        L345 972 Q356 958 368 954 Z`,
          hamza:
            'M779 903 H1070 L1076 940 L1057 950 L1051 960 L1023 964 Q995 950 974 966 L932 968 Q914 980 886 973 L851 979 L827 972 L825 965 L808 962 L789 948 Z',
          riya: 'M192 395 L480 399 L497 466 L367 469 L224 471 Z M500 286 L776 286 V479 H500 Z',
          ahsan:
            'M978 340 H1260 L1300 409 L1253 440 L1219 438 L1208 430 L1102 435 L1089 443 L1057 443 Q1015 465 1014 445 L1006 457 L981 452 Z M1279 380 H1570 V469 L1433 464 L1415 458 L1394 462 L1352 456 L1312 462 L1288 459 L1279 451 Z',
        }
        function draw(name, foreground = false) {
          if (layer !== 'all' && layer !== name) return
          const [image, sx, sy, w, h, ax, ay, x, y, scale, angle] = poses[name]
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(angle)
          ctx.scale(scale, scale)
          ctx.translate(-ax, -ay)
          // Discard the short paper guide from the side sheet. The grip overlaps the route.
          if (name === 'ahsan' && !solo && !foreground) {
            const body = new Path2D(
              'M887 0 H1774 V887 H887 V470 L1330 470 L1510 467 L1430 461 L1400 460 L1350 452 L1310 457 L1287 453 L1283 434 L887 433 Z',
            )
            ctx.clip(body)
          }
          if (foreground) ctx.clip(new Path2D(hands[name]))
          ctx.drawImage(image, sx, sy, w, h, sx, sy, w, h)
          ctx.restore()
        }
        function shadow(x, y, radius, depth) {
          ctx.save()
          ctx.translate(x, y)
          ctx.scale(radius, depth)
          const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
          shade.addColorStop(0, 'rgba(30,13,6,.78)')
          shade.addColorStop(1, 'rgba(30,13,6,0)')
          ctx.fillStyle = shade
          ctx.fillRect(-1, -1, 2, 2)
          ctx.restore()
        }
        // Optional isolated, unmasked registration proof: compose.mjs riya /tmp/riya.png
        if (solo) {
          draw(solo)
          return canvas.toDataURL()
        }
        if (layer === 'all' || layer === 'areeba') shadow(622, 784, 43, 10)
        if (layer === 'all' || layer === 'areeba') shadow(689, 784, 44, 10)
        if (layer === 'all' || layer === 'hamza') shadow(861, 819, 51, 11)
        if (layer === 'all' || layer === 'hamza') shadow(961, 819, 51, 11)
        if (layer === 'all' || layer === 'riya') shadow(397, 851, 85, 13)
        if (layer === 'all' || layer === 'ahsan') shadow(1163, 852, 82, 13)
        if (layer === 'all' || layer === 'riya') shadow(326, 702, 77, 10)
        if (layer === 'all' || layer === 'ahsan') shadow(1248, 704, 74, 10)
        Object.keys(poses).forEach((name) => draw(name))
        // Table shade falls on the seated figures only.
        ctx.globalCompositeOperation = 'source-atop'
        const shade = ctx.createLinearGradient(0, 710, 0, 847)
        shade.addColorStop(0, 'rgba(37,16,10,.46)')
        shade.addColorStop(1, 'rgba(37,16,10,.08)')
        ctx.fillStyle = shade
        ctx.fillRect(440, 710, 675, 140)
        ctx.fillStyle = '#000'
        ctx.globalCompositeOperation = 'destination-out'
        ctx.fill(slab)
        ctx.fill(
          new Path2D(
            'M425 710 H476 V851 L482 848 V871 L472 885 H421 V861 L428 855 L435 735 L425 731 Z M1092 709 H1140 V731 L1134 736 L1139 855 L1148 862 L1150 885 H1099 L1087 871 V851 L1096 855 L1091 736 Z',
          ),
        )
        ctx.globalCompositeOperation = 'source-over'
        ctx.shadowColor = 'rgba(38,15,3,.65)'
        ctx.shadowOffsetY = 3
        ctx.shadowBlur = 2
        if (layer === 'route' || layer === 'all') ctx.drawImage(route, 505, 569, 491, 491 / 3)
        Object.keys(poses).forEach((name) => draw(name, true))
        return canvas.toDataURL()
      },
      { sources, layer, solo: layers ? undefined : process.argv[2] },
    )
    const output = layers
      ? local('../../frontend/public/assets/items/map-' + layer + '.png')
      : process.argv[2]
        ? process.argv[3]
        : local('../../frontend/public/assets/items/map-examination.png')
    await writeFile(output, Buffer.from(result.split(',')[1], 'base64'))
  }
} finally {
  await browser.close()
}
