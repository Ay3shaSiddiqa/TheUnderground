import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { useArtworkTexture } from '../hooks/useArtworkTexture'
import { CharacterSprite } from '../components/characters/CharacterSprite'
import { characterStore } from '../state/characterStore'
import type { ImageDimensions } from '../types/scene.types'

// Discrete ink drawings. Keep both elbows on the same table edge.
const beats = [0, 0, 1, 0, 2, 2, 0, 1, 0, 2, 1, 3]
function Pose({ frame, height }: { frame: number; height: number }) {
  const texture = useArtworkTexture('/assets/house/match-' + frame + '.webp')
  const width = (height * texture.image.width) / texture.image.height
  return (
    <group visible={frame === 0} userData={{ characterAt: (x: number) => (x < 0.5 ? 'bakar' : 'ayesha') }}>
      <CharacterSprite texture={texture} width={width} height={height} renderOrder={10} />
      <CharacterSprite
        texture={texture}
        width={width}
        height={height}
        section={{ u0: 0.32, u1: 0.68, v0: 0.22, v1: 0.53 }}
        renderOrder={30}
      />
    </group>
  )
}
export function FriendlyMatch({ dimensions: { width, height } }: { dimensions: ImageDimensions }) {
  const group = useRef<Group>(null),
    time = useRef(0)
  useFrame((_, dt) => {
    if (characterStore.getSnapshot().paused || !group.current) return
    time.current += dt
    const index = beats[Math.min(beats.length - 1, Math.floor(time.current * 4))]
    group.current.children.forEach((child, i) => (child.visible = i === index))
  })
  return (
    <group ref={group} position={[-0.034 * width, -0.155 * height, 1]}>
      {[0, 1, 2, 3].map((frame) => (
        <Pose key={frame} height={height * 0.457} frame={frame} />
      ))}
    </group>
  )
}
