export const bunkerLayers = [
  { order: 0, name: 'layer-00-original-bunker-background' },
  { order: 10, name: 'layer-10-rear-character-bodies' },
  { order: 20, name: 'layer-20-original-table-occlusion' },
  { order: 30, name: 'layer-30-rear-character-foreground-arms' },
  { order: 40, name: 'layer-40-foreground-characters' },
  { order: 50, name: 'layer-50-reserved-character-contact-shadows' },
  { order: 60, name: 'layer-60-animated-flies' },
  { order: 70, name: 'layer-70-reserved-future-effects' },
] as const
/** Active layers live in BunkerCharacters and BunkerFlies; keep effects empty. */
export function BunkerLayers() {
  return <group name="layer-70-reserved-future-effects" position={[0,0,7]} renderOrder={70} />
}
