import { useFrame } from '@react-three/fiber'
import { characterStore, exhaustionPlayback } from '../../state/characterStore'
/** A single pausable character clock. Never touches R3F's clock or the fly timeline. */
export function CharacterAnimationController() {
  useFrame((_, delta) => {
    if (!characterStore.getSnapshot().paused) exhaustionPlayback.seconds += Math.min(delta, .1)
  }, -1)
  return null
}
