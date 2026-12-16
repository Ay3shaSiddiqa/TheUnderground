import {sound} from '../sound'
import { useEffect, useMemo, useRef } from 'react'
import { AnimationClip, Float32BufferAttribute, MathUtils, Mesh, PlaneGeometry, type Texture } from 'three'
import type { CharacterName } from '../types/character.types'
import { curve, useClip } from './playback'

const rhythms={ahsan:4.8,hamza:4.1,riya:4.45,areeba:5.05}

// Only the upper portion moves. Fade to zero above the elbow/table contact
// and keep the lower-body sprite and its stool registration completely fixed.
export function IdleBreathing({name,width,height,texture,order,coughing=false,end=1}:{
  name:CharacterName; width:number; height:number; texture:Texture; order:number; coughing?:boolean; end?:number
}) {
  const root=useRef<Mesh>(null)
  const geometry=useMemo(()=>{
    const g=new PlaneGeometry(width,height*end,28,42)
    const uv=g.attributes.uv
    const lift=[],drift=[]
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i), v=end*(1-uv.getY(i))
      uv.setY(i,1-v)
      const free=1-MathUtils.smoothstep(v,.19,.415)
      lift.push((u-.5)*1.3*free,free*height*.0048,0)
      drift.push(free*(name==='areeba'?-.9:.85),free*(u-.5)*1.4,0)
    }
    g.morphTargetsRelative=true
    g.morphAttributes.position=[new Float32BufferAttribute(lift,3),new Float32BufferAttribute(drift,3)]
    return g
  },[width,height,end,name])
  useEffect(()=>()=>geometry.dispose(),[geometry])
  const clip=useMemo(()=>{
    const d=rhythms[name]
    return new AnimationClip(name+' resting',2*d,[
      curve('.morphTargetInfluences[0]',[[0,0],[.36*d,1],[.91*d,0],[d,0],[1.4*d,.78],[1.94*d,0],[2*d,0]]),
      curve('.morphTargetInfluences[1]',[[0,0],[.49*d,.8],[1.31*d,-.58],[2*d,0]])
    ])
  },[name])
  const cough=useMemo(()=>{
    const d=rhythms[name]*2.65
    return new AnimationClip(name+' coughing',d,[
      curve('.morphTargetInfluences[0]',[[0,0],[1.4,.8],[3,0],[4,.5],[4.12,-3],[4.29,.7],[4.44,-2],[4.8,0],[6,.8],[8,0],[d,0]]),
      curve('.morphTargetInfluences[1]',[[0,0],[4,0],[4.1,-2],[4.3,2],[4.5,-1],[4.7,0],[d,0]])
    ])
  },[name])
  useClip(coughing?cough:clip,{root,offset:(rhythms[name]-4)*7,sample:(_,t,last)=>{if(coughing&&last<4&&t>=4)sound('cough')}})
  return <mesh ref={root} args={[geometry]} position={[0,height*(1-end)/2,0]} renderOrder={order}>
    <meshBasicMaterial map={texture} transparent alphaTest={.12} depthWrite={false} toneMapped={false}/>
  </mesh>
}
