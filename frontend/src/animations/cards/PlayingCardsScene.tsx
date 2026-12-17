import type { Cast } from '../../scenes/bunker/useBunkerCast'
import { useEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { TextureLoader, type CanvasTexture } from 'three'
import { CharacterSprite } from '../../components/characters/CharacterSprite'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import { useCharacterState } from '../../state/characterStore'
import type { ImageDimensions } from '../../types/scene.types'
import { CardPickupAnimation } from './CardPickupAnimation'
import { tabletop, texture } from './cards'

const sheet='/assets/cards/players.png'
useLoader.preload(TextureLoader,sheet)

function makeLayers(image:HTMLImageElement) {
  function crop(x:number,y:number,w:number,h:number,mask?:string) {
    const canvas=document.createElement('canvas')
    canvas.width=w
    canvas.height=h
    const c=canvas.getContext('2d')!
    c.translate(-x,-y)
    if(mask) c.clip(new Path2D(mask))
    c.drawImage(image,0,0)
    return canvas
  }
  const ayesha=crop(650,0,600,620)
  // Reconstruct the small area of denim behind the animated forearm.
  const c=ayesha.getContext('2d')!
  c.setTransform(1,0,0,1,-650,0)
  const jacket=c.createLinearGradient(830,308,904,358)
  jacket.addColorStop(0,'#131521')
  jacket.addColorStop(1,'#3a3942')
  c.fillStyle=jacket
  c.fill(new Path2D('M828 309 Q839 279 877 294 L887 339 L905 346 L905 366 L849 366Z'))
  return {
    ayesha:texture(ayesha),
    bakar:texture(crop(0,0,600,626)),
    elbows:texture(crop(180,300,300,60,'M183 300 H476 L463 355 L413 356 L383 333 L271 337 L224 356 L195 347Z')),
    ahsan:texture(crop(0,627,600,627)),
    kiran:texture(crop(650,627,600,627)),
    left:texture(crop(245,840,250,133,'M248 840 H490 L445 950 L395 958 L366 944 L292 970 L265 965Z')),
    right:texture(crop(806,846,188,128,'M807 846 H990 L987 958 L960 970 L914 952 L890 937 L873 961 L820 958Z')),
    table:tabletop()
  }
}

function layer(characterName:string | undefined,map:CanvasTexture,x:number,y:number,scale:number,order:number) {
  const width=map.image.width*scale,height=map.image.height*scale
  return <group userData={{characterName}} position={[x+width/2,-y-height/2,order/10]}>
    <CharacterSprite texture={map} width={width} height={height} renderOrder={order}/>
  </group>
}

export function PlayingCardsScene({cast,dimensions}:{cast:Cast; dimensions:ImageDimensions}) {
  const {cardRevision,cardLoop}=useCharacterState()
  const atlas=useArtworkTexture(sheet)
  const art=useMemo(()=>makeLayers(atlas.image),[atlas])
  useEffect(()=>()=>Object.values(art).forEach(map=>map.dispose()),[art])
  return <group name="playing-cards" position={[-dimensions.width/2,dimensions.height/2,0]}>
    {([['ahsan',395,865],['bakar',650,813],['ayesha',922,808],['kiran',1190,866]] as const).map(([owner,x,y])=>cast.has(owner) &&
      <mesh key={x} position={[x,-y,.4]} scale={[78,7,1]} renderOrder={4}>
        <circleGeometry args={[1,32]}/>
        <meshBasicMaterial color="#29130c" transparent opacity={.4} depthWrite={false}/>
      </mesh>)}
    {cast.has('bakar') && layer('bakar',art.bakar,429,390,.68,10)}
    {cast.has('bakar') && layer('bakar',art.elbows,429+180*.68,390+300*.68,.68,30)}
    {cast.has('ayesha') && layer('ayesha',art.ayesha,297+650*.68,392,.68,10)}
    {cast.has('ahsan') && layer('ahsan',art.ahsan,144,392,.77,15)}
    {cast.has('ahsan') && layer('ahsan',art.left,144+245*.77,392+213*.77,.77,30)}
    {cast.has('kiran') && layer('kiran',art.kiran,997,392,.77,15)}
    {cast.has('kiran') && layer('kiran',art.right,997+156*.77,392+219*.77,.77,30)}
    {layer(undefined,art.table,655,605,1/3,32)}
    <CardPickupAnimation key={cardRevision} loop={cardLoop} cast={cast}/>
  </group>
}
