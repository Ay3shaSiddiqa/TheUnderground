import type { Cast } from '../../scenes/bunker/useBunkerCast'
import { useMemo, useEffect } from 'react'
import { channels, useClip } from '../playback'
import { CharacterSprite } from '../../components/characters/CharacterSprite'
import { card, ink, texture, type Ink } from './cards'

const settled=2.45
const resetStart=settled+2
const keys={
  reach:[[0,0],[.12,0],[.85,1]],
  pinch:[[0,0],[.71,0],[.99,1],[1.92,1],[2.16,0]],
  lift:[[0,0],[1.02,0],[1.88,1]],
  turn:[[0,0],[1.1,0],[1.76,1]],
  retract:[[0,0],[2.04,0],[settled,1]],
  tuck:[[0,0],[resetStart,0],[resetStart+.32,1]],
  curl:[[0,0],[.42,.14],[.86,0],[1.4,.16],[1.93,0],[2.23,-.1],[settled,0]]
}
const cycle=channels('Draw and reset',resetStart+.32,keys)
const single=channels('Draw once',settled,{...keys,tuck:[[0,0],[settled,0]]})

function path(c:Ink,d:string,color:string|CanvasGradient,line=1.7) {
  const p=new Path2D(d)
  c.fillStyle=color
  c.fill(p)
  if(line) {
    c.lineWidth=line
    c.strokeStyle=ink
    c.stroke(p)
  }
}

// Work in a frame pointing from the rolled cuff to the finger pads.
// Foreshortening changes the projected forearm length. The hand stays rigid.
function arm(c:Ink,length:number,grip:number) {
  c.save()
  c.translate(-length,0)
  const skin=c.createLinearGradient(0,-16,0,16)
  skin.addColorStop(0,'#ffce92')
  skin.addColorStop(.68,'#ffb474')
  skin.addColorStop(1,'#c4784b')
  const w=length-21
  path(c,`M0 -16 Q${w*.45} -16 ${w} -11 Q${w+12} -16 ${length+2} -7
    Q${length+9} 0 ${length+3} 7 Q${w+11} 14 ${w} 10
    Q${w*.4} 16 0 16 C-20 16 -20 -16 0 -16Z`,skin)
  c.restore()
  // Thumb under the card.
  path(c,`M-16 7 Q-9 ${15-grip*4} 1 ${14-grip*5} Q6 ${13-grip*5} 2 ${9-grip*5} L-5 5`,'#efa165')
}

function fingers(c:Ink,grip:number) {
  c.save()
  c.translate(-13,0)
  c.rotate(-.26*(1-grip))
  c.translate(13,0)
  for(let i=3;i>=0;i--){
    const x=[6,8,5,1][i]-grip*3
    const y=-9+i*5.3
    c.save()
    c.translate(0,y)
    path(c,`M-16 -2 Q-9 -6 ${x-3} -3 Q${x+3} -2 ${x} 2 Q${x-1} 4 ${x-4} 3 L-12 3`,i===3?'#eea06a':'#ffba7a',1.25)
    path(c,`M${x-5} -1.6 q5 -1 4 2.5 l-4 0 Z`,'#ffdab0',0)
    c.restore()
  }
  path(c,'M-21 -10 Q-11 -14 -7 -10 L-5 -6 L-8 -4 L-6 0 L-10 2 L-8 6 L-12 9 L-20 9Z','#ffb877',0)
  c.restore()
}

function pickup() {
  const canvas=document.createElement('canvas')
  canvas.width=540
  canvas.height=510
  const c=canvas.getContext('2d')!
  const map=texture(canvas)
  c.lineJoin='round'
  c.lineCap='round'
  // The left edge of the existing fan occludes the incoming card.
  const fan=new Path2D('M920 222 L936 210 L951 203 L969 190 L1030 201 L1024 287 L967 268 L966 261 L955 267 Z')
  function draw({reach=0,lift=0,turn=0,retract=0,pinch:grip=0,tuck=0,curl=0}:Record<string,number>) {
    // The grip point stays on the same edge through the entire lift.
    const x=908+23*lift+7*Math.sin(Math.PI*lift)
    const y=636-75*lift
    const handX=x+12*(1-reach)-11*retract
    const handY=y-49*(1-reach)+26*retract
    const angle=Math.atan2(handY-599,handX-878)
    const length=Math.hypot(handX-878,handY-599)
    c.setTransform(3,0,0,3,-840*3,-510*3)
    c.clearRect(840,510,180,170)
    c.save()
    c.translate(handX,handY)
    c.rotate(angle)
    arm(c,length,grip)
    c.restore()

    c.save()
    // After the two-second hold the new card nests behind its neighbours.
    // The next cycle starts flush with the exposed card back on the deck.
    c.translate(x+21*tuck,y-5*tuck)
    c.rotate(-.69*turn)
    c.transform(1.32-.58*turn,0,.18*(1-turn),.38+.36*turn,0,0)
    c.translate(14-2*turn,11-19*turn)
    card(c)
    c.restore()
    c.save()
    c.translate(297,392)
    c.scale(.68,.68)
    c.globalCompositeOperation='destination-out'
    c.fill(fan)
    c.restore()
    c.save()
    c.translate(handX,handY)
    c.rotate(angle)
    fingers(c,grip+curl)
    c.restore()
    map.needsUpdate=true
  }
  draw({})
  return {map,draw}
}

// Only Ayesha's portrait has a separate reaching arm. The other poses play
// a card from their existing fan to the discard pile.
const playCard = channels('Play card', 3.2, {
  progress:[[0,0],[.25,0],[.95,1],[3.2,1]],
  visible:[[0,0],[.22,1],[2.94,1],[3.2,0]],
})

function Discard({cast,loop}:{cast:Cast; loop:boolean}) {
  const [x,y] = cast.has('bakar') ? [650,553] : cast.has('ahsan') ? [478,573] : [1100,568]
  const rig=useMemo(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=1480
    canvas.height=440
    return {map:texture(canvas),ctx:canvas.getContext('2d')!}
  },[])
  useEffect(()=>()=>rig.map.dispose(),[rig])
  useClip(playCard,{loop,sample:({progress:p,visible},t,prev)=>{
    if (t>1 && t<2.94 && prev>1 && prev<t) return
    const {ctx:c,map}=rig
    c.setTransform(2,0,0,2,-420*2,-480*2)
    c.clearRect(420,480,740,220)
    c.save()
    c.globalAlpha=loop?visible:1
    c.translate(x+(766-x)*p,y+(652-y)*p-140*p*(1-p))
    c.scale(1,1-.52*p)
    c.rotate((x<766?1:-1)*(.4+Math.PI*p))
    card(c,'#b62d1a','7')
    c.restore()
    map.needsUpdate=true
  }})
  return <group position={[790,-590,4]}>
    <CharacterSprite texture={rig.map} width={740} height={220} renderOrder={40}/>
  </group>
}

export function CardPickupAnimation({cast,loop}:{cast:Cast;loop:boolean}) {
  return cast.has('ayesha') ? <Pickup loop={loop}/> : <Discard cast={cast} loop={loop}/>
}

function Pickup({loop}:{loop:boolean}) {
  const rig=useMemo(pickup,[])
  useEffect(()=>()=>rig.map.dispose(),[rig])
  useClip(loop?cycle:single,{loop,sample:(pose,t,prev)=>{
    if(prev<settled || t<settled || t>=resetStart) rig.draw(pose)
  }})
  return <group userData={{characterName:"ayesha"}} position={[930,-595,4]}>
    <CharacterSprite texture={rig.map} width={180} height={170} renderOrder={40}/>
  </group>
}
