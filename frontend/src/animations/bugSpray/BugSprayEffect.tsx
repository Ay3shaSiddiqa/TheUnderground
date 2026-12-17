import { layer, stop } from '../../sound'
import { bugSprayConfig } from './bugSprayConfig'
import { useEffect, useMemo } from 'react'
import { channels, useClip } from '../playback'
import { BufferGeometry, BufferAttribute, DynamicDrawUsage, ShaderMaterial } from 'three'
import { SprayParticleSystem } from './SprayParticleSystem'
const nozzle=channels('Spray pressure',4,{
  pressure:[[0,.35],[.18,1],[.8,.84],[1.28,1],[2.05,.78],[2.46,.98],[3,.67],[3.8,0],[4,.35]]
})
type Point = [number,number,number]
export type BugSprayEffectProps = { active: boolean; origin: Point; target: Point; loop?: boolean; onComplete?: () => void }
export function BugSprayEffect({ active, origin, target, loop=false, onComplete }: BugSprayEffectProps) {
  const pool=useMemo(()=>new SprayParticleSystem(),[])
  const geometry=useMemo(()=>{
    const g=new BufferGeometry()
    g.setAttribute('position',new BufferAttribute(pool.positions,3).setUsage(DynamicDrawUsage))
    g.setAttribute('size',new BufferAttribute(pool.sizes,1).setUsage(DynamicDrawUsage))
    g.setAttribute('opacity',new BufferAttribute(pool.opacities,1).setUsage(DynamicDrawUsage))
    return g
  },[pool])
  const material=useMemo(()=>new ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,toneMapped:false,
    uniforms:{pixelScale:{value:1},pressure:{value:1}},
    vertexShader:`attribute float size; attribute float opacity; uniform float pixelScale; varying float alpha; uniform float pressure;
      void main(){alpha=opacity*pressure;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.,size*pixelScale);}`,
    fragmentShader:`varying float alpha; void main(){float r=length(gl_PointCoord-.5)*2.;float soft=exp(-r*r*2.)*(1.-smoothstep(.7,1.,r));gl_FragColor=vec4(1.,.96,.87,alpha*soft);}`,
  }),[])
  useEffect(()=>()=>{geometry.dispose();material.dispose()},[geometry,material])
  useEffect(() => () => stop('spray'), [])
  useClip(nozzle,{loop,sample:({pressure},_t,_previous,delta,{gl,camera,size})=>{
    if (active && _t < bugSprayConfig.sprayDuration) layer('spray', 15*pressure, false, .39)
    else stop('spray')
    material.uniforms.pressure.value=pressure
    material.uniforms.pixelScale.value=size.height*gl.getPixelRatio()*camera.projectionMatrix.elements[5]/2
    const done=pool.update(Math.min(delta,.1),active,loop,origin,target)
    for(const attribute of Object.values(geometry.attributes)) attribute.needsUpdate=true
    if(done) onComplete?.()
  }})
  return <points name="bug-spray-particles" geometry={geometry} material={material} renderOrder={55} frustumCulled={false} userData={{pool}} />
}
