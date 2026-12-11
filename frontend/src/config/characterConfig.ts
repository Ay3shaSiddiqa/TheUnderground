import type { CharacterDefinition } from '../types/character.types'
import { bunkerAnchors } from '../scenes/bunker/bunkerAnchors'
export const characters: readonly CharacterDefinition[] = [
  { id: 'character-1', label: 'Character 1', assets: { idle_sitting: '/assets/characters/character-1/idle-sitting.png' }, seat: bunkerAnchors.frontLeftStool, pivot: { u: .26, v: .64 }, height: .50, offset: { u: 0, v: 0 }, depth: 'front' },
  { id: 'character-2', label: 'Character 2', assets: { idle_sitting: '/assets/characters/character-2/idle-sitting.png' }, seat: bunkerAnchors.rearLeftStool, pivot: { u: .52, v: .62 }, height: .50, offset: { u: 0, v: -.002 }, depth: 'rear', contactShadows: [{ u: .377, v: .822 }, { u: .412, v: .822 }] },
  { id: 'character-3', label: 'Character 3', assets: { idle_sitting: '/assets/characters/character-3/idle-sitting.png' }, seat: bunkerAnchors.rearRightStool, pivot: { u: .54, v: .64 }, height: .48, offset: { u: 0, v: .106 }, depth: 'rear', lowerBody: { splitV: .57, heightScale: .68 } },
  { id: 'character-4', label: 'Character 4', assets: { idle_sitting: '/assets/characters/character-4/idle-sitting.png' }, seat: bunkerAnchors.frontRightStool, pivot: { u: .73, v: .64 }, height: .50, offset: { u: 0, v: 0 }, depth: 'front' },
]
