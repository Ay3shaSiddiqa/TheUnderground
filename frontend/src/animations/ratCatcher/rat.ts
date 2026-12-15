type Ink = CanvasRenderingContext2D
type Pose = Record<string,number>
const ink='#200f0b'

// Articulated cutouts in the native 1774 x 887 sprite.
const jaw=new Path2D('M331 423 Q409 418 469 454 L492 527 L347 544 Z')
const feet=new Path2D('M980 740 L1215 694 L1290 753 L1180 850 H980 Z M1390 697 L1515 664 L1650 739 V887 H1420 Z')
const forepaw=new Path2D('M331 620 L540 599 L599 572 L664 657 L410 726 L339 685 Z')
const body=new Path2D()
body.rect(0,0,1774,887)
for(const part of [jaw,feet,forepaw]) body.addPath(part)

function animal(c:Ink,rat:HTMLImageElement,{reaction,kick}:Pose) {
  c.save()
  c.translate(750+kick*1.5,831-reaction*4)
  c.scale(.087,.087)
  c.imageSmoothingQuality='high'
  function part(path:Path2D,x=0,y=0,angle=0) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.translate(-x,-y)
    c.clip(path,'evenodd')
    c.drawImage(rat,0,0)
    c.restore()
  }
  part(feet,1360,702,.105*kick)
  // Tuck the lower lip under the muzzle between squeaks.
  c.save()
  c.translate(-22*(1-reaction),-59*(1-reaction))
  part(jaw,474,437,.1*(1-reaction))
  c.restore()
  part(body)
  part(forepaw,596,623,.15*kick)
  c.restore()
}

function tail(c:Ink,{tail:kick,reaction}:Pose) {
  const y=905-8*reaction+kick*5
  const path=new Path2D()
  path.moveTo(882,879)
  path.bezierCurveTo(909,916,938,878+kick*7,967,y)
  path.bezierCurveTo(941,885+kick*7,912,919,877,884)
  c.fillStyle='#df8963'
  c.fill(path)
  c.lineWidth=2
  c.strokeStyle=ink
  c.stroke(path)
  c.strokeStyle='#ffbf85'
  c.lineWidth=1.5
  c.save()
  c.clip(path)
  c.stroke(new Path2D('M887 887 Q899 899 920 897'))
  c.restore()
}

function steel(c:Ink,path:Path2D) {
  for(const [width,offset,color] of [
    [11,0,ink],[7.5,0,'#654135'],[5,-1,'#c39273'],[2,-2.5,'#fff1bf']
  ] as const) {
    c.save()
    c.translate(0,offset)
    c.strokeStyle=color
    c.lineWidth=width
    c.stroke(path)
    c.restore()
  }
}

function arc(c:Ink,close:number,front:boolean) {
  c.save()
  c.translate(909,857)
  c.rotate((front ? -.29 : .23)*(1-close))
  // The far ends disappear behind the shoulder, leaving the head outside.
  steel(c,new Path2D(front
    ? 'M0 0 C6 27 -47 49 -89 25'
    : 'M0 0 C-8 -48 -88 -37 -94 9'))
  c.restore()
}

function handle(c:Ink) {
  c.save()
  c.translate(909,857)
  c.rotate(-.49)
  const finish=c.createLinearGradient(0,-8,0,8)
  for(const [p,color] of [[0,'#865841'],[.26,'#fff3ca'],[.4,'#e8b992'],[.66,'#96674e'],[1,'#39241f']] as const)
    finish.addColorStop(p,color)
  c.fillStyle=finish
  c.strokeStyle=ink
  c.lineWidth=2
  for(const [x,w,h] of [[21,116,10],[4,31,16],[19,6,18],[30,5,17],[-8,19,14]]) {
    c.beginPath()
    c.roundRect(x,-h/2,w,h,x<0?6:2)
    c.fill()
    c.stroke()
  }
  c.beginPath()
  c.strokeStyle='#fff2ce'
  c.lineWidth=1.6
  c.moveTo(36,-2)
  c.lineTo(135,-2)
  c.stroke()
  c.beginPath()
  c.arc(0,0,3,0,Math.PI*2)
  c.fillStyle=ink
  c.fill()
  c.fillStyle='#ffd59b'
  c.fillRect(-1,-2,2,1)
  c.restore()
}

export function drawRat(c:Ink,pose:Pose,rat:HTMLImageElement,withCatcher:boolean) {
  c.save()
  c.lineCap='round'
  c.lineJoin='round'
  tail(c,pose)
  arc(c,pose.close,false)
  animal(c,rat,pose)
  arc(c,pose.close,true)
  if(withCatcher) handle(c)
  c.restore()
}
