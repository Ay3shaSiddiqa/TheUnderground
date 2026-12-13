import {useEffect,useMemo} from 'react'
import {useLoader} from '@react-three/fiber'
import {PlaneGeometry,TextureLoader} from 'three'
import {useArtworkTexture} from '../../hooks/useArtworkTexture'
import {CharacterSprite} from '../../components/characters/CharacterSprite'
import {imageToWorld} from '../../scenes/bunker/bunkerAnchors'
import type {ImageDimensions} from '../../types/scene.types'
import type {CharacterName} from '../../types/character.types'
import {useCharacterState} from '../../state/characterStore'
import {mapAssets,mapSceneConfig,mapPlacement} from './mapSceneConfig'
import {ArtworkSection} from './ArtworkSection'
import {poseVertex} from './mapPoseGeometry'
import {MapSprite} from './MapSprite'
import {mapAnatomicalPoint} from './mapContactPoints'
import {mapTableParts} from './mapFurniture'
const names=['riya','areeba','hamza','ahsan'] as const
Object.values(mapAssets).concat(names.map(name=>`/assets/characters/${name}/events/map-hands.png`)).forEach(url=>useLoader.preload(TextureLoader,url))
function BodyMesh({name,width,height,texture,order}:{name:CharacterName;width:number;height:number;texture:ReturnType<typeof useArtworkTexture>;order:number}){
 const geometry=useMemo(()=>{
  const g=new PlaneGeometry(width,height,96,144),p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++)p.setXY(i,...poseVertex(name,uv.getX(i),1-uv.getY(i),width,height))
  return g
 },[name,width,height])
 useEffect(()=>()=>geometry.dispose(),[geometry])
 return <mesh geometry={geometry} renderOrder={order}><meshBasicMaterial map={texture} transparent alphaTest={.12} depthWrite={false} toneMapped={false}/></mesh>
}
function MapCharacter({name,dimensions,hands=false}:{name:CharacterName;dimensions:ImageDimensions;hands?:boolean}){
 const bodyTexture=useArtworkTexture(mapAssets[name])
 const handTexture=useArtworkTexture(`/assets/characters/${name}/events/map-hands.png`)
 const texture=hands?handTexture:bodyTexture,c=mapSceneConfig[name],image=texture.image as HTMLImageElement
 const height=(c.upper?.height??c.height)*dimensions.height,width=height*image.naturalWidth/image.naturalHeight
 const order=hands?40:c.front?25:10
 const position=imageToWorld(c.upper??c.seat,dimensions,order/10)
 if(!c.upper){position[0]+=(.5-c.hip.u)*width;position[1]+=(c.hip.v-.5)*height}
 return <group name={`map-${name}-${hands?'hands':'body'}`} position={position} userData={{seat:c.seat,pivot:c.hip,width,height,front:c.front}}>
  {hands?<CharacterSprite texture={texture} width={width} height={height} renderOrder={order}/>:
   c.upper?.contour?<ArtworkSection texture={texture} width={width} height={height} polygon={c.upper.contour} order={order}/>:c.upper?<CharacterSprite texture={texture} width={width} height={height} renderOrder={order} section={{u0:0,v0:0,u1:1,v1:c.upper.stopV}}/>:
   <BodyMesh name={name} width={width} height={height} texture={texture} order={order}/>}
 </group>
}
function SeatedLowerBody({name,dimensions}:{name:'areeba'|'hamza';dimensions:ImageDimensions}){
 const c=mapSceneConfig[name],texture=useArtworkTexture(c.seatedAsset!),image=texture.image as HTMLImageElement
 const height=c.height*dimensions.height,width=height*image.naturalWidth/image.naturalHeight
 const position=imageToWorld(c.seat,dimensions,1),direction=name==='areeba'?-1:1
 position[0]+=direction*(.5-c.hip.u)*width;position[1]+=(c.hip.v-.5)*height
 // Waist overlap lies entirely behind the opaque original table, never at a visible silhouette seam.
 return <group name={`map-${name}-seated-lower`} position={position} scale={[direction,1,1]} userData={{seat:c.seat,pivot:c.hip,width,height}}>
  <CharacterSprite texture={texture} width={width} height={height} renderOrder={10} section={{u0:0,v0:.70,u1:1,v1:1}}/>
 </group>
}
function TablePart({part,dimensions}:{part:typeof mapTableParts[number];dimensions:ImageDimensions}){
 const texture=useArtworkTexture(`/assets/environments/bunker/masks/map-table-${part}.png`)
 const order=part==='surface'?26:part==='front-edge'?27:part.endsWith('-leg')?28:20
 return <group name={`map-table-${part}`} position={[0,0,order/10]}><CharacterSprite texture={texture} width={dimensions.width} height={dimensions.height} renderOrder={order}/></group>
}
/** Static poses only. The scene adds no useFrame subscriptions. */
export function MapExaminationScene({dimensions}:{dimensions:ImageDimensions}){
 const {scene}=useCharacterState()
 useArtworkTexture(mapAssets.riya);useArtworkTexture(mapAssets.areeba);useArtworkTexture(mapAssets.hamza);useArtworkTexture(mapAssets.ahsan)
 useArtworkTexture('/assets/characters/riya/events/map-hands.png');useArtworkTexture('/assets/characters/areeba/events/map-hands.png')
 useArtworkTexture('/assets/characters/hamza/events/map-hands.png');useArtworkTexture('/assets/characters/ahsan/events/map-hands.png')
 const map=useArtworkTexture(mapAssets.map)
 if(scene!=='USING_MAP')return null
 return <group name="map-examination-event">
  <group name="map-shoe-contact-shadows">
   {names.flatMap(name=>mapSceneConfig[name].feet.map((foot,i)=>{
    const p=mapAnatomicalPoint(name,foot,dimensions,true);p[1]-=1;p[2]=.8
    return <mesh key={`${name}-${i}`} position={p} scale={[dimensions.width*.012,dimensions.height*.0025,1]} renderOrder={8}>
      <circleGeometry args={[1,24]}/><meshBasicMaterial color="#291b13" transparent opacity={.16} depthWrite={false} toneMapped={false}/>
    </mesh>
   }))}
  </group>
  {names.map(name=><MapCharacter key={name} name={name} dimensions={dimensions}/>)}
  <SeatedLowerBody name="areeba" dimensions={dimensions}/><SeatedLowerBody name="hamza" dimensions={dimensions}/>
  {mapTableParts.map(part=><TablePart key={part} part={part} dimensions={dimensions}/>)}
  <group name="unfolded-map" position={imageToWorld(mapPlacement,dimensions,3)}><MapSprite texture={map} width={mapPlacement.width*dimensions.width} height={mapPlacement.height*dimensions.height}/></group>
  {names.map(name=><MapCharacter key={name} name={name} dimensions={dimensions} hands/>)}
 </group>
}
