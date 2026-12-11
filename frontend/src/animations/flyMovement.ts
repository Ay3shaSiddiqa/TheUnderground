/** Image-space y grows down. Six fixed points across three vertical levels. */
export const FLY_WAYPOINTS = [
  { u: -1, v: 0 }, { u: -.5, v: -1 }, { u: -.5, v: 1 },
  { u: .5, v: -1 }, { u: .5, v: 1 }, { u: 1, v: 0 },
] as const
export function flyWaypointIndex(elapsedSeconds: number, phaseOffset = 0) {
  return ((Math.floor(elapsedSeconds + phaseOffset) % 6) + 6) % 6
}

export type FlyWaypointOrder = readonly [number, number, number, number, number, number]
/** Different traversals of the same invisible dots, each visiting all six once. */
export const FLY_SEQUENCES = {
  'fly-1': [0, 1, 2, 3, 4, 5],
  'fly-2': [3, 0, 4, 1, 5, 2],
} as const satisfies Record<string, FlyWaypointOrder>
