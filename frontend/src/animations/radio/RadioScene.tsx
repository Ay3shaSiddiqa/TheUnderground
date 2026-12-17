import { radioFrame, stop } from '../../sound'
import { preview, useCampaign } from '../../notebook/runtime'
import type { Cast } from '../../scenes/bunker/useBunkerCast'
import { useClip, channels } from '../playback'
import { useLoader } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Group, MathUtils, PlaneGeometry, TextureLoader } from 'three'
import { CharacterSprite } from '../../components/characters/CharacterSprite'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'

const assets = ['areeba','hamza','hamza-arms','ahsan','ahsan-arms','riya','riya-hands','case','needle','grip'] as const
type Asset = typeof assets[number]
const url = (name: Asset) => '/assets/radio/' + name + '.png'
assets.forEach(name => useLoader.preload(TextureLoader, url(name)))

// Positions are top left in the native bunker artwork, with one scale per pose.
function Sprite({ name, x, y, scale, order }: {
  name: Asset; x: number; y: number; scale: number; order: number
}) {
  const texture = useArtworkTexture(url(name))
  const width = texture.image.naturalWidth * scale
  const height = texture.image.naturalHeight * scale
  return <group userData={{characterName:name.split('-')[0]}} name={'radio-' + name} position={[x + width/2, -y - height/2, order/10]}>
    <CharacterSprite texture={texture} width={width} height={height} renderOrder={order}/>
  </group>
}

const areeba = { x: 228, y: 383, scale: .77 }
const hamza = { x: 558, y: 396, scale: .70 }
const ahsan = { x: 808, y: 410, scale: .625 }
const riya = { x: 1027, y: 380, scale: .76 }
const dialX = areeba.x + (531 - 80) * areeba.scale
const dialY = areeba.y + 300 * areeba.scale
const radio = { x: dialX - 231 * .389, y: dialY - 394 * .389, scale: .389 }

const tuning=channels('Find station',4.25,{
  turn:[[0,0],[.96,1],[1.25,1],[1.58,.69],[1.92,.76],[2.77,-1],[3.05,-1],[3.39,-.56],[3.58,-.67],[4.18,0],[4.25,0]]
})

function Tuning({hand}:{hand:boolean}) {
  const texture = useArtworkTexture(url('grip'))
  const needle = useRef<Group>(null)
  const rig = useMemo(() => {
    // Fingers and dial are inked together. Rotate them rigidly about the spindle,
    // feathering the rotation through the wrist to a fixed cuff.
    const geometry = new PlaneGeometry(280,110,56,12)
    geometry.translate(140-231,60-55,0)
    const position = geometry.attributes.position
    const rest = position.array.slice()
    const weights = Array.from({length:position.count}, (_,i) =>
      MathUtils.smoothstep(position.getX(i), -148, -52))
    return { geometry, position, rest, weights }
  },[])
  useEffect(() => () => rig.geometry.dispose(),[rig])
  const {data} = useCampaign()
  const incident = data?.events.filter(e => e.choice >= 0 && e.actions[0].animation === 'TUNING_RADIO').at(-1)
  const signal = preview || (incident?.choice === 0 && [14,27,35].includes(incident.id))
  const previousTurn = useRef(0)
  useEffect(() => () => {
    stop('static',.04)
    stop('tune',.04)
    stop('chatter',.04)
  }, [])
  useClip(tuning,{loop:preview,sample:({turn},time)=>{
    radioFrame(time, turn !== previousTurn.current, signal)
    previousTurn.current = turn
    const { position, rest, weights } = rig
    for (let i = 0; i < position.count; i++) {
      if (!weights[i]) continue
      const angle = .135 * turn * weights[i]
      const c = Math.cos(angle), s = Math.sin(angle)
      const x = rest[i*3], y = rest[i*3+1]
      position.setXY(i, c*x - s*y, s*x + c*y)
    }
    position.needsUpdate = true
    if (needle.current) needle.current.position.x = -turn * 6
  }})
  return <>
    <group ref={needle} name="radio-frequency">
      <Sprite name="needle" x={radio.x + 321*radio.scale} y={radio.y + 247*radio.scale} scale={radio.scale} order={36}/>
    </group>
    {hand && <mesh userData={{characterName:'areeba'}} name="radio-tuning-hand" geometry={rig.geometry} position={[dialX,-dialY,4]} scale={areeba.scale} renderOrder={40}>
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} alphaTest={.1}/>
    </mesh>}
  </>
}

export function RadioScene({cast}:{cast:Cast}) {
  return <group name="radio-event" position={[-835,470.5,0]}>
    {([['areeba',374,841,70],['hamza',677,809,87],['ahsan',927,809,86],['riya',1153,836,66],[null,589,648,98]] as const).map(([owner,x,y,r]) => (!owner || cast.has(owner)) &&
      <mesh key={x} position={[x,-y,1]} scale={[r,5,1]} renderOrder={y===648 ? 32 : 5}>
        <circleGeometry args={[1,32]}/>
        <meshBasicMaterial color="#291b13" opacity={.38} transparent depthWrite={false} toneMapped={false}/>
      </mesh>)}
    {cast.has('hamza') && <Sprite name="hamza" {...hamza} order={10}/>}
    {cast.has('ahsan') && <Sprite name="ahsan" {...ahsan} order={10}/>}
    {cast.has('areeba') && <Sprite name="areeba" {...areeba} order={15}/>}
    {cast.has('riya') && <Sprite name="riya" {...riya} order={15}/>}
    {cast.has('hamza') && <Sprite name="hamza-arms" {...hamza} order={30}/>}
    {cast.has('ahsan') && <Sprite name="ahsan-arms" {...ahsan} order={30}/>}
    {cast.has('riya') && <Sprite name="riya-hands" {...riya} order={31}/>}
    <Sprite name="case" {...radio} order={35}/>
    <Tuning hand={cast.has('areeba')}/>
  </group>
}
