import { IdleBreathing } from '../../animations/IdleBreathing'
import type { CharacterDefinition } from '../../types/character.types'
import type { ImageDimensions } from '../../types/scene.types'
import { imageToWorld } from '../../scenes/bunker/bunkerAnchors'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import { CharacterSprite } from './CharacterSprite'
import type { SpriteSection } from './CharacterSprite'
import type { CharacterVisualState } from '../../types/character.types'
import { ExhaustionAnimation } from '../../animations/exhaustion/ExhaustionAnimation'
import { SweatEffect } from '../../animations/exhaustion/SweatEffect'
export function CharacterLayer({ character, dimensions, order, sick, injured, section, suffix = 'body', visualState = 'IDLE_SITTING' }: {
  character: CharacterDefinition; dimensions: ImageDimensions; order: number; sick?: boolean; injured?: boolean; section?: SpriteSection; suffix?: string; visualState?: CharacterVisualState
}) {
  const exhausted = visualState === 'DEHYDRATED_EXHAUSTED'
  // These slumped poses tuck under the table edge. Keep world placement (and idle
  // ordering) unchanged; only the exhausted body/sweat draw before the table mask.
  const renderOrder = exhausted && character.exhausted.occludedByTable ? 15 : order
  // Resolve all maps on initial mount: state switches cannot suspend the scene or flies.
  const idleTexture = useArtworkTexture(character.assets.idle_sitting)
  const exhaustedTexture = useArtworkTexture(character.exhausted.asset)
  const sickTexture = useArtworkTexture(character.sick.asset)
  const injuryTexture=useArtworkTexture('/assets/house/'+(15+Number(character.id.slice(-1)))+'.webp')
  if (sick || injured) {
    // Sick poses keep their hands close to the chest, entirely behind the table.
    const [x, y, z] = imageToWorld(character.sick.feet, dimensions, 1.5)
    const height = character.sick.height * dimensions.height
    const pose = sick ? sickTexture : injuryTexture
    const image = pose.image as HTMLImageElement
    return <group name={character.id} position={[x, y + height / 2, z]}
      userData={{ characterId: character.id, characterName: character.name, state: sick?'SICK':'INJURED' }}>
      <IdleBreathing name={character.name} coughing={sick} texture={pose} width={height * image.naturalWidth / image.naturalHeight} height={height} order={15}/>
    </group>
  }
  const texture = exhausted ? exhaustedTexture : idleTexture
  const image = texture.image as HTMLImageElement
  const height = character.height * dimensions.height
  const width = height * image.naturalWidth / image.naturalHeight
  const anchor = imageToWorld({ u: character.seat.u + character.offset.u, v: character.seat.v + character.offset.v }, dimensions, order / 10)
  const pivot = exhausted ? character.exhausted.pivot : character.pivot
  return <group name={suffix === 'body' ? character.id : `${character.id}-${suffix}`} userData={{ characterId: character.id, characterName: character.name, state: visualState }}
    position={[anchor[0]+(.5-pivot.u)*width, anchor[1]+(pivot.v-.5)*height, anchor[2]]}>
    {exhausted ? <>
      <ExhaustionAnimation character={character} texture={texture} width={width} height={height} section={section} order={renderOrder} />
      {(character.name !== 'riya' || section) && <SweatEffect character={character} width={width} height={height} order={renderOrder} />}
    </> : character.depth === 'front' && !section ? <>
      {/* Keep the resting arms over the wood and both knees behind the apron. */}
      <IdleBreathing name={character.name} texture={texture} width={width} height={height} order={order} end={.54} />
      <CharacterSprite texture={texture} width={width} height={height} renderOrder={15}
        section={{ u0: 0, v0: .54, u1: 1, v1: 1 }} />
    </> : character.lowerBody && !section ? <>
      <IdleBreathing name={character.name} texture={texture} width={width} height={height} order={order} end={character.lowerBody.splitV} />
      <CharacterSprite texture={texture} width={width} height={height} renderOrder={order}
        section={{ u0: 0, v0: character.lowerBody.splitV, u1: 1, v1: 1 }} heightScale={character.lowerBody.heightScale} />
    </> : !section ? <IdleBreathing name={character.name} texture={texture} width={width} height={height} order={order}/>
      : <CharacterSprite texture={texture} width={width} height={height} section={section} renderOrder={order} />}
  </group>
}
