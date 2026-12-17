type Mixer = { master: number; effects: number; ambient: number; music: number; mute: boolean }
export const mixer: Mixer = { master: 0.55, effects: 0.65, ambient: 0.36, music: 0.42, mute: false }
try {
  Object.assign(mixer, JSON.parse(localStorage.getItem('underground.mix') || '{}'))
} catch {}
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
    const context = ctx
    for (const name of clips) {
      void fetch('/assets/audio/' + name + '.mp3')
        .then((r) => r.arrayBuffer())
        .then((bytes) => context.decodeAudioData(bytes))
        .then((buffer) => {
          buffers.set(name, buffer)
          if (name === 'room' || name === 'piano') background()
        })
        .catch((error) => console.warn('Missing audio', name, error))
    }
  }
  if (ctx.state === 'suspended') void ctx.resume()
}

const clips = [
  'room',
  'piano',
  'siren',
  'wind',
  'fire',
  'dark',
  'creature',
  'distant',
  'spray',
  'rat',
  'cage',
  'static',
  'tune',
  'chatter',
  'step',
  'hurt',
  'grab',
  'click',
  'dice',
  'hatch',
  'paper',
  'creak',
  'cough',
] as const
type Clip = (typeof clips)[number]
const buffers = new Map<Clip, AudioBuffer>()
type Voice = { source: AudioBufferSourceNode; gain: GainNode; filter?: BiquadFilterNode }
const voices = new Set<Voice>()
const loops = new Map<Clip, Voice>()

function play(name: Clip, bus: GainNode, level: number, offset = 0, loop = false, duration?: number) {
  const buffer = buffers.get(name)
  if (!ctx || !buffer || phase === 'pause') return
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.loop = loop
  source.loopStart = offset
  if (name === 'siren') source.loopEnd = 31
  const gain = ctx.createGain()
  gain.gain.value = loop ? 0 : level
  gain.connect(bus)
  const voice: Voice = { source, gain }
  if (name === 'chatter') {
    const filter = (voice.filter = ctx.createBiquadFilter())
    filter.frequency.value = 500
    source.connect(filter).connect(gain)
  } else source.connect(gain)
  voices.add(voice)
  source.onended = () => {
    voices.delete(voice)
    if (loops.get(name) === voice) loops.delete(name)
    source.disconnect()
    gain.disconnect()
    voice.filter?.disconnect()
  }
  source.start(0, offset, duration)
  return voice
}

export function stop(name: Clip, fade = 0) {
  const voice = loops.get(name)
  if (!voice || !ctx) return
  loops.delete(name)
  const now = ctx.currentTime
  if (fade) voice.gain.gain.setTargetAtTime(0, now, fade / 4)
  voice.source.stop(now + fade)
}

export function layer(name: Clip, level: number, ambient = false, offset = 0) {
  if (!ctx) return
  let v = loops.get(name)
  if (!v) {
    v = play(name, name === 'piano' ? music : ambient ? bed : fx, level, offset, true)
    if (!v) return
    loops.set(name, v)
  }
  v.gain.gain.setTargetAtTime(level, ctx.currentTime, ambient ? 0.14 : 0.025)
  return v
}

// Gains compensate for the different recording levels of the source clips.
const cues = {
  clasp: ['click', 4, 0.11],
  cage: ['cage', 0.65, 1, 0.4],
  rat: ['rat', 1, 0.055],
  wrap: ['paper', 0.6],
  slide: ['paper', 0.45],
  creak: ['creak', 7, 0.4, 1],
  creature: ['creature', 6],
  tick: ['click', 2, 0.11, 0.12],
  alarm: ['click', 5, 0.11, 0.2],
  grab: ['grab', 12],
  step: ['step', 0.7],
  paper: ['paper', 0.5],
  hatch: ['hatch', 0.32, 1.35, 0.7],
  cough: ['cough', 0.5],
  dice: ['dice', 2],
  tap: ['click', 2, 0.11, 0.16],
  hurt: ['hurt', 0.24],
} satisfies Record<string, [Clip, number, number?, number?]>
const previous = new Map<string, number>()
export function sound(key: keyof typeof cues) {
  if (!ctx || ctx.currentTime - (previous.get(key) ?? -10) < (key === 'step' ? 0.32 : 0.065)) return
  previous.set(key, ctx.currentTime)
  const [name, level, start, duration] = cues[key]
  play(name, fx, level, start, false, duration)
}

function background() {
  if (phase === 'bunker') layer('room', 6, true)
  if (['menu', 'loss', 'win'].includes(phase)) layer('piano', 0.28, true)
}

export function ambience(next: string) {
  if (next === phase) return
  phase = next
  clearInterval(ambientTimer)
  for (const v of voices) v.source.stop()
  loops.clear()
  previous.clear()
  background()
  if (next === 'expedition') {
    ambientTimer = window.setInterval(() => {
      if (Math.random() < 0.55) play('distant', bed, 2)
      else play('creature', bed, 3)
    }, 7500)
  }
}

export function environment(ruins: boolean, pulse: number, urgency: number) {
  // Suspense may retain the previous house for a frame while the bunker loads.
  if (phase !== (ruins ? 'expedition' : 'house')) return
  if (ruins) {
    layer('wind', 0.85, true)
    layer('fire', 1.15, true)
    layer('dark', 0.19, true)
  } else layer('siren', (0.52 + 0.6 * urgency) * (0.72 + 0.28 * pulse), true, 7)
}

export function radioFrame(time: number, moving: boolean, success: boolean) {
  if (!ctx || phase !== 'bunker') return
  const clarity = success ? Math.min(1, Math.max(0, (time - 2.75) / 1.35)) : 0
  layer('static', (moving ? 44 : 13) * (1 - 0.94 * clarity))
  layer('tune', moving ? 1.1 * (1 - 0.8 * clarity) : 0)
  if (time > 0.85) {
    const voice = layer('chatter', (moving ? 0.09 : 0.23) + 0.4 * clarity)
    voice?.filter?.frequency.setTargetAtTime(570 + clarity * 5400, ctx.currentTime, 0.06)
  } else stop('chatter')
}
