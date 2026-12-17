import { FriendlyMatch } from '../../animations/FriendlyMatch'
import { PlayingCardsScene } from '../../animations/cards/PlayingCardsScene'
import { LudoScene } from '../../animations/ludo/LudoScene'
import { RatCatcherScene } from '../../animations/ratCatcher/RatCatcherScene'
import { MedkitTreatmentScene } from '../../animations/medkit/MedkitTreatmentScene'
import { isTreatment } from '../../animations/medkit/treatments'
import { RadioScene } from '../../animations/radio/RadioScene'
import { MapExaminationScene } from '../../animations/map/MapExaminationScene'
import { BugSprayEvent } from '../../animations/bugSpray/BugSprayEvent'
import { imageToWorld } from './bunkerAnchors'
import { characters } from '../../config/characterConfig'
import { CharacterLayer } from '../../components/characters/CharacterLayer'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import { CharacterSprite } from '../../components/characters/CharacterSprite'
import type { ImageDimensions } from '../../types/scene.types'
import { useBunkerCast } from './useBunkerCast'
import { CharacterAnimationController } from '../../components/characters/CharacterAnimationController'
import { useLoader } from '@react-three/fiber'
import { TextureLoader } from 'three'
// Cache the small fixed asset set before any state switch; flies/background stay mounted.
characters.flatMap(c => [c.assets.idle_sitting, c.exhausted.asset, c.sick.asset, '/assets/house/'+(16+characters.indexOf(c))+'.webp']).forEach(url => useLoader.preload(TextureLoader, url))
export function BunkerCharacters({ dimensions }: { dimensions: ImageDimensions }) {
  const table = useArtworkTexture('/assets/environments/bunker/masks/table-foreground.png')
  const { characters: statuses, scene, cast, survivors } = useBunkerCast()
  const present = characters.filter(c => cast.has(c.name))
  const sick = new Set(survivors.filter(s => s.sick).map(s => s.id))
  const injured = new Set(survivors.filter(s => s.injured).map(s => s.id))
  const event = scene === 'PLAYING_CARDS' || scene === 'PLAYING_BOARD_GAMES' || scene === 'RAT_CATCHER' || isTreatment(scene) || scene === 'BUG_SPRAY' || scene === 'USING_MAP' || scene === 'USING_RADIO'
  const visualState = (name: typeof characters[number]['name']) => {
    const person=survivors.find(s=>s.id===name)
    if(person&&(person.exhausted||person.hungry||person.dehydrated||person.tired||person.morale<35))return 'DEHYDRATED_EXHAUSTED' as const
    return statuses.find(s => s.id === name)?.visualState ?? 'IDLE_SITTING'
  }
  const match=scene==='ARM_WRESTLING' && cast.has('bakar') && cast.has('ayesha')
  const ayesha = characters[2]
  const ayeshaExhausted = visualState('ayesha') === 'DEHYDRATED_EXHAUSTED'
  return <>
    <CharacterAnimationController />
    {isTreatment(scene) && <MedkitTreatmentScene cast={cast} scene={scene} dimensions={dimensions} />}
    {scene === 'RAT_CATCHER' && <RatCatcherScene cast={cast} dimensions={dimensions}/>}
    {scene === 'PLAYING_BOARD_GAMES' && <LudoScene cast={cast} dimensions={dimensions}/>}
    {scene === 'PLAYING_CARDS' && <PlayingCardsScene cast={cast} dimensions={dimensions}/>}
    {scene === 'BUG_SPRAY' && <BugSprayEvent cast={cast} dimensions={dimensions} />}
    {scene === 'USING_MAP' && <MapExaminationScene cast={cast} dimensions={dimensions} />}
    {scene === 'USING_RADIO' && <RadioScene cast={cast} />}
    <group name="character-floor-contact-shadows" visible={!event}>
      {present.flatMap(character => (character.contactShadows ?? []).map((point, index) =>
        <mesh key={`${character.id}-${index}`} name={`${character.id}-shoe-contact-${index}`}
          position={imageToWorld(point, dimensions, .5)} scale={[dimensions.width*.014, dimensions.height*.004, 1]} renderOrder={5}>
          <circleGeometry args={[1, 32]} />
          <meshBasicMaterial color="#291b13" transparent opacity={.28} depthWrite={false} toneMapped={false} />
        </mesh>))}
    </group>
    <group name="layer-10-rear-character-bodies" visible={!event}>
      {match && <FriendlyMatch dimensions={dimensions}/> }
      {!match && !event && present.filter(c => c.depth==='rear').map(c => <CharacterLayer key={c.id} character={c} sick={sick.has(c.name)} injured={injured.has(c.name)} dimensions={dimensions} order={10} visualState={visualState(c.name)} />)}
    </group>
    <group name="layer-20-original-table-occlusion" visible={scene !== 'USING_MAP'} position={[0,0,2]}>
      <CharacterSprite texture={table} width={dimensions.width} height={dimensions.height} renderOrder={20} />
    </group>
    <group name="layer-30-rear-character-foreground-arms" visible={!event}>
      {!match && !event && present.includes(ayesha) && !sick.has(ayesha.name) && !injured.has(ayesha.name) && <CharacterLayer character={ayesha} dimensions={dimensions} order={30} suffix="foreground-arms" visualState={visualState('ayesha')}
        section={ayeshaExhausted ? ayesha.exhausted.foreground : { u0: .28, v0: .426, u1: .91, v1: .478 }} />}
    </group>
    <group name="layer-40-foreground-characters" visible={!event}>
      {!event && present.filter(c => c.depth==='front').map(c => <CharacterLayer key={c.id} character={c} sick={sick.has(c.name)} injured={injured.has(c.name)} dimensions={dimensions} order={40} visualState={visualState(c.name)} />)}
    </group>
    <group name="layer-50-reserved-character-contact-shadows" position={[0,0,5]} />
  </>
}
