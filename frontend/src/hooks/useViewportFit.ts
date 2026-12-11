import { useMemo } from 'react'
import type { ImageDimensions } from '../types/scene.types'
/** Contain fit: preserve the complete image and expand the orthographic frustum. */
export function fitViewport(image: ImageDimensions, viewport: ImageDimensions) {
  const aspect = viewport.width / viewport.height
  const width = Math.max(image.width, image.height * aspect)
  const height = width / aspect
  return { left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2 }
}
export function useViewportFit(image: ImageDimensions, viewport: ImageDimensions) {
  return useMemo(() => fitViewport(image, viewport), [image.width, image.height, viewport.width, viewport.height])
}
