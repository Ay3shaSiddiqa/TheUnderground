import type { CharacterDefinition } from '../types/character.types'
import { bunkerAnchors } from '../scenes/bunker/bunkerAnchors'
export const characters: readonly CharacterDefinition[] = [
  {
    id: 'character-1', name: 'ahsan', label: 'Ahsan',
    assets: { idle_sitting: '/assets/characters/character-1/idle-sitting.png' },
    seat: bunkerAnchors.frontLeftStool, pivot: { u: .26, v: .64 }, height: .50,
    offset: { u: 0, v: 0 }, depth: 'front',
    exhausted: {
      asset: '/assets/characters/ahsan/exhausted/base.png', pivot: { u: .26, v: .64 },
      occludedByTable: true,
      mouth: { u: .61, v: .419 }, forehead: { u: .64, v: .32 },
    },
  },
  {
    id: 'character-2', name: 'hamza', label: 'Hamza',
    assets: { idle_sitting: '/assets/characters/character-2/idle-sitting.png' },
    seat: bunkerAnchors.rearLeftStool, pivot: { u: .52, v: .62 }, height: .50,
    offset: { u: 0, v: -.002 }, depth: 'rear',
    contactShadows: [{ u: .377, v: .822 }, { u: .412, v: .822 }],
    exhausted: {
      asset: '/assets/characters/hamza/exhausted/base.png', pivot: { u: .52, v: .62 },
      mouth: { u: .50, v: .20 }, forehead: { u: .43, v: .125 },
    },
  },
  {
    id: 'character-3', name: 'riya', label: 'Riya',
    assets: { idle_sitting: '/assets/characters/character-3/idle-sitting.png' },
    seat: bunkerAnchors.rearRightStool, pivot: { u: .54, v: .64 }, height: .48,
    offset: { u: 0, v: .106 }, depth: 'rear', lowerBody: { splitV: .57, heightScale: .68 },
    exhausted: {
      asset: '/assets/characters/riya/exhausted/base.png', pivot: { u: .54, v: .64 },
      mouth: { u: .569, v: .346 }, forehead: { u: .51, v: .275 },
      foreground: { u0: .06, v0: .09, u1: .92, v1: .426 },
    },
  },
  {
    id: 'character-4', name: 'areeba', label: 'Areeba',
    assets: { idle_sitting: '/assets/characters/character-4/idle-sitting.png' },
    seat: bunkerAnchors.frontRightStool, pivot: { u: .73, v: .64 }, height: .50,
    offset: { u: 0, v: 0 }, depth: 'front',
    exhausted: {
      asset: '/assets/characters/areeba/exhausted/base.png', pivot: { u: .73, v: .64 },
      occludedByTable: true,
      mouth: { u: .355, v: .357 }, forehead: { u: .31, v: .252 },
    },
  },
]
