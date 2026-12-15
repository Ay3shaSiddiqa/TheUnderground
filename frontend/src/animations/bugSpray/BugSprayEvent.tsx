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
export function BunkerEventSprite({name,dimensions,order,scale=1}:{scale?:number;name:keyof typeof bugSprayAssets;dimensions:ImageDimensions;order:number}) {
  const texture=useArtworkTexture(bugSprayAssets[name])
  const sprite=bugSprayAnchors[name]
  const width=sprite.width*dimensions.width*scale
  const height = width / sprite.aspect
  return <group name={`bug-spray-${name}`} position={imageToWorld(sprite,dimensions,order/10)}>
    <CharacterSprite texture={texture} width={width} height={height} renderOrder={order} alphaTest={name === 'riya' ? .4 : .12}/>
    {name === 'areeba' && <CharacterSprite texture={texture} width={width} height={height}
      renderOrder={30} section={{u0:.4,v0:.38,u1:.78,v1:.51}} />}
    {/* Separate elbow windows keep the shirt behind the back edge. */}
    {name === 'hamza' && <>
      <CharacterSprite texture={texture} width={width} height={height}
        renderOrder={30} section={{u0:.355,v0:.43,u1:.45,v1:.498}} />
      <CharacterSprite texture={texture} width={width} height={height}
        renderOrder={30} section={{u0:.61,v0:.43,u1:.72,v1:.495}} />
    </>}
  </group>
}
export function BugSprayEvent({dimensions}:{dimensions:ImageDimensions}) {
  const state=useCharacterState()
  // Resolve every event texture on first mount; entering an event never suspends the flies.
  useArtworkTexture(bugSprayAssets.ahsan);useArtworkTexture(bugSprayAssets.riya)
  useArtworkTexture(bugSprayAssets.hamza);useArtworkTexture(bugSprayAssets.areeba);useArtworkTexture(bugSprayAssets.cockroach)
  if(state.scene!=='BUG_SPRAY') return null
  return <group name="bug-spray-event">
    {/* Floor contacts in native artwork pixels, behind the table and cast. */}
    {[[382,873,41],[622,860,31],[695,858,36],[1323,886,75],[1402,898,40],
      [1480,881,37],[1572,837,31],[931,884,64]].map(([x,y,radius]) =>
      <mesh key={x} position={imageToWorld({u:x/1670,v:y/941},dimensions,.5)}
        scale={[radius,5,1]} renderOrder={5}>
        <circleGeometry args={[1,32]} />
        <meshBasicMaterial color="#291b13" transparent opacity={.3} depthWrite={false} toneMapped={false} />
      </mesh>)}
    <BunkerEventSprite name="hamza" scale={1.25} dimensions={dimensions} order={10}/>
    <BunkerEventSprite name="areeba" dimensions={dimensions} order={15}/>
    {/* Riya and both arms stay behind Ahsan; no detached foreground limb layer. */}
    <BunkerEventSprite name="riya" dimensions={dimensions} order={41}/>
    <BunkerEventSprite name="ahsan" dimensions={dimensions} order={43}/>
    <BunkerEventSprite name="cockroach" dimensions={dimensions} order={45}/>
    <BugSprayEffect key={state.sprayRevision} active={state.sprayActive} loop={state.sprayLoop}
      origin={spritePoint('ahsan',bugSprayAnchors.nozzleUV,dimensions)}
      target={spritePoint('cockroach',bugSprayAnchors.cockroachBodyUV,dimensions)}
      onComplete={characterStore.finishBugSpray}/>
  </group>
}

