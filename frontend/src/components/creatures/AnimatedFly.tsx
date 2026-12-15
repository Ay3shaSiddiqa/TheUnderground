import { useRef, useMemo } from 'react'
import { AnimationClip, InterpolateDiscrete, VectorKeyframeTrack } from 'three'
import { useClip } from '../../animations/playback'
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
  const clip=useMemo(()=>{
    const points=waypointOrder.flatMap(index=>{
      const point=FLY_WAYPOINTS[index]
      return imageToWorld({u:origin.u+point.u*flyConfig.extent.u,v:origin.v+point.v*flyConfig.extent.v},dimensions,6)
    })
    return new AnimationClip(id,6,[new VectorKeyframeTrack('.position',[0,1,2,3,4,5],points,InterpolateDiscrete)])
  },[id,origin,dimensions,waypointOrder])
  useClip(clip,{root:ref,independent:true,offset:phaseOffset,sample:(_,time)=>{
    ref.current!.userData.waypointIndex=waypointOrder[flyWaypointIndex(time)]
  }})
  const width=flyConfig.canvasWidth*dimensions.width
  const image=texture.image as HTMLImageElement
  return <group ref={ref} name={id} position={imageToWorld(origin,dimensions,6)} userData={{ phaseOffset }}>
    <mesh renderOrder={60}>
      <planeGeometry args={[width,width*image.naturalHeight/image.naturalWidth]} />
      <meshBasicMaterial map={texture} transparent alphaTest={.12} depthWrite={false} toneMapped={false} />
    </mesh>
  </group>
}
