export const treatments = {
  MEDKIT_AHSAN: 'Ahsan',
  MEDKIT_AYESHA: 'Ayesha',
  MEDKIT_BAKAR: 'Bakar',
  MEDKIT_KIRAN: 'Kiran',
} as const
export type Treatment = keyof typeof treatments
export function isTreatment(scene: string): scene is Treatment {
  return Object.hasOwn(treatments, scene)
}
