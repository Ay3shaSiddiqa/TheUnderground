import type { ImageAnchor } from './scene.types'
export type CharacterId = 'character-1' | 'character-2' | 'character-3' | 'character-4'
export type CharacterAnimationState = 'idle_sitting'
export type CharacterVisualState = 'IDLE_SITTING' | 'DEHYDRATED_EXHAUSTED'
export type CharacterName = 'ahsan' | 'bakar' | 'ayesha' | 'kiran'
export interface CharacterDefinition {
  id: CharacterId
  name: CharacterName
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
  injured: { asset: string; feet: ImageAnchor; height: number }
  sick: { asset: string; feet: ImageAnchor; height: number }
  exhausted: {
    asset: string
    pivot: ImageAnchor
    /** Draw this pose behind the existing table mask without moving its seat anchor. */
    occludedByTable?: boolean
    /** Mouth and forehead locations on the transparent sprite, top-left UV origin. */
    mouth: ImageAnchor
    forehead: ImageAnchor
    /** Foreground region over the table, used only by Ayesha's resting head/arms. */
    foreground?: { u0: number; v0: number; u1: number; v1: number }
  }
}
