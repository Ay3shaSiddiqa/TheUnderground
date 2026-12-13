import test from 'node:test'
import assert from 'node:assert/strict'
import { SprayParticleSystem } from './SprayParticleSystem.ts'
const origin=[200,100,5.5],target=[0,0,5.5]
test('spray travels toward target, stays bounded, drains and completes once',()=>{
 const p=new SprayParticleSystem();let completed=0
 for(let i=0;i<240;i++) {
  if(p.update(1/60,true,false,origin,target))completed++
  assert.ok(p.liveCount<=150)
  for(let j=0;j<150;j++)if(p.opacities[j]>0){assert.ok(p.positions[j*3]<201);assert.ok(p.positions[j*3]>-40);assert.ok(p.opacities[j]<=.65)}
 }
 assert.equal(completed,1);assert.equal(p.liveCount,0)
 assert.equal(p.update(1,true,false,origin,target),false)
})
test('stop drains existing particles; loop restarts after quiet interval',()=>{
 const p=new SprayParticleSystem();p.update(.6,true,true,origin,target);assert.ok(p.liveCount>0)
 p.update(.1,false,true,origin,target);assert.ok(p.liveCount>0)
 p.update(.8,false,true,origin,target);assert.equal(p.liveCount,0)
 p.reset();p.update(3.85,true,true,origin,target);assert.equal(p.liveCount,0)
 p.update(.4,true,true,origin,target);assert.ok(p.liveCount>0)
})
test('30, 60 and 120 Hz produce the same emission and motion',()=>{
 const pools=[30,60,120].map(fps=>{const p=new SprayParticleSystem();for(let i=0;i<fps*2;i++)p.update(1/fps,true,true,origin,target);return p})
 for(const p of pools.slice(1)) {
  assert.ok(Math.abs(p.liveCount-pools[0].liveCount)<=1)
  for(let i=0;i<150;i++)if(p.opacities[i]>.02&&pools[0].opacities[i]>.02)assert.ok(Math.abs(p.positions[i*3]-pools[0].positions[i*3])<.001)
 }
})
