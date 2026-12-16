import { useNotebook } from '../../notebook/runtime'
import { useBunkerCast } from './useBunkerCast'
import { shelfSpots, storedProps } from './storage'
import { useEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { CanvasTexture, SRGBColorSpace, TextureLoader } from 'three'

const items = [
  'soup',
  'water',
  'medkit',
  'mask',
  'radio',
  'spray',
  'rifle',
  'board',
  'catcher',
  'suitcase',
  'cards',
] as const
type Item = (typeof items)[number]
const urls = items.map((name, i) =>
  i < 6 ? `/assets/bunker-items/${name}.webp` : `/assets/ui/journal/${[5, 9, 10, 13, 15][i - 6]}.webp`,
)

// Recompose the transparent layer when storage or the active scene changes.
function furnish(
  images: Record<Item, HTMLImageElement>,
  stock: ReturnType<typeof storedProps>,
  damaged: readonly number[],
) {
  const canvas = document.createElement('canvas')
  canvas.width = 3340
  canvas.height = 1882
  const c = canvas.getContext('2d')!
  c.scale(2, 2)
  c.lineJoin = 'round'
  c.imageSmoothingQuality = 'high'

  function ink(path: string, fill: string, stroke = '#201007', width = 2) {
    const shape = new Path2D(path)
    c.fillStyle = fill
    c.fill(shape)
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke(shape)
  }
  function contact(x: number, y: number, r: number, h: number) {
    c.save()
    c.translate(x, y)
    c.scale(r, h)
    const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    shadow.addColorStop(0, '#130600ed')
    shadow.addColorStop(0.58, '#180900a8')
    shadow.addColorStop(1, '#1d080000')
    c.fillStyle = shadow
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  function place(name: Item, x: number, y: number, w: number, h: number, angle = 0) {
    c.save()
    c.translate(x, y)
    c.rotate((angle * Math.PI) / 180)
    c.shadowOffsetX = x < 800 ? -7 : 7
    c.shadowOffsetY = 9
    c.shadowBlur = 8
    c.shadowColor = '#130600ba'
    c.drawImage(images[name], -w / 2, -h / 2, w, h)
    c.restore()
  }

  if (stock.map) {
    // The paper sits between the upper pipe and the hazard stripe.
    c.save()
    c.translate(392, 220)
    c.shadowColor = '#1c0805aa'
    c.shadowBlur = 12
    c.shadowOffsetY = 9
    ink('M1 0 L244 1 L243 177 L0 176Z', '#c99151', '#1e0c05', 4)
    c.shadowColor = 'transparent'
    c.save()
    c.beginPath()
    c.rect(3, 3, 237, 170)
    c.clip()
    c.translate(123, 88)
    c.rotate(0.51)
    const blocks = ['#d2924e', '#deb072', '#be8142', '#df9d52', '#aa9144', '#d68e46']
    for (let row = -5; row < 5; row++) {
      for (let col = -5; col < 5; col++) {
        const x = col * 37,
          y = row * 29
        c.fillStyle = blocks[(col * col + row * row + col * row + row + 16) % 6]
        c.fillRect(x, y, 34, 26)
        c.strokeStyle = '#6f3c19'
        c.lineWidth = 1
        c.strokeRect(x, y, 34, 26)
        c.fillStyle = '#6e3b1980'
        c.fillRect(x + 4, y + 4, 8, 2)
        c.fillRect(x + 22, y + 16, 6, 5)
        if ((row + col) % 2 === 0) c.fillRect(x + 15, y, 1, 26)
      }
    }
    function road(path: string, width: number) {
      for (const [i, color] of ['#693618', '#ffda8c'].entries()) {
        c.strokeStyle = color
        c.lineWidth = width - 2 * i
        c.stroke(new Path2D(path))
      }
    }
    for (let i = -5; i <= 5; i++) {
      road(`M${i * 37 - 1.5} -170 v340`, i % 3 ? 4 : 7)
      road(`M-170 ${i * 29 - 1.5} h340`, i % 2 ? 4 : 7)
    }
    road('M-174 12 L-64 14 -28 -17 6 -17 54 -73 171 -132', 9)
    road('M-139 107 L-30 43 68 36 162 52', 7)
    c.restore()
    c.strokeStyle = '#a1200d'
    c.lineWidth = 3.2
    c.beginPath()
    c.ellipse(162, 96, 18, 15, 0.36, 0, 2 * Math.PI)
    c.stroke()
    c.stroke(new Path2D('M152 85 L172 106 M171 83 L154 108'))
    c.restore()
    for (const [x, y, a] of [
      [403, 227, -36],
      [628, 225, 42],
      [398, 391, 36],
      [628, 389, -47],
    ]) {
      c.save()
      c.translate(x, y)
      c.rotate((a * Math.PI) / 180)
      ink('M-21 -6 L20 -7 18 -4 21 -2 18 2 20 7 -21 7 -18 4 -21 1 -18 -3Z', '#ebb363', '#41200d', 1.6)
      ink('M-16 -5 L15 -6 16 -5 -14 -4Z', '#ffde96', '#ffce84', 0.5)
      c.restore()
    }
  }
  // Left wall. Keep the shelf clear of the docked notebook tabs.
  c.save()
  c.translate(0, -77)
  c.save()
  c.shadowColor = '#1e0904b0'
  c.shadowBlur = 13
  c.shadowOffsetY = 16
  c.shadowOffsetX = -10
  for (const [x, y] of [
    [144, 452],
    [287, 439],
  ]) {
    c.save()
    c.translate(x, y)
    ink('M0 0 H12 V48 L3 50Z', '#573623')
    ink('M-19 4 L-10 2 9 35 4 39Z', '#8e5c34')
    ink('M5 42 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0', '#f6b85f', '#1c1006', 1)
    c.restore()
  }
  ink('M96 450 L284 430 344 437 342 452 157 477 96 466Z', '#633418')
  c.restore()
  ink('M96 450 L283 429 344 437 157 462Z', '#bf7841')
  ink('M96 450 L157 462 157 477 96 466Z', '#874925')
  ink('M99 451 L157 461 339 438 329 441 157 464Z', '#f6b766', '#51260f', 0.7)
  for (let i = 0; i < 13; i++) {
    const x = 166 + ((i * 47) % 148),
      y = 462 - (x - 157) * 0.134 + ((i * 5) % 12)
    ink(`M${x} ${y} l${9 + (i % 6)} -2 -6 1.7Z`, '#381b0b', '#361609', 0.55)
  }
  if (stock.radio) {
    contact(168, 450, 66, 9)
    place('radio', 169, 399, 113, 111, 5)
  }
  if (stock.flashlight) {
    contact(262, 443, 35, 6)
    c.save()
    c.translate(265, 441)
    c.shadowOffsetX = -8
    c.shadowOffsetY = 5
    c.shadowColor = '#1107039c'
    c.shadowBlur = 8
    ink(
      'M-18 0 L-18 -20 -14 -30 -14 -95 -17 -103 -17 -116 Q0 -120 17 -116 L17 -104 14 -95 14 -30 19 -19 19 0 Q0 4 -18 0Z',
      '#90190d',
    )
    c.shadowColor = 'transparent'
    ink('M-6 -113 L8 -113 9 -28 14 -19 13 -2 -6 -1Z', '#cc3011', '#8b1409', 1)
    ink('M-17 -116 Q-1 -121 17 -116 V-106 H-17Z', '#912209')
    for (let i = -14; i <= 14; i += 3) ink(`M${i} -115 v8Z`, '#000', '#390e06', 1)
    ink('M-15 -95 H14 V-91 H-15Z M-17 -23 H17 V-20 H-17Z', '#ec6620', '#381307', 1.5)
    ink('M6 -88 L9 -88 10 -34 7 -34Z', '#ff933d', '#fd742e', 0.5)
    ink('M-2 -58 Q3 -63 7 -58 V-42 Q2 -38 -2 -42Z', '#3a1407')
    ink('M0 -55 H5 V-47 H0Z', '#f49932', '#631901', 1)
    c.restore()
  }
  c.restore()

  function nail(x: number, y: number) {
    c.save()
    c.translate(x, y)
    contact(2, 5, 10, 7)
    ink('M-3 0 L-2 6 Q2 9 4 5 L4 0Z', '#442717')
    ink('M-5 0 A5 5 0 1 0 5 0 A5 5 0 1 0 -5 0', '#946849')
    ink('M-3 -1 Q-2 -4 2 -3', 'transparent', '#ffda98', 1.6)
    c.restore()
  }

  if (stock.rifle) {
    c.save()
    c.translate(1027, 334)
    c.shadowColor = '#170500b0'
    c.shadowOffsetY = 9
    c.shadowBlur = 9
    ink('M-69 -54 L68 -56 70 -18 65 -16 70 -14 69 54 -68 55 -70 18 -67 15 -70 14Z', '#733c21', '#240e04', 3)
    c.shadowColor = 'transparent'
    ink('M-67 -52 L67 -54 M-67 0 L68 -2 M-66 3 L67 1', 'transparent', '#c88243', 1.6)
    ink('M-68 1 L68 -1 M-55 -43 l42 -2 M41 -48 l20 -1 M4 38 l43 -2 M24 41 l28 -2', 'transparent', '#3b190b', 1.6)
    for (const x of [-59, 59]) for (const y of [-45, 45]) nail(x, y)
    place('rifle', 0, 0, 103, 99, 7)
    nail(-48, -6)
    nail(36, -13)
    c.restore()
  }
  if (stock.axe) {
    c.save()
    c.translate(96, 456)
    c.rotate(0.035)
    c.scale(0.73, 0.62)
    c.shadowColor = '#170500bf'
    c.shadowOffsetX = -14
    c.shadowOffsetY = 7
    c.shadowBlur = 10
    ink('M-10 -14 L12 -14 10 285 Q12 302 6 304 L-10 303 Q-15 302 -13 287Z', '#965125', '#1b0b04', 3)
    c.shadowColor = 'transparent'
    ink('M-1 20 L10 19 8 285 3 296Z', '#c47736', '#844220', 1)
    ink('M5 28 L8 33 6 172Z', '#ed9e46', '#ce803b', 0.8)
    ink('M-8 152 L-6 295 -10 299Z', '#643218', '#592908', 0.8)
    ink('M-16 -41 Q-14 -52 -5 -49 Q31 -39 60 -45 Q72 -14 57 14 Q30 -6 -17 2Z', '#aa2410', '#210b03', 3)
    ink('M43 -42 L60 -45 Q71 -13 57 14 L39 3 43 -7 41 -11 46 -22Z', '#d8b99b', '#441c0d', 1.5)
    ink('M-14 -41 Q-11 -50 2 -46 L-1 -3 -15 0Z', '#851607', '#3f1006', 1.5)
    ink('M0 -46 Q22 -39 44 -41 L42 -38 1 -42Z', '#ff8943', '#ea5f24', 0.8)
    ink('M-8 75 L-6 99 M6 163 l-2 14 M-8 263 l1 -13 M14 -34 l9 3 M50 -25 l-7 8', 'transparent', '#331606c0', 1.4)
    c.restore()
    nail(84, 458)
    nail(109, 458)
  }
  for (const x of [1230, 1266].slice(0, stock.cans)) {
    contact(x, 429, 22, 4)
    place('soup', x, 407, 36, 48)
  }
  for (const x of [1301, 1331].slice(0, stock.bottles)) {
    contact(x, 429, 17, 4)
    place('water', x, 399, 27, 64)
  }
  if (stock.medkit) {
    contact(1254, 540, 52, 7)
    place('medkit', 1259, 506, 88, 77, 1)
  }
  if (stock.mask) {
    contact(1344, 539, 48, 8)
    place('mask', 1349, 501, 79, 83, 4)
  }
  if (stock.spray) {
    contact(1412, 540, 22, 5)
    place('spray', 1412, 500, 38, 85)
  }

  // A low wooden riser with the books and two rolled charts.
  ink('M1209 630 L1435 630 V686 H1209Z', '#673019')
  ink('M1209 630 H1435 V639 H1209Z', '#b77237')
  ink('M1211 632 H1432Z', '#ffd882', '#efaa51', 1.5)
  ink('M1322 640 V685Z', '#321809', '#331206', 2)
  for (const x of [1306, 1337]) {
    ink(`M${x} 658 a5 5 0 1 1 -1 0Z`, '#cc8636')
  }
  if (stock.handbook) {
    contact(1320, 626, 43, 6)
    for (const [i, color] of ['#724024', '#b16b32', '#564c36', '#c17d42', '#9b3916', '#604128'].entries()) {
      c.save()
      c.translate(1291 + i * 12, 628)
      c.scale(0.8, 1)
      c.rotate(i > 3 ? -0.15 : 0)
      const h = [64, 70, 62, 66, 55, 54][i]
      ink(`M-7 0 V-${h} l7 -3 13 4 v${h - 5} L7 0Z`, color)
      ink(`M6 0 V-${h} l7 -2 v${h - 4}Z`, '#391908', '#261005', 1)
      ink(`M-4 -${h - 8} h7 v17 h-7Z`, '#e1a55b', '#48230b', 1)
      ink('M-6 -9 H5 M-6 -5 H5', '#000', '#deb373', 1)
      c.restore()
    }
  }
  if (stock.map) {
    contact(1399, 626, 40, 6)
    for (const [x, y, a] of [
      [1364, 592, -0.1],
      [1375, 618, -0.075],
    ]) {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      c.scale(0.54, 0.95)
      ink('M0 -15 L106 -14 Q121 -6 112 12 L0 14Z', '#d99a51')
      ink('M4 -9 L108 -10 111 -4 8 0Z', '#ffd48a', '#eeb76d', 1)
      ink('M2 8 L114 6 111 11 0 13Z', '#955124', '#693013', 1)
      ink('M14 -14 Q24 -5 18 10 M73 -13 Q85 -6 80 9 M96 -13 Q107 -6 101 10', '#0000', '#995924', 1)
      ink('M1 -15 C-15 -15 -14 15 0 14 C15 14 11 -14 1 -15Z', '#c27b35')
      ink('M5 7 C-3 19 -12 -6 -2 -10 C4 -13 8 7 1 7 C-4 7 -5 -6 -2 -6 Q1 -6 0 2', '#0000', '#3f1605', 2)
      c.restore()
    }
  }
  // Small sketched scuffs along the exposed edges.
  for (const path of [
    ...(stock.flashlight ? ['M252 265 v21 M257 267 v9 M268 250 l4 6 M254 357 l3 -10'] : []),
    'M1310 648 l-21 1 M1329 681 l40 -1 M1413 660 l14 -1 M1416 662 l8 0',
    ...(stock.map ? ['M1371 577 l12 -1 M1393 624 l9 -1 M1400 582 l-2 5'] : []),
  ])
    ink(path, '#0000', '#331606c0', 1)
  // Match the grain of the painted bunker without changing the transparent edges.
  const grain = document.createElement('canvas')
  grain.width = grain.height = 192
  const ctx = grain.getContext('2d')!
  const pixels = ctx.createImageData(192, 192)
  let seed = 937
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const light = (seed & 0x80000000) !== 0
    pixels.data[i] = light ? 255 : 39
    pixels.data[i + 1] = light ? 187 : 14
    pixels.data[i + 2] = light ? 97 : 4
    pixels.data[i + 3] = (seed >>> 21) & 31
  }
  ctx.putImageData(pixels, 0, 0)
  c.globalCompositeOperation = 'source-atop'
  c.fillStyle = c.createPattern(grain, 'repeat')!
  c.fillRect(0, 0, 1670, 941)
  // Warm the highlights and let the recess of the cabinet darken the contents.
  c.globalCompositeOperation = 'source-atop'
  const tint = c.createLinearGradient(0, 0, 1670, 0)
  tint.addColorStop(0, '#51230610')
  tint.addColorStop(0.32, '#fb9c2605')
  tint.addColorStop(0.72, '#4d1d070c')
  tint.addColorStop(0.85, '#45170217')
  tint.addColorStop(1, '#4118080e')
  c.fillStyle = tint
  c.fillRect(0, 0, 1670, 941)
  c.globalCompositeOperation = 'source-over'
  for (const [id, key, x, y, w, h] of shelfSpots) {
    if (!stock[key]) continue
    if (key === 'board' || key === 'catcher' || key === 'suitcase' || key === 'cards') {
      const size = Math.min(w / images[key].width, h / images[key].height)
      contact(x, y + h * 0.43, w * 0.56, 7)
      place(key, x, y, images[key].width * size, images[key].height * size)
    }
    if (damaged.includes(id)) {
      ink(`M${x - 14} ${y - 12} l27 26 m-26 0 l26 -26`, 'transparent', '#f3c383', 9)
      ink(`M${x - 14} ${y - 12} l27 26 m-26 0 l26 -26`, 'transparent', '#932207', 5)
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function BunkerItems() {
  const maps = useLoader(TextureLoader, urls)
  const { inventory, expedition, damaged } = useNotebook()
  const { scene } = useBunkerCast()
  const stored = JSON.stringify(storedProps({ inventory, expedition }, scene))
  const stock = useMemo(() => JSON.parse(stored) as ReturnType<typeof storedProps>, [stored])
  const damageKey = damaged?.join(',') ?? ''
  const texture = useMemo(
    () =>
      furnish(
        Object.fromEntries(items.map((key, i) => [key, maps[i].image])) as Record<Item, HTMLImageElement>,
        stock,
        damageKey.split(',').map(Number),
      ),
    [maps, stock, damageKey],
  )
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <mesh
      userData={{
        supplyAt: (u: number, v: number) =>
          shelfSpots.find(
            ([, key, x, y, w, h]) =>
              stock[key] && Math.abs(u * 1670 - x) <= w / 2 && Math.abs(v * 941 - y) <= h / 2,
          )?.[0],
      }}
      name="bunker-supplies"
      renderOrder={1}
      position={[0, 0, 0.1]}
    >
      <planeGeometry args={[1670, 941]} />
      <meshBasicMaterial map={texture} color="#ffebd3" transparent toneMapped={false} depthWrite={false} />
    </mesh>
  )
}
