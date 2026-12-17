import { useEffect, useRef, useState } from 'react'
import type { BunkerVisualState } from '../../types/scene.types'
import type { ThreeEvent } from '@react-three/fiber'
import { Mesh, MeshBasicMaterial, type Intersection, type Object3D } from 'three'
import { useNotebook, notebookStore } from '../../notebook/runtime'
import { ITEM_NAMES, type ItemId, eligible, SURVIVOR_IDS, type SurvivorId } from '../../notebook/model'
import { useBunkerCast } from '../../scenes/bunker/useBunkerCast'
import { isTreatment } from '../../animations/medkit/treatments'
import './characterHover.css'

// Three raycasts against rectangular planes, including the empty space around each pose.
// Sample the original UV so cut-out arms and the foreground table mask work as drawn.
function visibleCharacter(hits: Intersection[], sample: CanvasRenderingContext2D) {
  for (const { object, uv } of [...hits].sort((a, b) => b.object.renderOrder - a.object.renderOrder)) {
    if (!uv || !(object instanceof Mesh) || !(object.material instanceof MeshBasicMaterial)) continue
    const image = object.material.map?.image
    if (!(image instanceof HTMLImageElement || image instanceof HTMLCanvasElement)) continue
    let owner: Object3D | null = object
    let id: SurvivorId | undefined
    while (owner && owner.visible) {
      id ??= owner.userData.characterName ?? owner.userData.characterAt?.(uv.x, 1 - uv.y)
      owner = owner.parent
    }
    if (owner) continue
    // An opaque prop in front blocks any survivor behind it.
    if (!object.material.transparent) return
    const x = Math.floor(uv.x * image.width)
    const y = Math.floor((1 - uv.y) * image.height)
    sample.clearRect(0, 0, 1, 1)
    sample.drawImage(image, x, y, 1, 1, 0, 0, 1, 1)
    if (sample.getImageData(0, 0, 1, 1).data[3] / 255 >= Math.max(0.1, object.material.alphaTest))
      return id && SURVIVOR_IDS.includes(id)
        ? id
        : (object.userData.supplyAt?.(uv.x, 1 - uv.y) as ItemId | undefined)
  }
}

// Upper-body positions as percentages of the contained bunker artwork.
// These stay fixed even when a character breathes or reaches across the table.
type Seats = Record<SurvivorId, [number, number]>
const sitting: Seats = { ahsan: [24, 58], bakar: [39, 49], ayesha: [55, 57], kiran: [71, 57] }
// The mirrored pair shares one sprite on the right stool. Place each label
// at its own chest, independently of the two observers at the table.
const treatment: Seats = { ahsan: [76, 61], bakar: [39, 59], ayesha: [89, 67], kiran: [22, 60] }
const positions: Record<BunkerVisualState, Seats> = {
  IDLE_SITTING: sitting,
  DEHYDRATED_EXHAUSTED: { ahsan: [24, 62], bakar: [39, 57], ayesha: [55, 61], kiran: [71, 62] },
  USING_RADIO: { kiran: [24, 55], bakar: [40, 55], ahsan: [56, 55], ayesha: [72, 55] },
  USING_MAP: { ayesha: [24, 57], kiran: [39, 55], bakar: [54, 55], ahsan: [68, 57] },
  ARM_WRESTLING: sitting,
  PLAYING_CARDS: sitting,
  PLAYING_BOARD_GAMES: sitting,
  RAT_CATCHER: { ayesha: [24, 69], bakar: [39, 57], ahsan: [55, 57], kiran: [72, 69] },
  BUG_SPRAY: { kiran: [23, 56], bakar: [39, 55], ahsan: [76, 71], ayesha: [87, 69] },
  MEDKIT_AHSAN: treatment,
  MEDKIT_AYESHA: { ...treatment, ayesha: [76, 60], ahsan: [90, 66] },
  MEDKIT_BAKAR: { ...treatment, ayesha: [40, 60], bakar: [75, 58], ahsan: [90, 66] },
  MEDKIT_KIRAN: { ...treatment, ahsan: [38, 61], bakar: [54.5, 59], kiran: [76, 60] },
}

export function useCharacterHover() {
  const { open, inventory, damaged } = useNotebook()
  const [supply, setSupply] = useState<{ id: ItemId; x: number; y: number }>()
  const { survivors, characters, scene } = useBunkerCast()
  const [hover, setHover] = useState<{ id: SurvivorId; scene: BunkerVisualState }>()
  useEffect(() => {
    setHover(undefined)
    setSupply(undefined)
  }, [open, scene])
  const pixel = useRef<CanvasRenderingContext2D | null>(null)
  const survivor = survivors.find((s) => s.id === hover?.id && eligible(s))
  const exhausted =
    scene === 'DEHYDRATED_EXHAUSTED' &&
    characters.some((c) => c.id === survivor?.id && c.visualState === scene)
  const conditions =
    survivor &&
    [
      survivor.daysWithoutFood >= 5 ? 'Starving' : survivor.hungry && 'Hungry',
      survivor.morale < 35 && 'Low spirits',
      survivor.tired && 'Tired',
      exhausted || survivor.daysWithoutWater >= 4 ? 'Dehydrated' : survivor.dehydrated && 'Thirsty',
      survivor.sick && 'Sick',
      survivor.injured && 'Injured',
      (survivor.exhausted || exhausted) && 'Exhausted',
    ].filter(Boolean)
  const clear = () => {
    setHover(undefined)
    setSupply(undefined)
  }
  function move(event: ThreeEvent<PointerEvent>) {
    if (open || event.pointerType === 'touch') return
    event.stopPropagation()
    if (!pixel.current) {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 1
      pixel.current = canvas.getContext('2d', { willReadFrequently: true })
    }
    const id = pixel.current && visibleCharacter(event.intersections, pixel.current)
    if (!id) return clear()
    if (typeof id === 'number') {
      setHover(undefined)
      setSupply({ id, x: event.clientX, y: event.clientY })
      return
    }
    setSupply(undefined)
    if (hover?.id !== id || hover.scene !== scene) setHover({ id, scene })
  }
  const position = survivor && positions[scene][survivor.id]
  return {
    handlers: open
      ? {}
      : {
          onPointerMove: move,
          onPointerOut: clear,
          onClick: () => {
            if (survivor || supply) {
              notebookStore.section(survivor || (supply && supply.id <= 3) ? 'rations' : 'expedition')
              notebookStore.open()
              clear()
            }
          },
        },
    tooltip: (
      <div className="condition-layer">
        {!open && supply && (
          <span
            className="character-condition"
            style={{
              position: 'fixed',
              left: Math.min(window.innerWidth - 200, supply.x),
              top: supply.y - 10,
            }}
          >
            {ITEM_NAMES[supply.id]} ×{inventory[supply.id]} {damaged?.includes(supply.id) && '· Damaged'}
          </span>
        )}
        {!open && hover?.scene === scene && position && conditions ? (
          <div
            role="tooltip"
            className="character-condition"
            data-treatment={isTreatment(scene) || undefined}
            style={{ left: `min(${position[0]}%, calc(100% - 4em))`, top: position[1] + '%' }}
          >
            <strong>{survivor.name}</strong>
            {conditions.map((condition) => (
              <span key={String(condition)}>{condition}</span>
            ))}
          </div>
        ) : null}
      </div>
    ),
  }
}
