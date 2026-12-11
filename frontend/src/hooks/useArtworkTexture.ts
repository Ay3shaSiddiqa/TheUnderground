import { useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { LinearFilter, SRGBColorSpace, TextureLoader } from 'three'
/** useLoader owns the shared, finite asset cache; sprites must not dispose shared maps. */
export function useArtworkTexture(url: string) {
  const texture = useLoader(TextureLoader, url)
  return useMemo(() => {
    texture.colorSpace = SRGBColorSpace
    texture.generateMipmaps = false
    texture.minFilter = LinearFilter
    texture.magFilter = LinearFilter
    texture.needsUpdate = true
    return texture
  }, [texture])
}
