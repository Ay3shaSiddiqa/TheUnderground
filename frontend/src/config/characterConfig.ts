import type { CharacterDefinition } from '../types/character.types'
import { bunkerAnchors } from '../scenes/bunker/bunkerAnchors'
export const characters: readonly CharacterDefinition[] = [
  {
    id: 'character-1', name: 'ahsan', label: 'Ahsan',
    assets: { idle_sitting: '/assets/characters/character-1/idle-sitting.png' },
    seat: bunkerAnchors.frontLeftStool, pivot: { u: .26, v: .64 }, height: .50,
    offset: { u: -.009, v: 0 }, depth: 'front',
    contactShadows: [{ u: .224, v: .92 }],
    injured: { asset: '/assets/characters/ahsan/injured.webp', feet: { u: 0.195, v: 0.923 }, height: 0.474 },
    sick: { asset: '/assets/characters/ahsan/sick.webp', feet: { u: 0.214, v: 0.923 }, height: 0.477 },
    exhausted: {
      asset: '/assets/characters/ahsan/exhausted/base.png', pivot: { u: .26, v: .64 },
      occludedByTable: true,
      mouth: { u: .61, v: .419 }, forehead: { u: .64, v: .32 },
    },
  },
  {
    id: 'character-2', name: 'bakar', label: 'Bakar',
    assets: { idle_sitting: '/assets/characters/character-2/idle-sitting.png' },
    seat: bunkerAnchors.rearLeftStool, pivot: { u: .52, v: .62 }, height: .515,
    offset: { u: .004, v: .020 }, depth: 'rear',
    contactShadows: [{ u: .381, v: .85 }, { u: .416, v: .85 }],
    injured: { asset: '/assets/characters/bakar/injured.webp', feet: { u: 0.394, v: 0.851 }, height: 0.456 },
    sick: { asset: '/assets/characters/bakar/sick.webp', feet: { u: 0.394, v: 0.851 }, height: 0.424 },
    exhausted: {
      asset: '/assets/characters/bakar/exhausted/base.png', pivot: { u: .52, v: .62 },
      mouth: { u: .50, v: .20 }, forehead: { u: .43, v: .125 },
    },
  },
  {
    id: 'character-3', name: 'ayesha', label: 'Ayesha',
    assets: { idle_sitting: '/assets/characters/character-3/idle-sitting.png' },
    seat: bunkerAnchors.rearRightStool, pivot: { u: .54, v: .69 }, height: .393,
    offset: { u: 0, v: .106 }, depth: 'rear',
    contactShadows: [{ u: .527, v: .848 }, { u: .555, v: .848 }],
    injured: { asset: '/assets/characters/ayesha/injured.webp', feet: { u: 0.545, v: 0.85 }, height: 0.421 },
    sick: { asset: '/assets/characters/ayesha/sick.webp', feet: { u: 0.545, v: 0.85 }, height: 0.436 },
    exhausted: {
      asset: '/assets/characters/ayesha/exhausted/base.png', pivot: { u: .54, v: .69 },
      mouth: { u: .569, v: .346 }, forehead: { u: .51, v: .275 },
      foreground: { u0: .06, v0: .09, u1: .92, v1: .424 },
    },
  },
  {
    id: 'character-4', name: 'kiran', label: 'Kiran',
    assets: { idle_sitting: '/assets/characters/character-4/idle-sitting.png' },
    seat: bunkerAnchors.frontRightStool, pivot: { u: .73, v: .64 }, height: .50,
    offset: { u: .009, v: 0 }, depth: 'front',
    contactShadows: [{ u: .713, v: .924 }],
    injured: { asset: '/assets/characters/kiran/injured.webp', feet: { u: 0.749, v: 0.926 }, height: 0.468 },
    sick: { asset: '/assets/characters/kiran/sick.webp', feet: { u: 0.729, v: 0.926 }, height: 0.47 },
    exhausted: {
      asset: '/assets/characters/kiran/exhausted/base.png', pivot: { u: .73, v: .64 },
      occludedByTable: true,
      mouth: { u: .355, v: .357 }, forehead: { u: .31, v: .252 },
    },
  },
]
