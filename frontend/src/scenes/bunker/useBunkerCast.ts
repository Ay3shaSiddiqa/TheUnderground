import { useMemo } from 'react'
import { isTreatment, treatments } from '../../animations/medkit/treatments'
import { eligible, type SurvivorId } from '../../notebook/model'
import { useNotebook } from '../../notebook/service'
import { useCharacterState } from '../../state/characterStore'

export type Cast = ReadonlySet<SurvivorId>

export function useBunkerCast() {
  const { survivors } = useNotebook()
  const { characters, scene } = useCharacterState()
  const cast: Cast = useMemo(() => new Set(survivors.filter(eligible).map(s => s.id)), [survivors])
  const patientAbsent = isTreatment(scene) && !cast.has(treatments[scene].toLowerCase() as SurvivorId)
  return {
    survivors,
    characters,
    cast,
    scene: cast.size && !patientAbsent ? scene : ('IDLE_SITTING' as const),
  }
}
