import { useCharacterHover } from '../characters/CharacterHover'
import { Canvas } from '@react-three/fiber'
import { NoToneMapping, SRGBColorSpace } from 'three'
import { sceneConfig } from '../../config/sceneConfig'
import { BunkerScene } from '../../scenes/bunker/BunkerScene'
export function GameCanvas() {
  const { handlers, tooltip } = useCharacterHover()
  return (
    <>
      <Canvas
        orthographic
        frameloop={sceneConfig.frameLoop}
        dpr={[1, navigator.hardwareConcurrency <= 4 ? 1.25 : 1.75]}
        camera={{
          position: [0, 0, sceneConfig.cameraZ],
          near: sceneConfig.near,
          far: sceneConfig.far,
          zoom: 1,
        }}
        gl={{
          alpha: false,
          antialias: false,
          powerPreference: 'low-power',
          toneMapping: NoToneMapping,
          outputColorSpace: SRGBColorSpace,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(sceneConfig.letterboxColor, 1)
        }}
        style={{ width: '100%', height: '100%' }}
      >
        <group {...handlers}>
          <BunkerScene />
        </group>
      </Canvas>
      {tooltip}
    </>
  )
}
