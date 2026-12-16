import type { Cast } from '../../scenes/bunker/useBunkerCast'
import { useLoader } from '@react-three/fiber'
import { TextureLoader } from 'three'
import { CharacterSprite } from '../../components/characters/CharacterSprite'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import { useCharacterState } from '../../state/characterStore'
import type { ImageDimensions } from '../../types/scene.types'
import { BunkerEventSprite } from '../bugSpray/BugSprayEvent'
import { BandageWrappingAnimation } from './BandageWrappingAnimation'
import { treatments, type Treatment } from './treatments'

const files = ['roll','kit','gauze','watcher',...Object.values(treatments).map(name=>name.toLowerCase())]
files.forEach(file => useLoader.preload(TextureLoader, '/assets/medkit/'+file+'.png'))

function Artwork({ file, x, y, scale, order }: {file:string; x:number; y:number; scale:number; order:number}) {
  const texture = useArtworkTexture('/assets/'+file+'.png')
  const width = texture.image.width*scale, height = texture.image.height*scale
  return <group userData={{characterName:file==="medkit/watcher"?"riya":file.startsWith("radio/ahsan")?"ahsan":undefined}} position={[x+width/2,-y-height/2,order/10]}>
    <CharacterSprite texture={texture} width={width} height={height} renderOrder={order}/>
  </group>
}

export function MedkitTreatmentScene({cast,scene,dimensions}: {cast:Cast; scene:Treatment; dimensions:ImageDimensions}) {
  const { treatmentRevision, treatmentLoop } = useCharacterState()
  const treatingAreeba = scene === 'MEDKIT_AREEBA'
  const kitX = treatingAreeba ? 984 : 836
  return <group name="medkit-treatment">
    {!treatingAreeba && cast.has('areeba') && <BunkerEventSprite name="areeba" dimensions={dimensions} order={15}/>}
    {scene !== 'MEDKIT_HAMZA' && cast.has('hamza') && <group position={[treatingAreeba ? 262 : 0,0,0]}>
      <BunkerEventSprite name="hamza" dimensions={dimensions} scale={1.25} order={10}/>
    </group>}
    <group position={[-dimensions.width/2,dimensions.height/2,0]}>
      {scene === 'MEDKIT_HAMZA' && cast.has('riya') && <Artwork file="medkit/watcher" x={518} y={422} scale={.60} order={10}/>}
      {treatingAreeba && cast.has('ahsan') && <group position={[755,0,0]} scale={[-1,1,1]}>
        <Artwork file="radio/ahsan" x={0} y={410} scale={.625} order={10}/>
        <Artwork file="radio/ahsan-arms" x={0} y={410} scale={.625} order={30}/>
      </group>}
      <mesh position={[kitX+58,-661,3.1]} scale={[66,7,1]} renderOrder={31}>
        <circleGeometry args={[1,40]}/><meshBasicMaterial transparent opacity={.35} color="#301509" depthWrite={false}/>
      </mesh>
      <Artwork file="medkit/kit" x={kitX} y={542} scale={.24} order={32}/>
      <BandageWrappingAnimation cast={cast} key={treatmentRevision} scene={scene} loop={treatmentLoop}/>
    </group>
  </group>
}
