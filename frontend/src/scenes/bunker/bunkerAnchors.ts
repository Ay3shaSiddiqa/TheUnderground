import type { ImageAnchor, ImageDimensions, WorldPosition } from '../../types/scene.types.ts'
/** Normalized reference positions; seats are seat centers, not character foot origins. */
export const bunkerAnchors = {
  frontLeftStool: { u: 0.19581, v: 0.75027 },
  rearLeftStool: { u: 0.39042, v: 0.64081 },
  rearRightStool: { u: 0.54731, v: 0.64081 },
  frontRightStool: { u: 0.74731, v: 0.75345 },
  floor: { u: 0.5, v: 0.91 },
  table: { u: 0.46766, v: 0.711 },
  tabletopLeft: { u: 0.35, v: 0.696 },
  tabletopRight: { u: 0.59, v: 0.696 },
  cabinet: { u: 0.789, v: 0.54 },
  cabinetUpperShelf: { u: 0.789, v: 0.4548 },
  cabinetLowerShelf: { u: 0.789, v: 0.5728 },
  leftWall: { u: 0.08, v: 0.47 },
  rightWall: { u: 0.95, v: 0.47 },
} as const satisfies Record<string, ImageAnchor>
/** Provisional seat assignment only. No visible characters are created. */
export const characterSeats = {
  'character-1': 'frontLeftStool', 'character-2': 'rearLeftStool', 'character-3': 'rearRightStool', 'character-4': 'frontRightStool',
} as const satisfies Record<string, keyof typeof bunkerAnchors>
/** 1 world unit = 1 native image pixel. Positive z is toward the fixed camera. */
export function imageToWorld(anchor: ImageAnchor, image: ImageDimensions, z = 0): WorldPosition {
  return [(anchor.u - 0.5) * image.width, (0.5 - anchor.v) * image.height, z]
}
export function worldToImage([x, y]: WorldPosition, image: ImageDimensions): ImageAnchor {
  return { u: x / image.width + 0.5, v: 0.5 - y / image.height }
}
/** For children of a layer group, use z=0; the parent already provides its depth. */
