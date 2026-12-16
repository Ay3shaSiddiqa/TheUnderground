type Mixer = { master: number; effects: number; ambient: number; music: number; mute: boolean }
export const mixer: Mixer = { master: 0.55, effects: 0.65, ambient: 0.36, music: 0.42, mute: false }
try {
  Object.assign(mixer, JSON.parse(localStorage.getItem('underground.mix') || '{}'))
} catch {}
const voices = new Set<AudioScheduledSourceNode>()
function start(src: AudioScheduledSourceNode, when: number) {
  voices.add(src)
  src.onended = () => {
    voices.delete(src)
    src.disconnect()
  }
  src.start(when)
}
let ctx: AudioContext | undefined
let master: GainNode, bed: GainNode, fx: GainNode, music: GainNode
let phase = '',
  ambientTimer = 0
export function mix() {
  if (!ctx) return
  for (const [node, v] of [
    [master, mixer.mute ? 0 : mixer.master],
    [bed, mixer.ambient],
    [fx, mixer.effects],
    [music, mixer.music],
  ] as const)
    node.gain.setTargetAtTime(v, ctx.currentTime, 0.05)
  try {
    localStorage.setItem('underground.mix', JSON.stringify(mixer))
  } catch {}
}
export function unlock() {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.connect(ctx.destination)
    bed = ctx.createGain()
    fx = ctx.createGain()
    music = ctx.createGain()
    for (const n of [bed, fx, music]) n.connect(master)
    mix()
    ambience(phase, true)
  }
  if (ctx.state === 'suspended') void ctx.resume()
}
function play(
  bus: GainNode,
  hz: number,
  end: number,
  duration: number,
  level: number,
  noise = false,
  delay = 0,
) {
  if (!ctx) return
  const t = ctx.currentTime + delay,
    g = ctx.createGain()
  g.connect(bus)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(level, t + Math.min(0.05, duration / 4))
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  if (noise) {
    const src = ctx.createBufferSource(),
      b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate)
    const samples = b.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = hz
    filter.frequency.exponentialRampToValueAtTime(end, t + duration)
    src.buffer = b
    src.connect(filter)
    filter.connect(g)
    start(src, t)
  } else {
    const src = ctx.createOscillator()
    src.frequency.setValueAtTime(hz, t)
    src.frequency.exponentialRampToValueAtTime(end, t + duration)
    src.connect(g)
    start(src, t)
    src.stop(t + duration)
  }
}
const cues = {
  clasp: [2350, 1250, 0.09, 0.055],
  cage: [950, 290, 0.14, 0.12],
  wrap: [3400, 900, 0.39, 0.24],
  slide: [4400, 1700, 0.18, 0.17],
  creak: [238, 127, 0.38, 0.055],
  creature: [190, 92, 0.54, 0.35],
  tick: [1100, 490, 0.05, 0.08],
  alarm: [1550, 890, 0.12, 0.18],
  grab: [440, 790, 0.13, 0.17],
  step: [160, 64, 0.11, 0.24],
  paper: [1700, 420, 0.32, 0.34],
  hatch: [250, 45, 0.48, 0.3],
  cough: [520, 210, 0.32, 0.52],
  dice: [540, 157, 0.12, 0.4],
  radio: [3100, 430, 0.9, 0.34],
  spray: [7000, 2900, 0.82, 0.37],
  rat: [1560, 2750, 0.14, 0.08],
  tap: [640, 320, 0.07, 0.12],
  hurt: [160, 50, 0.29, 0.23],
}
const previous = new Map<string, number>()
export function sound(key: keyof typeof cues) {
  if (!ctx || ctx.currentTime - (previous.get(key) ?? -1) < 0.065) return
  previous.set(key, ctx.currentTime)
  const [a, b, d, v] = cues[key]
  play(
    fx,
    a,
    b,
    d,
    v,
    ['paper', 'step', 'spray', 'radio', 'cough', 'dice', 'wrap', 'slide', 'creature', 'hurt'].includes(key),
  )
  if (key === 'wrap') for (const delay of [0.43, 0.87, 1.35]) play(fx, 3100, 660, 0.32, 0.19, true, delay)
  if (key === 'radio') for (const delay of [0.26, 0.56, 0.72]) play(fx, 730, 280, 0.045, 0.08, false, delay)
  if (key === 'cage') play(fx, 1930, 650, 0.22, 0.19, true, 0.04)
  if (key === 'dice') for (const offset of [0.22, 0.38, 0.49]) play(fx, 440, 130, 0.12, 0.28, true, offset)
  if (key === 'alarm') play(fx, 1280, 920, 0.08, 0.1, false, 0.48)
}
let hum: OscillatorNode | undefined
export function ambience(next: string, force = false) {
  if (next === phase && !force) return
  phase = next
  clearInterval(ambientTimer)
  for (const src of voices) src.stop()
  voices.clear()
  hum?.stop()
  hum = undefined
  if (!ctx || next === 'pause') return
  if (next === 'bunker') {
    hum = ctx.createOscillator()
    hum.frequency.value = 57
    const gain = ctx.createGain()
    gain.gain.value = 0.115
    hum.connect(gain)
    gain.connect(bed)
    hum.start()
    ambientTimer = window.setInterval(() => {
      play(bed, 120, 55, 3, 0.17, true)
      if (Math.random() < 0.4) play(bed, 184, 213, 0.5, 0.035)
      else play(bed, 96, 43, 1.9, 0.07, true, 0.45)
      if (Math.random() < 0.24) play(bed, 256, 328, 0.65, 0.013, false, 0.2)
    }, 5200)
  } else if (next !== 'house') {
    const notes =
      next === 'loss' ? [196, 164, 146, 98] : next === 'win' ? [146, 220, 293, 370] : [110, 165, 146, 123]
    notes.forEach((n, i) => play(music, n, n, 2.5, 0.15, false, i * 0.46))
  }
}
