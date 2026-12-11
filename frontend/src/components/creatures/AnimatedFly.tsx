import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Texture } from 'three'
import type { FlyWaypointOrder } from '../../animations/flyMovement'
import { FLY_WAYPOINTS, flyWaypointIndex } from '../../animations/flyMovement'
import { flyConfig } from '../../config/flyConfig'
import { imageToWorld } from '../../scenes/bunker/bunkerAnchors'
import type { ImageAnchor, ImageDimensions } from '../../types/scene.types'
export function AnimatedFly({ id, origin, phaseOffset, waypointOrder, dimensions, texture }: {
  id: string; origin: ImageAnchor; phaseOffset: number; waypointOrder: FlyWaypointOrder; dimensions: ImageDimensions; texture: Texture
}) {
  const ref = useRef<Group>(null)
  const start = useRef<number | null>(null)
  const previousIndex = useRef(-1)
  useFrame(({ clock }) => {
    const now = clock.getElapsedTime()
    if (start.current === null) start.current = now
    const index = flyWaypointIndex(now-start.current, phaseOffset)
    if (!ref.current || previousIndex.current===index) return
    const waypointIndex = waypointOrder[index]
    const point = FLY_WAYPOINTS[waypointIndex]
    ref.current.position.set(...imageToWorld({ u: origin.u + point.u*flyConfig.extent.u, v: origin.v+point.v*flyConfig.extent.v }, dimensions, 6))
    ref.current.userData.waypointIndex=waypointIndex
    previousIndex.current=index
  })
  const width=flyConfig.canvasWidth*dimensions.width
  const image=texture.image as HTMLImageElement
  return <group ref={ref} name={id} position={imageToWorld(origin,dimensions,6)} userData={{ phaseOffset }}>
    <mesh renderOrder={60}>
      <planeGeometry args={[width,width*image.naturalHeight/image.naturalWidth]} />
      <meshBasicMaterial map={texture} transparent alphaTest={.12} depthWrite={false} toneMapped={false} />
    </mesh>
  </group>
}
