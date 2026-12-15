import { channels } from '../playback'

export const squeakAt=1.5
export const catchClip=channels('Catch and release',4.6,{
  close:[[0,0],[.56,0],[.92,.18],[1.48,1],[3,1],[4.18,0],[4.6,0]],
  grip:[[0,0],[.38,-.15],[.62,0],[1.35,1],[1.64,.88],[2.9,.88],[4,0],[4.6,0]],
  reaction:[[0,0],[1.48,0],[1.61,1],[1.81,.74],[1.96,1],[2.31,.24],[2.61,0],[4.6,0]],
  kick:[[0,0],[1.48,0],[1.59,1],[1.72,-.85],[1.86,.87],[2,-.74],[2.12,.48],[2.29,-.23],[2.5,0],[4.6,0]],
  tail:[[0,0],[1.56,0],[1.78,1],[1.98,-.68],[2.19,.54],[2.44,-.28],[2.76,0],[4.6,0]],
})

// A short two-note chirp, generated locally without a media request.
export function squeak(audio:AudioContext) {
  const start=audio.currentTime
  const voice=audio.createOscillator()
  const gain=audio.createGain()
  voice.type='triangle'
  voice.connect(gain).connect(audio.destination)
  gain.gain.setValueAtTime(0,start)
  for (const offset of [0,.15]) {
    const time=start+offset
    voice.frequency.setValueAtTime(1320,time)
    voice.frequency.exponentialRampToValueAtTime(2450,time+.045)
    voice.frequency.exponentialRampToValueAtTime(1660,time+.125)
    gain.gain.linearRampToValueAtTime(.035,time+.012)
    gain.gain.exponentialRampToValueAtTime(.0001,time+.125)
  }
  voice.start(start)
  voice.stop(start+.29)
}
