import type { ItemId, Survivor, SurvivorId } from './model'
import { ITEM_NAMES, statusFor } from './model'

export function ItemIcon({ id, size = 58 }: { id: ItemId; size?: number }) {
  const style = { width: size / 7.2 + 'cqw', height: size / 7.2 + 'cqw' }
  return (
    <img
      className="item-icon"
      style={style}
      draggable={false}
      src={`/assets/ui/journal/${id}.webp`}
      alt={ITEM_NAMES[id]}
    />
  )
}
const portraitSource: Record<SurvivorId, string> = {
  ahsan: 'character-1',
  bakar: 'character-2',
  ayesha: 'character-3',
  kiran: 'character-4',
}
export function Portrait({
  survivor,
  size = 'normal',
}: {
  survivor: Survivor
  size?: 'normal' | 'small'
}) {
  return (
    <span
      className={`nb-portrait nb-portrait-${survivor.id} nb-portrait-${size} ${survivor.alive ? '' : 'nb-dead'}`}
      role="img"
      aria-label={`${survivor.name}: ${statusFor(survivor)}`}
    >
      <img
        src={`/assets/characters/${portraitSource[survivor.id]}/idle-sitting.png`}
        alt=""
        draggable={false}
      />
    </span>
  )
}
