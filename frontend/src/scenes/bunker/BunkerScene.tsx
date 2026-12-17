import { useCampaign } from '../../notebook/runtime'
import { useArtworkTexture } from '../../hooks/useArtworkTexture'
import { useCharacterState } from '../../state/characterStore'
import { BunkerItems } from './BunkerItems'
import { Suspense, useEffect, useState } from 'react'
import { LinearFilter, SRGBColorSpace, TextureLoader } from 'three'
import type { Texture } from 'three'
import { sceneConfig } from '../../config/sceneConfig'
import { BunkerCamera } from './BunkerCamera'
import { BunkerBackground } from './BunkerBackground'
import { BunkerLayers, bunkerLayers } from './BunkerLayers'
import { BunkerCharacters } from './BunkerCharacters'
import { BunkerFlies } from './BunkerFlies'
import type { ImageDimensions } from '../../types/scene.types'
interface LoadedArtwork { texture: Texture; dimensions: ImageDimensions }
const floor = [[184,804],[553,851],[945,851],[1386,786],[1480,853]]
function Pest({rat, spot}: {rat: boolean; spot: number}) {
  const map = useArtworkTexture(rat ? '/assets/rat-catcher/rat.png' : '/assets/creatures/mutant-cockroach.png')
  const [x,y] = floor[spot]
  return <mesh name={rat ? 'resident-rat' : 'resident-roach'} position={[x-835,470.5-y,6]} renderOrder={60}>
    <planeGeometry args={rat ? [114,57] : [88,50]} />
    <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
  </mesh>
}
function Residents() {
  const {data} = useCampaign()
  const {scene} = useCharacterState()
  const [spot] = useState(() => Math.floor(Math.random()*floor.length))
  if (scene !== 'IDLE_SITTING') return null
  return <>
    {data?.rats && <Pest rat spot={spot} />}
    {data?.roaches && <Pest rat={false} spot={(spot+2)%floor.length} />}
  </>
}

export function BunkerScene() {
  const day = useCampaign().data?.day
  const [artwork, setArtwork] = useState<LoadedArtwork | null>(null)
  const [error, setError] = useState<Error | null>(null)
  useEffect(() => {
    let active = true
    const texture = new TextureLoader().load(sceneConfig.backgroundUrl, loaded => {
      if (!active) { loaded.dispose(); return }
      const image = loaded.image as HTMLImageElement
      loaded.colorSpace = SRGBColorSpace
      loaded.generateMipmaps = false
      loaded.minFilter = LinearFilter
      loaded.magFilter = LinearFilter
      loaded.needsUpdate = true
      setArtwork({ texture: loaded, dimensions: { width: image.naturalWidth, height: image.naturalHeight } })
    }, undefined, () => { if (active) setError(new Error('Unable to load approved bunker artwork')) })
    return () => { active = false; texture.dispose() }
  }, [])
  if (error) throw error
  if (!artwork) return null
  return <group name="bunker-environment">
    <BunkerCamera dimensions={artwork.dimensions} />
    <group name={bunkerLayers[0].name}>
      <BunkerBackground texture={artwork.texture} dimensions={artwork.dimensions} />
    </group>
    <BunkerLayers />
    <Suspense fallback={null}><Residents key={day} /></Suspense>
    <Suspense fallback={null}><BunkerItems /></Suspense>
    <Suspense fallback={null}>
      <BunkerCharacters dimensions={artwork.dimensions} />
      <BunkerFlies dimensions={artwork.dimensions} />
    </Suspense>
  </group>
}
