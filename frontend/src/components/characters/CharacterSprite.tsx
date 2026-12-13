import { useEffect, useMemo } from 'react'
import { PlaneGeometry } from 'three'
import type { Texture } from 'three'
/** A source UV rectangle: top-left origin. This separates visible arms without editing pixels. */
export interface SpriteSection { u0: number; v0: number; u1: number; v1: number }
const full = { u0: 0, v0: 0, u1: 1, v1: 1 }
export function CharacterSprite({ texture, width, height, section = full, renderOrder, heightScale = 1, alphaTest = .12 }: {
  texture: Texture; width: number; height: number; section?: SpriteSection; renderOrder: number; heightScale?: number; alphaTest?: number
}) {
  const { u0,v0,u1,v1 } = section
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(width * (u1-u0), height * (v1-v0) * heightScale)
    const uv = g.attributes.uv
    for (let i=0; i<uv.count; i++) uv.setXY(i, u0+uv.getX(i)*(u1-u0), 1-v1+uv.getY(i)*(v1-v0))
    return g
  }, [width,height,u0,v0,u1,v1,heightScale])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} position={[width*((u0+u1)/2-.5), height*(.5-v0) - height*(v1-v0)*heightScale/2, 0]} renderOrder={renderOrder}>
    <meshBasicMaterial map={texture} transparent alphaTest={alphaTest} depthWrite={false} toneMapped={false} />
  </mesh>
}
