import { useMemo, useRef } from 'react'
import { channels, useClip } from '../playback'
import { Shape } from 'three'
import type { Mesh, MeshBasicMaterial } from 'three'
import type { CharacterDefinition } from '../../types/character.types'
import { exhaustionPlayback } from '../../state/characterStore'
import { exhaustionConfig } from './exhaustionConfig'
import { breathingCycle } from './breathingCycle'
import { restingFold } from './ExhaustionAnimation'
/** One small ink-colored droplet per character, with staggered quiet intervals. */
export function SweatEffect({ character, width, height, order }: {
  character: CharacterDefinition; width: number; height: number; order: number
}) {
  const ref = useRef<Mesh>(null)
  const material = useRef<MeshBasicMaterial>(null)
  const shape = useMemo(() => {
    const s = new Shape(); s.moveTo(0, 1)
    s.bezierCurveTo(-.3, .3, -.65, -.15, -.4, -.48)
    s.bezierCurveTo(-.2, -.8, .4, -.65, .42, -.3)
    s.bezierCurveTo(.44, .05, .12, .7, 0, 1)
    return s
  }, [])
  const config=exhaustionConfig[character.name]
  const drop=useMemo(()=>{
    const d=5.5+config.duration
    return channels(character.name+' sweat',d,{
      fade:[[0,0],[.08*d,.6],[.18*d,.5],[.26*d,0],[d,0]],
      fall:[[0,0],[.1*d,.1],[.26*d,1],[d,1]]
    })
  },[config])
  useClip(drop,{sample:({fade,fall})=>{
    if(!ref.current || !material.current) return
    ref.current.visible=fade>0
    if(!ref.current.visible) return
    const {u,v}=character.exhausted.forehead
    const breath=breathingCycle(exhaustionPlayback.seconds,config).breath
    ref.current.position.set((u-.5)*width+fall*width*.003,
      (.5-v-restingFold(character,v))*height-fall*height*.017+breath*height*(config.shoulderIntensity*.5+config.headIntensity*.35),.02)
    material.current.opacity=fade
  },clock:exhaustionPlayback,offset:config.phaseOffset*4})
  return <mesh ref={ref} name={`${character.name}-sweat`} renderOrder={order+1} scale={[height*.005, height*.005, 1]}>
    <shapeGeometry args={[shape, 8]} />
    <meshBasicMaterial ref={material} color="#c3b7a2" transparent opacity={0} depthWrite={false} toneMapped={false} />
  </mesh>
}
