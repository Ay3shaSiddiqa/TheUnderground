import { useLayoutEffect, useRef, type RefObject } from 'react'
import { useFrame, type RootState } from '@react-three/fiber'
import { AnimationClip, AnimationMixer, LoopOnce, LoopRepeat, NumberKeyframeTrack, Object3D } from 'three'
import { characterStore } from '../state/characterStore'

// Hold a pose exactly between equal keys, including across loop boundaries.
// Sample eased segments once so the mixer does no curve construction per frame.
export function curve(path:string, keys:number[][]) {
  const times=[keys[0][0]], values=[keys[0][1]]
  for(let i=1;i<keys.length;i++){
    const [a,x]=keys[i-1], [b,y]=keys[i]
    const n=x===y?1:Math.max(4,Math.ceil((b-a)*60))
    for(let j=1;j<=n;j++){
      const u=j/n
      times.push(a+(b-a)*u)
      values.push(x+(y-x)*u*u*(3-2*u))
    }
  }
  return new NumberKeyframeTrack(path,times,values)
}

export function channels(name:string,duration:number,keys:Record<string,number[][]>) {
  return new AnimationClip(name,duration,Object.entries(keys).map(([key,frames])=>curve('.userData['+key+']',frames)))
}

interface Playback {
  root?:RefObject<Object3D|null>
  loop?:boolean
  independent?:boolean
  offset?:number
  clock?:{seconds:number}
  sample?:(values:Record<string,number>,time:number,previous:number,delta:number,state:RootState)=>void
}

// R3F owns the frame loop. Each mounted rig owns only its mixer and bindings.
export function useClip(clip:AnimationClip,{root,loop=true,independent=false,offset=0,clock,sample}:Playback={}) {
  const playback=useRef<ReturnType<typeof bind>|null>(null)
  useLayoutEffect(()=>{
    const player=bind(clip,root?.current??new Object3D(),offset)
    playback.current=player
    return ()=>{
      playback.current=null
      player.mixer.stopAllAction()
      player.mixer.uncacheRoot(player.target)
    }
  },[clip,root,offset])

  useFrame((state,delta)=>{
    const player=playback.current
    if(!player || (!clock && !independent && characterStore.getSnapshot().paused)) return
    const {mixer,action,target}=player
    const mode=loop?LoopRepeat:LoopOnce
    if(action.loop!==mode){
      action.setLoop(mode,loop?Infinity:1)
      if(loop && action.paused) action.reset().play()
    }
    if(action.paused) return
    const previous=action.time
    const dt=Math.min(delta,.1)
    if(clock) {
      const local=(clock.seconds+offset)%clip.duration
      if(local===previous) return
      action.time=local
      mixer.update(0)
    } else mixer.update(dt)
    sample?.(target.userData,action.time,previous,dt,state)
  })
}

function bind(clip:AnimationClip,target:Object3D,offset:number) {
  for(const track of clip.tracks){
    const key=track.name.match(/^\.userData\[(\w+)\]$/)?.[1]
    if(key) target.userData[key]??=0
  }
  const mixer=new AnimationMixer(target)
  const action=mixer.clipAction(clip)
  action.clampWhenFinished=true
  action.time=offset
  action.play()
  mixer.update(0)
  return {target,mixer,action}
}
