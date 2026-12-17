import type { Cast } from '../../scenes/bunker/useBunkerCast'
import { useEffect, useMemo, useRef } from 'react'
import { useClip } from '../playback'
import { BackSide, BufferAttribute, CanvasTexture, PlaneGeometry, Group, MeshLambertMaterial, SRGBColorSpace } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { throwClip } from './throwClip'

function face(value:number) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const c=canvas.getContext('2d')!
  c.fillStyle='#ffebc1'
  c.fillRect(0,0,128,128)
  c.fillStyle='#24120a'
  const pips=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]]
  for(const n of pips[value-1]){
    c.beginPath()
    c.arc(31+n%3*33,31+Math.floor(n/3)*33,13,0,2*Math.PI)
    c.fill()
  }
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  return new MeshLambertMaterial({map,transparent:true,depthWrite:false,toneMapped:false})
}

const pivotX=426, pivotY=255

// One unbroken surface from sleeve to fingertips. Blend the bend through
// the wrist and rotate the palm rigidly about the same pivot as the dice.
function playerGeometry(width:number,height:number) {
  const plane=new PlaneGeometry(width,height,120,124)
  const positions=plane.attributes.position
  const sine=new Float32Array(positions.count*3)
  const cosine=new Float32Array(positions.count*3)
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i)+width/2
    const y=height/2-positions.getY(i)
    if(x<=395 || y<=210 || y>=300) continue
    const u=Math.min(1,(x-395)/62)
    const blend=u*u*(3-2*u)
    const weight=blend*Math.min(1,(y-210)/14,(300-y)/16)
    const dx=(x-pivotX)*weight, dy=(y-pivotY)*weight
    sine[3*i]=-dy
    sine[3*i+1]=-dx
    cosine[3*i]=-dx
    cosine[3*i+1]=dy
  }
  plane.morphTargetsRelative=true
  plane.morphAttributes.position=[new BufferAttribute(sine,3),new BufferAttribute(cosine,3)]
  return plane
}

interface Props {
  cast:Cast; player:CanvasTexture; x:number; y:number; scale:number; loop:boolean
}

export function DiceThrowAnimation({cast,player,x,y,scale,loop}:Props) {
  const {width,height}=player.image
  const surface=useMemo(()=>playerGeometry(width,height),[width,height])
  useEffect(()=>()=>surface.dispose(),[surface])
  // Match the resting hands in the other three Ludo poses if Bakar is absent.
  const animatedWrist = cast.has('bakar')
  const [wristX,wristY] = animatedWrist ? [x+pivotX*scale,y+pivotY*scale]
    : cast.has('ayesha') ? [878,601] : cast.has('ahsan') ? [436,630] : [1072,628]
  const root=useRef<Group>(null)
  const clip=useMemo(()=>throwClip(wristX,wristY,animatedWrist),[wristX,wristY,animatedWrist])
  useClip(clip,{root,loop})
  const geometry=useMemo(()=>new RoundedBoxGeometry(18,18,18,3,3),[])
  const faces=useMemo(()=>[1,6,2,5,3,4].map(face),[])
  useEffect(()=>()=>{
    geometry.dispose()
    faces.forEach(f=>{f.map?.dispose();f.dispose()})
  },[geometry,faces])
  return <group ref={root}>
    <ambientLight intensity={1.65}/>
    <directionalLight position={[-200,500,300]} intensity={2.2}/>
    {animatedWrist && <mesh userData={{characterName:"bakar"}} name="thrower" args={[surface]} scale={scale} renderOrder={10}
      position={[x+width*scale/2,-y-height*scale/2,1]}>
      <meshBasicMaterial map={player} transparent alphaTest={.12} depthWrite={false} toneMapped={false}/>
    </mesh>}
    {[0,1].map(i=><group key={i}>
      <mesh name={'shade'+i} scale={[14,3,1]} renderOrder={32}>
        <circleGeometry args={[1,32]}/>
        <meshBasicMaterial transparent color="#321907" depthWrite={false}/>
      </mesh>
      <group name={'die'+i}>
        <mesh geometry={geometry} scale={1.14} renderOrder={35}>
          <meshBasicMaterial transparent color="#2c160f" side={BackSide} depthWrite={false}/>
        </mesh>
        <mesh geometry={geometry} material={faces} renderOrder={36}/>
      </group>
    </group>)}
  </group>
}
