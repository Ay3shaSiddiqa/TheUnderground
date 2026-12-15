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
export function BunkerScene() {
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
    <Suspense fallback={null}><BunkerItems /></Suspense>
    <Suspense fallback={null}>
      <BunkerCharacters dimensions={artwork.dimensions} />
      <BunkerFlies dimensions={artwork.dimensions} />
    </Suspense>
  </group>
}
