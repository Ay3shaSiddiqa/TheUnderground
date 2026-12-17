import { CharacterSprite } from '../../components/characters/CharacterSprite'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import type { Cast } from '../../scenes/bunker/useBunkerCast'
import type { ImageDimensions } from '../../types/scene.types'
import type { CharacterName } from '../../types/character.types'

// The table cutout and each pointing hand are baked into the corresponding
// player's layer by tools/map-art/compose.mjs --layers.
function MapLayer({
  name,
  dimensions,
  order,
}: {
  name: CharacterName | 'route'
  dimensions: ImageDimensions
  order: number
}) {
  const texture = useArtworkTexture('/assets/items/map-' + name + '.png')
  return (
    <group userData={{ characterName: name === 'route' ? undefined : name }}>
      <CharacterSprite texture={texture} {...dimensions} renderOrder={order} alphaTest={0} />
    </group>
  )
}

export function MapExaminationScene({ dimensions, cast }: { dimensions: ImageDimensions; cast: Cast }) {
  return (
    <group name="map-examination-event" position={[0, 0, 3]}>
      <MapLayer name="route" dimensions={dimensions} order={30} />
      {(['kiran', 'bakar', 'ayesha', 'ahsan'] as const).map(
        (name, index) =>
          cast.has(name) && <MapLayer key={name} name={name} dimensions={dimensions} order={31 + index} />,
      )}
    </group>
  )
}
