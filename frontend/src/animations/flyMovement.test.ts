import test from 'node:test'
import assert from 'node:assert/strict'
import { FLY_WAYPOINTS, flyWaypointIndex } from './flyMovement.ts'
test('holds every point for a full second and wraps without interpolation', () => {
  assert.equal(FLY_WAYPOINTS.length,6)
  for (let cycle=0; cycle<4; cycle++) for (let point=0;point<6;point++) {
    const start=cycle*6+point
    for (const fraction of [0,.001,.25,.5,.999999]) assert.equal(flyWaypointIndex(start+fraction),point)
    assert.equal(flyWaypointIndex(start+1),(point+1)%6)
  }
})
test('half-second offset shifts boundaries without changing subsequent hold duration', () => {
  assert.equal(flyWaypointIndex(.499999,.5),0)
  assert.equal(flyWaypointIndex(.5,.5),1)
  assert.equal(flyWaypointIndex(1.499999,.5),1)
  assert.equal(flyWaypointIndex(1.5,.5),2)
  assert.equal(flyWaypointIndex(5.5,.5),0)
})
