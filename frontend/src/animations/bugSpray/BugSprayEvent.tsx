import type { Cast } from '../../scenes/bunker/useBunkerCast'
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
  ahsan:'/assets/characters/ahsan/events/bug-spray.png', ayesha:'/assets/characters/ayesha/events/bug-spray-grip.png',
  bakar:'/assets/characters/bakar/events/bug-spray.png', kiran:'/assets/characters/kiran/events/bug-spray.png',
  cockroach:'/assets/creatures/mutant-cockroach.png',
}
Object.values(bugSprayAssets).forEach(url=>useLoader.preload(TextureLoader,url))
export function BunkerEventSprite({name,dimensions,order,scale=1}:{scale?:number;name:keyof typeof bugSprayAssets;dimensions:ImageDimensions;order:number}) {
  const texture=useArtworkTexture(bugSprayAssets[name])
  const sprite=bugSprayAnchors[name]
  const width=sprite.width*dimensions.width*scale
  const height = width / sprite.aspect
  return <group userData={{characterName:name}} name={`bug-spray-${name}`} position={imageToWorld(sprite,dimensions,order/10)}>
    <CharacterSprite texture={texture} width={width} height={height} renderOrder={order} alphaTest={name === 'ayesha' ? .4 : .12}/>
    {name === 'kiran' && <CharacterSprite texture={texture} width={width} height={height}
      renderOrder={30} section={{u0:.4,v0:.38,u1:.78,v1:.51}} />}
    {/* Separate elbow windows keep the shirt behind the back edge. */}
    {name === 'bakar' && <>
      <CharacterSprite texture={texture} width={width} height={height}
        renderOrder={30} section={{u0:.355,v0:.43,u1:.45,v1:.498}} />
      <CharacterSprite texture={texture} width={width} height={height}
        renderOrder={30} section={{u0:.61,v0:.43,u1:.72,v1:.495}} />
    </>}
  </group>
}
// An unattended spray can on the floor supplies the mist if the spraying pose is unavailable.
const floorCan = {u:.704,v:.88}
function FloorCan({dimensions}:{dimensions:ImageDimensions}) {
  const can = useArtworkTexture('/assets/ui/journal/11.webp')
  return <group position={imageToWorld(floorCan,dimensions,4.4)}>
    <CharacterSprite texture={can} width={48} height={104} renderOrder={44}/>
  </group>
}
export function BugSprayEvent({cast,dimensions}:{cast:Cast; dimensions:ImageDimensions}) {
  const state=useCharacterState()
  // Resolve every event texture on first mount; entering an event never suspends the flies.
  useArtworkTexture(bugSprayAssets.ahsan);useArtworkTexture(bugSprayAssets.ayesha)
  useArtworkTexture(bugSprayAssets.bakar);useArtworkTexture(bugSprayAssets.kiran);useArtworkTexture(bugSprayAssets.cockroach)
  if(state.scene!=='BUG_SPRAY') return null
  return <group name="bug-spray-event">
    {/* Floor contacts in native artwork pixels, behind the table and cast. */}
    {([['kiran',382,873,41],['bakar',622,860,31],['bakar',695,858,36],['ahsan',1323,886,75],['ahsan',1402,898,40],
      ['ayesha',1480,881,37],['ayesha',1572,837,31],[null,931,884,64]] as const).map(([owner,x,y,radius]) => (!owner || cast.has(owner)) &&
      <mesh key={x} position={imageToWorld({u:x/1670,v:y/941},dimensions,.5)}
        scale={[radius,5,1]} renderOrder={5}>
        <circleGeometry args={[1,32]} />
        <meshBasicMaterial color="#291b13" transparent opacity={.3} depthWrite={false} toneMapped={false} />
      </mesh>)}
    {cast.has('bakar') && <BunkerEventSprite name="bakar" scale={1.25} dimensions={dimensions} order={10}/>}
    {cast.has('kiran') && <BunkerEventSprite name="kiran" dimensions={dimensions} order={15}/>}
    {/* Ayesha and both arms stay behind Ahsan; no detached foreground limb layer. */}
    {cast.has('ayesha') && <BunkerEventSprite name="ayesha" dimensions={dimensions} order={41}/>}
    {cast.has('ahsan') && <BunkerEventSprite name="ahsan" dimensions={dimensions} order={43}/>}
    <BunkerEventSprite name="cockroach" dimensions={dimensions} order={45}/>
    {!cast.has('ahsan') && <FloorCan dimensions={dimensions}/>}
    <BugSprayEffect key={state.sprayRevision+String(cast.has('ahsan'))} active={state.sprayActive} loop={state.sprayLoop}
      origin={cast.has('ahsan') ? spritePoint('ahsan',bugSprayAnchors.nozzleUV,dimensions) : imageToWorld({u:floorCan.u-.005,v:floorCan.v-.049},dimensions,5.5)}
      target={spritePoint('cockroach',bugSprayAnchors.cockroachBodyUV,dimensions)}
      onComplete={characterStore.finishBugSpray}/>
  </group>
}

