import type { ExhaustionAnimationConfig } from './exhaustionConfig'
export function smoothStep(low: number, high: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)))
  return t * t * (3 - 2 * t)
}
/** Inhale, short peak, slow exhale, exhausted pause. Pure and baseline-relative. */
export function breathingCycle(seconds: number, config: ExhaustionAnimationConfig) {
  const cycles = Math.max(0, seconds + config.phaseOffset) / config.duration
  const phase = cycles % 1
  // One longer, stronger inhale every sixth breath, still continuous at boundaries.
  const isDeep = Math.floor(cycles) % 6 === 4
  const extension = isDeep ? .05 : 0
  const breath = smoothStep(0, .36, phase) * (1 - smoothStep(.47+extension, .82+extension, phase))
  const mouth = smoothStep(.12, .39, phase) * (1 - smoothStep(.50+extension, .86+extension, phase))
  const deep = isDeep ? 1.28 : 1
  return { breath: breath * deep, mouth: mouth * deep, phase }
}
