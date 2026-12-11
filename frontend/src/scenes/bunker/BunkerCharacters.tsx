import { imageToWorld } from './bunkerAnchors'
import { characters } from '../../config/characterConfig'
import { CharacterLayer } from '../../components/characters/CharacterLayer'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import { CharacterSprite } from '../../components/characters/CharacterSprite'
import type { ImageDimensions } from '../../types/scene.types'
export function BunkerCharacters({ dimensions }: { dimensions: ImageDimensions }) {
  const table = useArtworkTexture('/assets/environments/bunker/masks/table-foreground.png')
  return <>
    <group name="character-floor-contact-shadows">
      {characters.flatMap(character => (character.contactShadows ?? []).map((point, index) =>
        <mesh key={`${character.id}-${index}`} name={`${character.id}-shoe-contact-${index}`}
          position={imageToWorld(point, dimensions, .5)} scale={[dimensions.width*.014, dimensions.height*.004, 1]} renderOrder={5}>
          <circleGeometry args={[1, 32]} />
          <meshBasicMaterial color="#291b13" transparent opacity={.28} depthWrite={false} toneMapped={false} />
        </mesh>))}
    </group>
    <group name="layer-10-rear-character-bodies">
      {characters.filter(c => c.depth==='rear').map(c => <CharacterLayer key={c.id} character={c} dimensions={dimensions} order={10} />)}
    </group>
    <group name="layer-20-original-table-occlusion" position={[0,0,2]}>
      <CharacterSprite texture={table} width={dimensions.width} height={dimensions.height} renderOrder={20} />
    </group>
    <group name="layer-30-rear-character-foreground-arms">
      <CharacterLayer character={characters[2]} dimensions={dimensions} order={30} suffix="foreground-arms"
        section={{ u0: .28, v0: .426, u1: .91, v1: .49 }} />
    </group>
    <group name="layer-40-foreground-characters">
      {characters.filter(c => c.depth==='front').map(c => <CharacterLayer key={c.id} character={c} dimensions={dimensions} order={40} />)}
    </group>
    <group name="layer-50-reserved-character-contact-shadows" position={[0,0,5]} />
  </>
}
