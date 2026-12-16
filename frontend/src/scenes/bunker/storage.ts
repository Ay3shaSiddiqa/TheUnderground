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
    rifle: count(5) > 0,
    board: count(9) > 0 && scene !== 'PLAYING_BOARD_GAMES',
    catcher: count(10) > 0 && scene !== 'RAT_CATCHER',
    suitcase: count(13) > 0,
    cards: count(15) > 0 && scene !== 'PLAYING_CARDS',
    axe: count(6) > 0,
    radio: count(7) > 0 && scene !== 'USING_RADIO',
    map: count(8) > 0 && scene !== 'USING_MAP',
    spray: count(11) > 0 && scene !== 'BUG_SPRAY',
    flashlight: count(12) > 0,
    handbook: count(14) > 0,
  }
}

// Center and hit area on the original 1670 × 941 illustration.
export const shelfSpots = [
  [1, 'cans', 1248, 407, 72, 52],
  [2, 'bottles', 1316, 399, 60, 66],
  [3, 'medkit', 1259, 506, 90, 79],
  [4, 'mask', 1349, 501, 80, 84],
  [5, 'rifle', 1027, 334, 110, 108],
  [6, 'axe', 112, 535, 70, 224],
  [7, 'radio', 169, 322, 115, 112],
  [8, 'map', 515, 310, 246, 175],
  [9, 'board', 1244, 599, 77, 62],
  [10, 'catcher', 1390, 395, 84, 76],
  [11, 'spray', 1412, 500, 38, 85],
  [12, 'flashlight', 265, 306, 51, 124],
  [13, 'suitcase', 170, 811, 145, 123],
  [14, 'handbook', 1320, 598, 72, 68],
  [15, 'cards', 311, 340, 52, 46],
] as const
