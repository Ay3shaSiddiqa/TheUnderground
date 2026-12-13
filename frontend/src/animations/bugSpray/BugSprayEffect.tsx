import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, BufferAttribute, DynamicDrawUsage, ShaderMaterial } from 'three'
import { SprayParticleSystem } from './SprayParticleSystem'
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
    uniforms:{pixelScale:{value:1}},
    vertexShader:`attribute float size; attribute float opacity; uniform float pixelScale; varying float alpha;
      void main(){alpha=opacity;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.,size*pixelScale);}`,
    fragmentShader:`varying float alpha; void main(){float r=length(gl_PointCoord-.5)*2.;float soft=exp(-r*r*2.)*(1.-smoothstep(.7,1.,r));gl_FragColor=vec4(1.,.96,.87,alpha*soft);}`,
  }),[])
  useEffect(()=>()=>{geometry.dispose();material.dispose()},[geometry,material])
  useFrame(({gl,camera,size},delta)=>{
    material.uniforms.pixelScale.value=size.height*gl.getPixelRatio()*camera.projectionMatrix.elements[5]/2
    const done=pool.update(Math.min(delta,.1),active,loop,origin,target)
    for(const attribute of Object.values(geometry.attributes)) attribute.needsUpdate=true
    if(done) onComplete?.()
  })
  return <points name="bug-spray-particles" geometry={geometry} material={material} renderOrder={55} frustumCulled={false} userData={{pool}} />
}
