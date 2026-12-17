import { useEffect, useMemo, useRef } from 'react'
import { useClip } from '../playback'
import { AnimationClip, Float32BufferAttribute, Mesh, NumberKeyframeTrack, PlaneGeometry } from 'three'
import type { BufferAttribute, Texture } from 'three'
import type { CharacterDefinition } from '../../types/character.types'
import type { SpriteSection } from '../../components/characters/CharacterSprite'
import { exhaustionConfig } from './exhaustionConfig'
import { breathingCycle, smoothStep } from './breathingCycle'
import { exhaustionPlayback } from '../../state/characterStore'

const full = { u0: 0, v0: 0, u1: 1, v1: 1 }
/** Ayesha folds down onto the existing table; the pelvis and original lower-body fit stay fixed. */
export const restingFold = (character: CharacterDefinition, v: number) => character.name === 'ayesha' ? .075 * (1 - smoothStep(.426, .57, v)) : 0

export function ExhaustionAnimation({ character, texture, width, height, section = full, order }: {
  character: CharacterDefinition; texture: Texture; width: number; height: number; section?: SpriteSection; order: number
}) {
  const { u0, v0, u1, v1 } = section
  const rig = useMemo(() => {
    const geometry = new PlaneGeometry(width * (u1-u0), height * (v1-v0), Math.ceil(96*(u1-u0)), Math.ceil(144*(v1-v0)))
    const position = geometry.attributes.position as BufferAttribute
    const uv = geometry.attributes.uv
    const weights = new Float32Array(position.count * 5)
    for (let i = 0; i < position.count; i++) {
      const u = u0 + uv.getX(i) * (u1-u0)
      // Follow the underside of Ayesha's crossed wrists where the shirt is visible.
      // Use the same coordinate for sampling and placement to preserve proportions.
      const wrist = character.name === 'ayesha' && section !== full
        ? .014 * Math.max(0, 1 - Math.abs(u - .55) / .19) : 0
      const v = v0 + (1 - uv.getY(i)) * (v1 - wrist - v0)
      uv.setXY(i, u, 1-v)
      const lower = character.lowerBody
      const fittedV = lower && v > lower.splitV ? lower.splitV + (v-lower.splitV)*lower.heightScale : v
      const x = (u-.5)*width
      const y = (.5-fittedV-restingFold(character, v))*height
      position.setXY(i, x, y)
      // Every weight is exactly zero at hips, knees, hands on knees and feet.
      const upper = 1-smoothStep(.48, .57, v)
      const head = (1-smoothStep(.39, .49, v))*upper
      const chest = Math.exp(-(((u-.49)/.30)**2 + ((v-.43)/.12)**2))*upper
      // Ayesha's forearms and their contact line are pinned; only her back/head breathe.
      const contact = character.name === 'ayesha' ? 1-smoothStep(.29, .35, v) : 1
      const mouth = character.exhausted.mouth
      const mouthFalloff = Math.exp(-(((u-mouth.u)/.042)**2 + ((v-mouth.v)/.027)**2)*2)
      weights.set([
        upper * contact,
        chest * (u-.49) * contact,
        head * contact,
        (v-mouth.v)*mouthFalloff,
        head * Math.max(0, Math.abs(u-.5)-.15) * contact,
      ], i*5)
    }
    const cfg=exhaustionConfig[character.name]
    const lift=[], jaw=[], sway=[]
    for(let i=0;i<position.count;i++) {
      const k=i*5
      lift.push(width*cfg.chestIntensity*weights[k+1],
        height*(.5*cfg.shoulderIntensity*weights[k]+.35*cfg.headIntensity*weights[k+2]),0)
      jaw.push(0,-height*cfg.gaspIntensity*weights[k+3],0)
      sway.push(height*.003*weights[k+4],0,0)
    }
    geometry.morphTargetsRelative=true
    geometry.morphAttributes.position=[lift,jaw,sway].map(v=>new Float32BufferAttribute(v,3))
    return geometry
  },[width,height,u0,v0,u1,v1,character])
  const clip=useMemo(()=>{
    const config=exhaustionConfig[character.name]
    const duration=config.duration*6
    const times=Array.from({length:361},(_,i)=>i*duration/360)
    const cycles=times.map(t=>breathingCycle(t,config))
    const tracks=[cycles.map(c=>c.breath),cycles.map(c=>c.mouth-.4),
      cycles.map(c=>Math.sin(c.phase*2*Math.PI-.6)*c.breath)]
    return new AnimationClip(character.name+' panting',duration,tracks.map((values,i)=>
      new NumberKeyframeTrack('.morphTargetInfluences['+i+']',times,values)))
  },[character])
  const root=useRef<Mesh>(null)
  useClip(clip,{root,clock:exhaustionPlayback})
  useEffect(()=>()=>rig.dispose(),[rig])
  return <mesh ref={root} name={`${character.name}-exhaustion-${order}`} args={[rig]} renderOrder={order} frustumCulled={false}>
    <meshBasicMaterial map={texture} transparent alphaTest={.12} depthWrite={false} toneMapped={false} />
  </mesh>
}
