import type { Cast } from '../../scenes/bunker/useBunkerCast'
import { useClip } from '../playback'
import { useEffect, useMemo, useRef } from 'react'
import { useLoader } from '@react-three/fiber'
import { CanvasTexture, LinearFilter, SRGBColorSpace, TextureLoader } from 'three'
import { CharacterSprite } from '../../components/characters/CharacterSprite'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import { useCharacterState } from '../../state/characterStore'
import type { ImageDimensions } from '../../types/scene.types'
import { drawRat } from './rat'
import { catchClip, squeak, squeakAt } from './reaction'

const sheet='/assets/rat-catcher/cast.png'
useLoader.preload(TextureLoader,sheet)
const ratUrl='/assets/rat-catcher/rat.png'
useLoader.preload(TextureLoader,ratUrl)

// Clip along the ink where elbows and folded fingers meet the trousers.
function armLayer(image:HTMLImageElement) {
  const canvas=document.createElement('canvas')
  canvas.width=920
  canvas.height=100
  const c=canvas.getContext('2d')!
  c.translate(-180,-815)
  c.clip(new Path2D(`
    M193 822 H469 V891 L449 896 L405 894 L378 883
    L350 897 Q320 908 278 904 L247 893 L193 882 Z
    M758 822 H1100 V886 L1077 900 L1038 895 L1007 899
    Q985 912 954 900 L879 902 L814 895 L779 902 L758 885 Z`))
  c.drawImage(image,0,0)
  return artwork(canvas)
}

function artwork(canvas:HTMLCanvasElement) {
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  texture.generateMipmaps=false
  texture.minFilter=LinearFilter
  return texture
}

function makeAction(image:HTMLImageElement,rat:HTMLImageElement,withCatcher:boolean) {
  const canvas=document.createElement('canvas')
  canvas.width=1440
  canvas.height=1000
  const c=canvas.getContext('2d')!
  const texture=artwork(canvas)
  const hands=new Path2D('M768 356 L798 330 L830 350 L837 387 L814 408 L776 406 Z M979 246 L1002 222 L1047 242 L1043 271 L1003 287 L978 275Z')
  const cast=()=>withCatcher && c.drawImage(image,630,0,624,580,630,0,624,580)
  function draw(pose:Record<string,number>) {
    c.setTransform(2,0,0,2,-1440,-880)
    c.clearRect(720,440,720,500)
    c.save()
    c.translate(514,466)
    c.scale(.75,.75)
    cast()
    // Slide both grips along the same axis, with a narrow overlap at the cuffs.
    c.save()
    c.clip(hands)
    c.translate(-6*pose.grip,3.24*pose.grip)
    cast()
    c.restore()
    c.restore()
    drawRat(c,pose,rat,withCatcher)
    texture.needsUpdate=true
  }
  draw({close:0,grip:0,kick:0,tail:0,reaction:0})
  return {texture,draw}
}

function Catch({loop,image,withCatcher}:{withCatcher:boolean;loop:boolean;image:HTMLImageElement}) {
  const rat=useArtworkTexture(ratUrl)
  const rig=useMemo(()=>makeAction(image,rat.image,withCatcher),[image,rat,withCatcher])
  const sound=useRef<AudioContext|null>(null)
  useEffect(()=>{
    if(window.AudioContext) sound.current=new AudioContext()
    return ()=>{
      rig.texture.dispose()
      void sound.current?.close()
    }
  },[rig])
  useClip(catchClip,{loop,sample:(pose,time,previous)=>{
    if(previous<squeakAt && time>=squeakAt && sound.current) squeak(sound.current)
    if(time<previous || (time>=.38 && previous<=4.18)) rig.draw(pose)
  }})
  return <group userData={{characterName:withCatcher?"areeba":undefined}} position={[1080,-690,4]}>
    <CharacterSprite texture={rig.texture} width={720} height={500} renderOrder={40}/>
  </group>
}

export function RatCatcherScene({cast,dimensions}:{cast:Cast; dimensions:ImageDimensions}) {
  const {ratRevision,ratLoop}=useCharacterState()
  const atlas=useArtworkTexture(sheet)
  const arms=useMemo(()=>armLayer(atlas.image),[atlas])
  useEffect(()=>()=>arms.dispose(),[arms])
  // Source rectangles share a single atlas. The table mask renders at order 20.
  function sprite(characterName:string,x:number,y:number,scale:number,x0:number,y0:number,x1:number,y1:number,order:number,texture: typeof atlas | typeof arms=atlas) {
    const w=texture.image.width,h=texture.image.height
    return <group userData={{characterName}} position={[x+w*scale/2,-y-h*scale/2,order/10]}>
      <CharacterSprite texture={texture} width={w*scale} height={h*scale} renderOrder={order}
        section={{u0:x0/w,v0:y0/h,u1:x1/w,v1:y1/h}}/>
    </group>
  }
  return <group name="rat-catcher" position={[-dimensions.width/2,dimensions.height/2,0]}>
    {cast.has('hamza') && sprite('hamza',459,107,.59,0,566,625,1254,10)}
    {cast.has('ahsan') && sprite('ahsan',364,107,.59,630,582,1254,1254,10)}
    {cast.has('hamza') && sprite('hamza',459+180*.59,107+815*.59,.59,0,0,320,100,30,arms)}
    {cast.has('ahsan') && sprite('ahsan',364+180*.59,107+815*.59,.59,570,0,920,100,30,arms)}
    {([['hamza',650,838,84],['ahsan',913,838,86],['riya',345,905,193],['riya',502,905,83],[null,837,906,82],['areeba',1160,871,62],['areeba',1330,897,65]] as const).map(([owner,x,y,r])=>(!owner || cast.has(owner)) &&
      <mesh key={x} position={[x,-y,.5]} scale={[r,9,1]} renderOrder={5}>
        <circleGeometry args={[1,48]}/>
        <meshBasicMaterial color="#200f09" transparent opacity={.43} depthWrite={false}/>
      </mesh>)}
    {cast.has('riya') && sprite('riya',142,516,.715,0,0,625,562,40)}
    <Catch key={ratRevision} loop={ratLoop} image={atlas.image} withCatcher={cast.has('areeba')}/>
  </group>
}
