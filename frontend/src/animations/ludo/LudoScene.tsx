import type { Cast } from '../../scenes/bunker/useBunkerCast'
import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace, TextureLoader } from 'three'
import { useLoader } from '@react-three/fiber'
import { CharacterSprite } from '../../components/characters/CharacterSprite'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import { useCharacterState } from '../../state/characterStore'
import type { ImageDimensions } from '../../types/scene.types'
import { DiceThrowAnimation } from './DiceThrowAnimation'
import { makeBoard } from './board'

const sheet='/assets/ludo/players.png'
useLoader.preload(TextureLoader,sheet)
const bakar={x:402,y:407,scale:.695}


// Crop only the foreground parts that extend past the original table mask.
function layers(image:HTMLImageElement) {
  function crop(x:number,y:number,w:number,h:number,clip?:string) {
    const canvas=document.createElement('canvas')
    canvas.width=w
    canvas.height=h
    const c=canvas.getContext('2d')!
    c.translate(-x,-y)
    if(clip) c.clip(new Path2D(clip))
    c.drawImage(image,0,0)
    const texture=new CanvasTexture(canvas)
    texture.colorSpace=SRGBColorSpace
    return texture
  }
  return {
    bakar:crop(0,0,600,620),
    ayesha:crop(650,0,550,615),
    elbows:crop(790,254,214,69,'M803 254 H999 L989 320 L960 322 L930 311 L917 282 H890 L878 310 L850 322 L810 308Z'),
    ahsan:crop(0,620,600,634),
    leftArm:crop(250,830,245,132,'M251 830 H492 L479 940 L457 950 L413 942 L350 956 L298 958 L260 945Z'),
    kiran:crop(650,620,560,634),
    rightArm:crop(755,837,192,125,'M762 837 H939 L932 943 L911 955 L866 948 L829 940 L784 948 L760 930Z'),
    board:makeBoard()
  }
}

function layer(characterName:string | undefined,texture:CanvasTexture,x:number,y:number,scale:number,order:number) {
  const width=texture.image.width*scale,height=texture.image.height*scale
  return <group userData={{characterName}} position={[x+width/2,-y-height/2,order/10]}>
    <CharacterSprite texture={texture} width={width} height={height} renderOrder={order}/>
  </group>
}

export function LudoScene({cast,dimensions}:{cast:Cast; dimensions:ImageDimensions}) {
  const {diceLoop,diceRevision}=useCharacterState()
  const atlas=useArtworkTexture(sheet)
  const art=useMemo(()=>layers(atlas.image),[atlas])
  useEffect(()=>()=>Object.values(art).forEach(t=>t.dispose()),[art])
  return <group name="ludo" position={[-dimensions.width/2,dimensions.height/2,0]}>
    {([['ahsan',396,864],['bakar',639,823],['ayesha',925,817],['kiran',1180,864]] as const).map(([owner,x,y])=>cast.has(owner) &&
      <mesh key={x} position={[x,-y,.4]} scale={[79,8,1]} renderOrder={4}>
        <circleGeometry args={[1,32]}/>
        <meshBasicMaterial color="#29130c" transparent opacity={.4} depthWrite={false}/>
      </mesh>)}
    {cast.has('ayesha') && layer('ayesha',art.ayesha,758,416,.67,10)}
    {cast.has('ayesha') && layer('ayesha',art.elbows,758+140*.67,416+254*.67,.67,30)}
    {cast.has('ahsan') && layer('ahsan',art.ahsan,142,393,.77,15)}
    {cast.has('ahsan') && layer('ahsan',art.leftArm,142+250*.77,393+210*.77,.77,30)}
    {cast.has('kiran') && layer('kiran',art.kiran,998,393,.77,15)}
    {cast.has('kiran') && layer('kiran',art.rightArm,998+105*.77,393+217*.77,.77,30)}
    {layer(undefined,art.board,590,596,1/3,31)}
    <DiceThrowAnimation cast={cast} key={diceRevision} loop={diceLoop}
      player={art.bakar} {...bakar}/>
  </group>
}
