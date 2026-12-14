import { bugSprayConfig as config } from './bugSprayConfig.ts'
/** Fixed pool, analytic particle positions, fixed emission schedule independent of frame rate. */
export class SprayParticleSystem {
  readonly positions = new Float32Array(config.maxParticles * 3)
  readonly sizes = new Float32Array(config.maxParticles)
  readonly opacities = new Float32Array(config.maxParticles)
  private born = new Float64Array(config.maxParticles).fill(-100)
  private life = new Float32Array(config.maxParticles)
  private spread = new Float32Array(config.maxParticles)
  private cursor = 0
  private seed = 143
  private nextBirth = 0
  time = 0
  completed = false
  liveCount = 0
  private random() { this.seed = (this.seed*1664525+1013904223)>>>0; return this.seed/4294967296 }
  reset() { this.time=0; this.nextBirth=0; this.cursor=0; this.seed=143; this.completed=false; this.born.fill(-100); this.opacities.fill(0); this.liveCount=0 }
  update(delta: number, active: boolean, loop: boolean, origin: readonly number[], target: readonly number[]) {
    const end = this.time + Math.max(0,delta)
    while (this.nextBirth <= end) {
      const time = this.nextBirth
      if (active && (loop || time < config.sprayDuration) && time%4 < config.sprayDuration) {
        const i = this.cursor++ % config.maxParticles
        this.born[i]=time
        this.life[i]=config.lifetimeMin+this.random()*(config.lifetimeMax-config.lifetimeMin)
        this.spread[i]=(this.random()-.5)*config.spread
      }
      this.nextBirth += 1/config.emissionRate
    }
    this.time=end; this.liveCount=0
    const dx=target[0]-origin[0], dy=target[1]-origin[1]
    const distance=Math.hypot(dx,dy)
    for(let i=0;i<config.maxParticles;i++) {
      const age=end-this.born[i], progress=age/this.life[i]
      if(age<0 || progress>=1 || !Number.isFinite(progress)) {this.opacities[i]=0;continue}
      this.liveCount++
      // The jet decelerates into a spreading cloud with a small trailing curl.
      const travel=progress*(1.38-.26*progress)
      const lateral=this.spread[i]*travel*(.62+.38*progress)+.018*progress*Math.sin(8*age+i)
      this.positions[i*3]=origin[0]+dx*travel-dy*lateral
      this.positions[i*3+1]=origin[1]+dy*travel+dx*lateral
      this.positions[i*3+2]=origin[2]
      this.sizes[i]=distance*(.014+progress*.074+progress*progress*.032)
      this.opacities[i]=Math.min(1,age/.025)*Math.pow(1-progress,.65)*.30
    }
    if(!loop && end>=config.sprayDuration+config.lifetimeMax && this.liveCount===0 && !this.completed) {
      this.completed=true;return true
    }
    return false
  }
}
