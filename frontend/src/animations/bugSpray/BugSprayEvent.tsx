import { useLoader } from '@react-three/fiber'
import { TextureLoader } from 'three'
import type { ImageDimensions } from '../../types/scene.types'
import { imageToWorld } from '../../scenes/bunker/bunkerAnchors'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import { CharacterSprite } from '../../components/characters/CharacterSprite'
import { characterStore, useCharacterState } from '../../state/characterStore'
import { BugSprayEffect } from './BugSprayEffect'
import { bugSprayAnchors, spritePoint } from './bugSprayAnchors'
export const bugSprayAssets = {
  ahsan:'/assets/characters/ahsan/events/bug-spray.png', riya:'/assets/characters/riya/events/bug-spray-grip.png',
  hamza:'/assets/characters/hamza/events/bug-spray.png', areeba:'/assets/characters/areeba/events/bug-spray.png',
  cockroach:'/assets/creatures/mutant-cockroach.png',
}
Object.values(bugSprayAssets).forEach(url=>useLoader.preload(TextureLoader,url))
function EventSprite({name,dimensions,order}:{name:keyof typeof bugSprayAssets;dimensions:ImageDimensions;order:number}) {
  const texture=useArtworkTexture(bugSprayAssets[name])
  const sprite=bugSprayAnchors[name]
  const width=sprite.width*dimensions.width
  return <group name={`bug-spray-${name}`} position={imageToWorld(sprite,dimensions,order/10)}>
    <CharacterSprite texture={texture} width={width} height={width/sprite.aspect} renderOrder={order} alphaTest={name === 'riya' ? .4 : .12}/>
  </group>
}
export function BugSprayEvent({dimensions}:{dimensions:ImageDimensions}) {
  const state=useCharacterState()
  // Resolve every event texture on first mount; entering an event never suspends the flies.
  useArtworkTexture(bugSprayAssets.ahsan);useArtworkTexture(bugSprayAssets.riya)
  useArtworkTexture(bugSprayAssets.hamza);useArtworkTexture(bugSprayAssets.areeba);useArtworkTexture(bugSprayAssets.cockroach)
  if(state.scene!=='BUG_SPRAY') return null
  return <group name="bug-spray-event">
    <EventSprite name="hamza" dimensions={dimensions} order={10}/>
    <EventSprite name="areeba" dimensions={dimensions} order={15}/>
    {/* Riya and both arms stay behind Ahsan; no detached foreground limb layer. */}
    <EventSprite name="riya" dimensions={dimensions} order={41}/>
    <EventSprite name="ahsan" dimensions={dimensions} order={43}/>
    <EventSprite name="cockroach" dimensions={dimensions} order={45}/>
    <BugSprayEffect key={state.sprayRevision} active={state.sprayActive} loop={state.sprayLoop}
      origin={spritePoint('ahsan',bugSprayAnchors.nozzleUV,dimensions)}
      target={spritePoint('cockroach',bugSprayAnchors.cockroachBodyUV,dimensions)}
      onComplete={characterStore.finishBugSpray}/>
  </group>
}

