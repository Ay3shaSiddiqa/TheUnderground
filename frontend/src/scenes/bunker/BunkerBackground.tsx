import type { Texture } from 'three'
import type { ImageDimensions } from '../../types/scene.types'
export function BunkerBackground({ texture, dimensions }: { texture: Texture; dimensions: ImageDimensions }) {
  return <mesh name="approved-bunker-artwork" renderOrder={0}>
    <planeGeometry args={[dimensions.width, dimensions.height]} />
    <meshBasicMaterial map={texture} toneMapped={false} depthWrite={false} />
  </mesh>
}
