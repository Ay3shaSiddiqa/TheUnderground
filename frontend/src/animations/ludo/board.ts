import { CanvasTexture, SRGBColorSpace } from 'three'

// Project the fifteen-square grid onto the shallow tabletop in the bunker art.
export function makeBoard() {
  const canvas=document.createElement('canvas')
  canvas.width=1140
  canvas.height=270
  const c=canvas.getContext('2d')!
  c.scale(3,3)
  const ink='#32190f', cream='#ffe5ab'
  const colors=['#ce3620','#57852c','#2479a5','#f2ac13']
  function point(x:number,y:number):[number,number] {
    return [190+(x-7.5)*(18.8+.26*y),35+y*2.9]
  }
  function polygon(points:number[][],fill:string,width=.6) {
    c.beginPath()
    for(const [x,y] of points) c.lineTo(...point(x,y))
    c.closePath()
    c.fillStyle=fill
    c.fill()
    c.strokeStyle=ink
    c.lineWidth=width
    c.stroke()
  }
  function square(x:number,y:number,size:number,color:string,width?:number) {
    polygon([[x,y],[x+size,y],[x+size,y+size],[x,y+size]],color,width)
  }
  c.save()
  c.translate(0,3)
  c.shadowColor='#31160d99'
  c.shadowBlur=9
  square(-.38,-.38,15.76,'#704123',2)
  c.restore()
  square(-.38,-.38,15.76,cream,1.7)
  for(let y=0;y<15;y++) for(let x=0;x<15;x++) {
    if(Math.abs(x-7)>1 && Math.abs(y-7)>1) continue
    let color=cream
    if(y===7 && x>0 && x<14) color=colors[x<7?0:3]
    if(x===7 && y>0 && y<14) color=colors[y<7?1:2]
    if(x===1 && y===6) color=colors[0]
    if(x===8 && y===1) color=colors[1]
    if(x===6 && y===13) color=colors[2]
    if(x===13 && y===8) color=colors[3]
    square(x,y,1,color)
  }
  const corners=[[6,6],[9,6],[9,9],[6,9]]
  for(const [i,color] of [1,3,2,0].entries())
    polygon([corners[i],corners[(i+1)%4],[7.5,7.5]],colors[color])
  colors.forEach((color,i)=>{
    const x=i%2*9,y=i>1?9:0
    square(x,y,6,color,1)
    square(x+1,y+1,4,cream)
    for(const [dx,dy] of [[1.7,2],[3.8,2],[2.3,4.6],[4.4,4.6]]) {
      c.save()
      c.translate(...point(x+dx,y+dy))
      c.fillStyle='#37170788'
      c.beginPath()
      c.ellipse(3,0,10,2,0,0,Math.PI*2)
      c.fill()
      const shine=c.createLinearGradient(-7,0,7,0)
      shine.addColorStop(0,ink)
      shine.addColorStop(.27,color)
      shine.addColorStop(.4,'#ffe6a6')
      shine.addColorStop(.52,color)
      shine.addColorStop(1,'#421d0d')
      c.fillStyle=shine
      c.lineWidth=1.3
      const piece=new Path2D('M-6 0 Q-8 -2 -3 -8 L-2 -12 A4.7 4.7 0 1 1 2 -12 L3 -8 Q8 -2 6 0 Q0 2 -6 0Z')
      c.fill(piece)
      c.stroke(piece)
      c.restore()
    }
  })
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  return texture
}
