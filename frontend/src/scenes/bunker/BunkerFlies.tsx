import { AnimatedFly } from '../../components/creatures/AnimatedFly'
import { flies, flyConfig } from '../../config/flyConfig'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import type { ImageDimensions } from '../../types/scene.types'
export function BunkerFlies({ dimensions }: { dimensions: ImageDimensions }) {
  const texture=useArtworkTexture(flyConfig.url)
  return <group name="layer-60-animated-flies">
    {flies.map(fly => <AnimatedFly key={fly.id} {...fly} dimensions={dimensions} texture={texture} />)}
  </group>
}
