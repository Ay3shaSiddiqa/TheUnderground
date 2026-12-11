import type { ImageAnchor } from './scene.types'
export type CharacterId = 'character-1' | 'character-2' | 'character-3' | 'character-4'
export type CharacterAnimationState = 'idle_sitting'
export interface CharacterDefinition {
  id: CharacterId
  label: string
  assets: Record<CharacterAnimationState, string>
  seat: ImageAnchor
  /** Anchor within the full source sprite canvas. */
  pivot: ImageAnchor
  height: number
  offset: ImageAnchor
  depth: 'rear' | 'front'
  contactShadows?: readonly ImageAnchor[]
  lowerBody?: { splitV: number; heightScale: number }
}
