import type { CharacterDefinition } from '../../types/character.types'
import type { ImageDimensions } from '../../types/scene.types'
import { imageToWorld } from '../../scenes/bunker/bunkerAnchors'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import { CharacterSprite } from './CharacterSprite'
import type { SpriteSection } from './CharacterSprite'
export function CharacterLayer({ character, dimensions, order, section, suffix = 'body' }: {
  character: CharacterDefinition; dimensions: ImageDimensions; order: number; section?: SpriteSection; suffix?: string
}) {
  const texture = useArtworkTexture(character.assets.idle_sitting)
  const image = texture.image as HTMLImageElement
  const height = character.height * dimensions.height
  const width = height * image.naturalWidth / image.naturalHeight
  const anchor = imageToWorld({ u: character.seat.u + character.offset.u, v: character.seat.v + character.offset.v }, dimensions, order / 10)
  return <group name={suffix === 'body' ? character.id : `${character.id}-${suffix}`} userData={{ characterId: character.id, state: 'idle_sitting' }}
    position={[anchor[0]+(.5-character.pivot.u)*width, anchor[1]+(character.pivot.v-.5)*height, anchor[2]]}>
    {character.lowerBody && !section ? <>
      <CharacterSprite texture={texture} width={width} height={height} renderOrder={order}
        section={{ u0: 0, v0: 0, u1: 1, v1: character.lowerBody.splitV }} />
      <CharacterSprite texture={texture} width={width} height={height} renderOrder={order}
        section={{ u0: 0, v0: character.lowerBody.splitV, u1: 1, v1: 1 }} heightScale={character.lowerBody.heightScale} />
    </> : <CharacterSprite texture={texture} width={width} height={height} section={section} renderOrder={order} />}
  </group>
}
