import type { ImageDimensions } from '../../types/scene.types'
import { imageToWorld } from '../../scenes/bunker/bunkerAnchors'
/** Canvas centers/widths normalized to the unchanged artwork. No furniture moves. */
export const bugSprayAnchors = {
  ahsan: { u: .79, v: .775, width: .31, aspect: 1.5 },
  ayesha: { u: .865, v: .735, width: .23, aspect: 1424/1105 },
  bakar: { u: .39, v: .671, width: .151, aspect: 2/3 },
  kiran: { u: .228, v: .689, width: .188, aspect: 2/3 },
  cockroach: { u: .565, v: .895, width: .12, aspect: 1.78 },
  // Measured nozzle opening in Ahsan's 1536x1024 sprite, top-left coordinates.
  nozzleUV: { u: 127/1536, v: 562/1024 },
  cockroachBodyUV: { u: .48, v: .60 },
} as const
export function spritePoint(name: 'ahsan'|'cockroach', uv: {u:number;v:number}, dimensions: ImageDimensions): [number,number,number] {
  const sprite=bugSprayAnchors[name]
  const height=sprite.width*dimensions.width/sprite.aspect
  return imageToWorld({u:sprite.u+(uv.u-.5)*sprite.width,v:sprite.v+(uv.v-.5)*height/dimensions.height},dimensions,5.5) as [number,number,number]
}
