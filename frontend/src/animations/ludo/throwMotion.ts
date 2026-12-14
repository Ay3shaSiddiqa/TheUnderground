const clamp=(v:number)=>Math.max(0,Math.min(1,v))
function ease(t:number,start:number,end:number) {
  const u=clamp((t-start)/(end-start))
  return u*u*(3-2*u)
}

const release=.52
export const settled=1.76
export const period=settled+2
export function handAngle(t:number) {
  return .15*ease(t,.05,.35)-.38*ease(t,.35,.64)+.26*ease(t,.68,1.16)-.03*ease(t,1.16,1.4)
}

export function diePose(t:number,index:number,wristX:number,wristY:number) {
  const angle=handAngle(Math.min(t,release))
  const dx=index?60:34,dy=index?-9:-14
  const palmX=wristX+dx*Math.cos(angle)-dy*Math.sin(angle)
  const palmY=wristY+dx*Math.sin(angle)+dy*Math.cos(angle)
  const landing=index?1.17:1.10
  const u=clamp((t-release)/(landing-release))
  const roll=clamp((t-landing)/(settled-landing))
  const distance=1-(1-roll)**2
  const floor=index?663:652
  const stop=index?826:782
  const run=index?19:14
  // Three diminishing flights, with a shorter contact interval on each rebound.
  function bounce(start:number,end:number,height:number) {
    const p=clamp((roll-start)/(end-start))
    return 4*height*p*(1-p)
  }
  const lift=4*u*(1-u)*(index?72:61)+bounce(0,.55,15)+bounce(.55,.85,5)+bounce(.85,1,1.4)
  const spin=(index?1:-1)*Math.PI*(2*u+distance)
  return {
    x:palmX+(stop-run-palmX)*u+run*distance,
    y:palmY+(floor-12-palmY)*u-lift,
    floor,shadow:ease(t,.76,landing)*.44/(1+lift*.08),
    rx:.39+spin,ry:(index?-.49:.38)+spin,rz:angle*(1-u)+Math.sin(spin)*.39,
  }
}
