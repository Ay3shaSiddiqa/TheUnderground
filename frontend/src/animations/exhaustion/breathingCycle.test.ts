import test from 'node:test'
import assert from 'node:assert/strict'
import { breathingCycle } from './breathingCycle.ts'
import { exhaustionConfig } from './exhaustionConfig.ts'
test('all rhythms inhale, hold, exhale and pause without discontinuities or drift', () => {
  for (const config of Object.values(exhaustionConfig)) {
    const atPhase = (phase: number, cycle = 1) => breathingCycle((cycle+phase)*config.duration-config.phaseOffset, config)
    assert.equal(atPhase(0).breath, 0)
    assert.equal(atPhase(.4).breath, 1)
    assert.ok(atPhase(.65).breath > 0 && atPhase(.65).breath < 1)
    assert.equal(atPhase(.9).breath, 0)
    assert.equal(atPhase(.9).mouth, 0)
    assert.ok(atPhase(.4, 4).breath > atPhase(.4, 3).breath)
    for (const seconds of [0, .25, 2, 9, 600, 36000]) {
      const sample = breathingCycle(seconds, config)
      assert.ok(sample.breath >= 0 && sample.breath <= 1.28)
      assert.ok(sample.mouth >= 0 && sample.mouth <= 1.28)
      const epsilon = breathingCycle(seconds+1e-6, config)
      assert.ok(Math.abs(sample.breath-epsilon.breath) < .001)
    }
  }
})
test('characters have independent rhythms, with Bakar strongest and Ayesha most restrained', () => {
  assert.equal(new Set(Object.values(exhaustionConfig).map(c => c.duration)).size, 4)
  assert.equal(new Set(Object.values(exhaustionConfig).map(c => c.phaseOffset)).size, 4)
  assert.ok(exhaustionConfig.bakar.shoulderIntensity > exhaustionConfig.ahsan.shoulderIntensity)
  assert.ok(exhaustionConfig.ayesha.shoulderIntensity < exhaustionConfig.ahsan.shoulderIntensity)
  assert.equal(new Set(Object.values(exhaustionConfig).map(c => breathingCycle(.5,c).breath.toFixed(4))).size, 4)
})
