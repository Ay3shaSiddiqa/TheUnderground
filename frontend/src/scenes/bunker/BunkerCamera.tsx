import { useLayoutEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { OrthographicCamera } from 'three'
import { useViewportFit } from '../../hooks/useViewportFit'
import { sceneConfig } from '../../config/sceneConfig'
import type { ImageDimensions } from '../../types/scene.types'
export function BunkerCamera({ dimensions }: { dimensions: ImageDimensions }) {
  const camera = useThree(s => s.camera)
  const size = useThree(s => s.size)
  const invalidate = useThree(s => s.invalidate)
  const fit = useViewportFit(dimensions, size)
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) throw new Error('Bunker requires an orthographic camera')
    // R3F must not replace our image-based frustum with its default viewport frustum.
    Object.assign(camera, fit, { manual: true, zoom: 1 })
    camera.position.set(0, 0, sceneConfig.cameraZ)
    camera.rotation.set(0, 0, 0)
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, fit, invalidate])
  return null
}
