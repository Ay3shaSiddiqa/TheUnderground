export const treatments = {
  MEDKIT_AHSAN: 'Ahsan',
  MEDKIT_RIYA: 'Riya',
  MEDKIT_HAMZA: 'Hamza',
  MEDKIT_AREEBA: 'Areeba',
} as const
export type Treatment = keyof typeof treatments
export function isTreatment(scene: string): scene is Treatment {
  return Object.hasOwn(treatments, scene)
}
