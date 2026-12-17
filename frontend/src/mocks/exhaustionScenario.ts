import type { CharacterName, CharacterVisualState } from '../types/character.types'
export interface MockCharacterStatus {
  id: CharacterName; health: number; hunger: number; thirst: number; morale: number; visualState: CharacterVisualState
}
/** Fictional preview values only. Rendering never derives thresholds or survival rules. */
export const exhaustionScenario = {
  scene: 'DEHYDRATED_EXHAUSTED',
  characters: [
    { id: 'ahsan', health: 45, hunger: 85, thirst: 90, morale: 25, visualState: 'DEHYDRATED_EXHAUSTED' },
    { id: 'bakar', health: 35, hunger: 90, thirst: 95, morale: 20, visualState: 'DEHYDRATED_EXHAUSTED' },
    { id: 'ayesha', health: 40, hunger: 80, thirst: 90, morale: 15, visualState: 'DEHYDRATED_EXHAUSTED' },
    { id: 'kiran', health: 50, hunger: 85, thirst: 85, morale: 30, visualState: 'DEHYDRATED_EXHAUSTED' },
  ],
} satisfies { scene: CharacterVisualState; characters: MockCharacterStatus[] }
