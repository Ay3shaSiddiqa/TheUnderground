import type { CharacterName } from '../../types/character.types'
export type ExhaustionAnimationConfig = {
  duration: number
  phaseOffset: number
  shoulderIntensity: number
  chestIntensity: number
  headIntensity: number
  gaspIntensity: number
}
/** Intensities are fractions of sprite height (one world unit is one artwork pixel). */
export const exhaustionConfig = {
  ahsan: { duration: 1.8, phaseOffset: 0, shoulderIntensity: .012, chestIntensity: .018, headIntensity: .008, gaspIntensity: .7 },
  bakar: { duration: 1.5, phaseOffset: .4, shoulderIntensity: .018, chestIntensity: .025, headIntensity: .012, gaspIntensity: 1 },
  ayesha: { duration: 2.2, phaseOffset: .9, shoulderIntensity: .007, chestIntensity: .010, headIntensity: .004, gaspIntensity: .4 },
  kiran: { duration: 1.9, phaseOffset: .6, shoulderIntensity: .014, chestIntensity: .020, headIntensity: .009, gaspIntensity: .8 },
} satisfies Record<CharacterName, ExhaustionAnimationConfig>
