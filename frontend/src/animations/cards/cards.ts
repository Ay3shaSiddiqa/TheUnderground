import { CanvasTexture, SRGBColorSpace } from 'three'

export type Ink=CanvasRenderingContext2D
export const ink='#24130e'
export function texture(canvas:HTMLCanvasElement) {
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  return map
}

// Local coordinates are centred on a 40 x 60 card. The same back is used in
// the stack, between the fingers, and tucked into the fan.
export function card(c:Ink,color='#161313',rank='') {
  c.save()
  c.lineWidth=1.8
  c.strokeStyle=ink
  c.fillStyle='#ffedbf'
  c.beginPath()
  c.roundRect(-20,-30,40,60,3)
  c.fill()
  c.stroke()
  c.fillStyle=color
  c.fillRect(-17,-27,34,54)
  c.fillStyle=rank?'#ffebc2':'#c92519'
  c.beginPath()
  c.ellipse(0,0,13,24,.58,0,Math.PI*2)
  c.fill()
  c.textAlign='center'
  c.textBaseline='middle'
  c.rotate(-.32)
  c.font=rank?'900 italic 28px Arial':'900 italic 14px Arial'
  c.fillStyle=rank?color:'#ffcc28'
  c.strokeText(rank||'UNO',0,1)
  c.fillText(rank||'UNO',0,1)
  c.rotate(.32)
  if(rank) {
    c.font='bold 9px Arial'
    c.fillStyle='#fff1cc'
    c.fillText(rank,-12,-21)
    c.rotate(Math.PI)
    c.fillText(rank,-12,-21)
  }
  c.restore()
}

export function tabletop() {
  const canvas=document.createElement('canvas')
  canvas.width=1020
  canvas.height=240
  const c=canvas.getContext('2d')!
  c.scale(3,3)
  c.translate(-655,-605)
  c.save()
  c.translate(766,653)
  c.transform(1.08,0,-.07,.49,0,0)
  const colors=['#b62d1a','#39713c','#1b6292','#e59910']
  const pile=[[-39,4,.92],[28,-9,-.6],[-16,-11,1.35],[42,8,.63],[-30,14,-.9],[2,6,-.45],[24,10,1.13],[-13,4,.7],[6,-1,.44]]
  pile.forEach(([x,y,angle],i)=>{
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.shadowColor='#210b06a0'
    c.shadowOffsetY=4
    c.shadowBlur=3
    card(c,colors[i%4],String((i*7+5)%10))
    c.restore()
  })
  c.restore()
  c.fillStyle='#30160888'
  c.beginPath()
  c.ellipse(933,666,40,7,0,0,Math.PI*2)
  c.fill()
  for(let i=10;i>=0;i--){
    c.save()
    c.translate(928.46,640.18+i*1.85)
    c.transform(1.32,0,.18,.38,0,0)
    card(c)
    c.restore()
  }
  return texture(canvas)
}
