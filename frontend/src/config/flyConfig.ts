import { FLY_SEQUENCES } from '../animations/flyMovement'
export const flies = [
  { id: 'fly-1', origin: { u: .334, v: .282 }, phaseOffset: 0, waypointOrder: FLY_SEQUENCES['fly-1'] },
  { id: 'fly-2', origin: { u: .619, v: .365 }, phaseOffset: .5, waypointOrder: FLY_SEQUENCES['fly-2'] },
] as const
export const flyConfig = {
  url: '/assets/creatures/fly.png',
  extent: { u: .043, v: .034 },
  // Sprite canvas includes transparent padding; the visible insect is ~23 source pixels.
  canvasWidth: .048,
}
