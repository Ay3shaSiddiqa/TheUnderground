import { CharacterSprite } from '../../components/characters/CharacterSprite'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import { useCharacterState } from '../../state/characterStore'
import type { ImageDimensions } from '../../types/scene.types'

/** Static transparent interaction plate, registered to the idle bunker pixel grid.
 * See tools/map-art/compose.mjs for the complete poses and furniture cutout.
 */
export function MapExaminationScene({ dimensions }: { dimensions: ImageDimensions }) {
  const texture = useArtworkTexture('/assets/items/map-examination.png')
  const { scene } = useCharacterState()
  if (scene !== 'USING_MAP') return null

  return (
    <group name="map-examination-event" position={[0, 0, 3]}>
      <CharacterSprite texture={texture} width={dimensions.width} height={dimensions.height}
        renderOrder={30} alphaTest={0} />
    </group>
  )
}
