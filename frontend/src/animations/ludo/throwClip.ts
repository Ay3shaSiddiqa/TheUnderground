import { AnimationClip, Euler, NumberKeyframeTrack, Quaternion, QuaternionKeyframeTrack, VectorKeyframeTrack, type KeyframeTrack } from 'three'
import { diePose, handAngle, period, settled } from './throwMotion.ts'

// Bake the ballistic segments once. Include impact times so interpolation
// never rounds off a landing. Quaternions keep both tumbling axes continuous.
export function throwClip(x:number,y:number,animatedWrist=true) {
  const times=Array.from({length:Math.round(settled*100)+1},(_,i)=>i/100)
  const angles=times.map(handAngle)
  const tracks:KeyframeTrack[]=animatedWrist ? [
    new NumberKeyframeTrack('thrower.morphTargetInfluences[0]',times,angles.map(Math.sin)),
    new NumberKeyframeTrack('thrower.morphTargetInfluences[1]',times,angles.map(a=>1-Math.cos(a))),
  ] : []
  for(const i of [0,1]){
    const frames=times.map(t=>diePose(t,i,x,y))
    const rotations=frames.flatMap(p=>new Quaternion().setFromEuler(new Euler(p.rx,p.ry,p.rz)).toArray())
    tracks.push(
      new VectorKeyframeTrack('die'+i+'.position',times,frames.flatMap(p=>[p.x,-p.y,25])),
      new QuaternionKeyframeTrack('die'+i+'.quaternion',times,rotations),
      new VectorKeyframeTrack('shade'+i+'.position',times,frames.flatMap(p=>[p.x,-p.floor,3.2])),
      new NumberKeyframeTrack('shade'+i+'.material.opacity',times,frames.map(p=>p.shadow))
    )
  }
  return new AnimationClip('Roll dice',period,tracks).optimize()
}
