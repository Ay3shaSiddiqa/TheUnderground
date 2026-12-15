import type { ItemId, NotebookSnapshot } from '../../notebook/model.ts'
import type { BunkerVisualState } from '../../types/scene.types.ts'
import { isTreatment } from '../../animations/medkit/treatments.ts'

// Rations are debited on day confirmation. A selection alone doesn't consume stock.
export function storedProps(
  { inventory, expedition }: Pick<NotebookSnapshot, 'inventory' | 'expedition'>,
  scene: BunkerVisualState,
) {
  function count(id: ItemId) {
    const taken = expedition.pending && expedition.equipment.includes(id) ? 1 : 0
    return Math.max(0, Math.floor(inventory[id] ?? 0) - taken)
  }
  return {
    cans: Math.min(2, count(1)),
    bottles: Math.min(2, count(2)),
    medkit: count(3) > 0 && !isTreatment(scene),
    mask: count(4) > 0,
    axe: count(6) > 0,
    radio: count(7) > 0 && scene !== 'USING_RADIO',
    map: count(8) > 0 && scene !== 'USING_MAP',
    spray: count(11) > 0 && scene !== 'BUG_SPRAY',
    flashlight: count(12) > 0,
    handbook: count(14) > 0,
  }
}
