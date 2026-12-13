import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { DynamicDrawUsage, PlaneGeometry } from 'three'
import type { BufferAttribute, Texture } from 'three'
import type { CharacterDefinition } from '../../types/character.types'
import type { SpriteSection } from '../../components/characters/CharacterSprite'
import { exhaustionConfig } from './exhaustionConfig'
import { breathingCycle, smoothStep } from './breathingCycle'
import { exhaustionPlayback } from '../../state/characterStore'

const full = { u0: 0, v0: 0, u1: 1, v1: 1 }
/** Riya folds down onto the existing table; the pelvis and original lower-body fit stay fixed. */
export const restingFold = (character: CharacterDefinition, v: number) => character.name === 'riya' ? .075 * (1 - smoothStep(.426, .57, v)) : 0

export function ExhaustionAnimation({ character, texture, width, height, section = full, order }: {
  character: CharacterDefinition; texture: Texture; width: number; height: number; section?: SpriteSection; order: number
}) {
  const { u0, v0, u1, v1 } = section
  const rig = useMemo(() => {
    const geometry = new PlaneGeometry(width * (u1-u0), height * (v1-v0), Math.ceil(96*(u1-u0)), Math.ceil(144*(v1-v0)))
    const position = geometry.attributes.position as BufferAttribute
    const uv = geometry.attributes.uv
    const baseline = new Float32Array(position.count * 2)
    const weights = new Float32Array(position.count * 5)
    for (let i = 0; i < position.count; i++) {
      const u = u0 + uv.getX(i) * (u1-u0)
      // Follow the underside of Riya's crossed wrists where the shirt is visible.
      // Use the same coordinate for sampling and placement to preserve proportions.
      const wrist = character.name === 'riya' && section !== full
        ? .014 * Math.max(0, 1 - Math.abs(u - .55) / .19) : 0
      const v = v0 + (1 - uv.getY(i)) * (v1 - wrist - v0)
      uv.setXY(i, u, 1-v)
      const lower = character.lowerBody
      const fittedV = lower && v > lower.splitV ? lower.splitV + (v-lower.splitV)*lower.heightScale : v
      const x = (u-.5)*width
      const y = (.5-fittedV-restingFold(character, v))*height
      baseline[i*2] = x; baseline[i*2+1] = y
      position.setXY(i, x, y)
      // Every weight is exactly zero at hips, knees, hands on knees and feet.
      const upper = 1-smoothStep(.48, .57, v)
      const head = (1-smoothStep(.39, .49, v))*upper
      const chest = Math.exp(-(((u-.49)/.30)**2 + ((v-.43)/.12)**2))*upper
      // Riya's forearms and their contact line are pinned; only her back/head breathe.
      const contact = character.name === 'riya' ? 1-smoothStep(.29, .35, v) : 1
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
    position.setUsage(DynamicDrawUsage)
    geometry.computeBoundingSphere()
    return { geometry, baseline, weights }
  }, [width, height, u0, v0, u1, v1, character, section])
  useEffect(() => () => rig.geometry.dispose(), [rig])
  useFrame(() => {
    const config = exhaustionConfig[character.name]
    const sample = breathingCycle(exhaustionPlayback.seconds, config)
    const p = rig.geometry.attributes.position
    // Short continuous translations/expansion, never accumulated transforms or whole-sprite scaling.
    const shoulder = sample.breath * height * config.shoulderIntensity * .50
    const chest = sample.breath * width * config.chestIntensity
    const head = sample.breath * height * config.headIntensity * .35
    const jaw = (sample.mouth-.4) * config.gaspIntensity * height * 1.05
    const hair = Math.sin(sample.phase*Math.PI*2-.4)*sample.breath*height*.003
    for (let i = 0; i < p.count; i++) {
      const w = i*5
      p.setXY(i, rig.baseline[i*2] + chest*rig.weights[w+1] + hair*rig.weights[w+4],
        rig.baseline[i*2+1] + shoulder*rig.weights[w] + head*rig.weights[w+2] - jaw*rig.weights[w+3])
    }
    p.needsUpdate = true
  })
  return <mesh name={`${character.name}-exhaustion-${order}`} geometry={rig.geometry} renderOrder={order} frustumCulled={false}>
    <meshBasicMaterial map={texture} transparent alphaTest={.12} depthWrite={false} toneMapped={false} />
  </mesh>
}
