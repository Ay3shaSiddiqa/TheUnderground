import type { Group, MeshStandardMaterial } from 'three'
export function createJuniper(): {
  building: Group
  lights: [number, number, number][]
  material: MeshStandardMaterial
  blocks: { room: string; x: number; z: number; w: number; d: number }[]
}
