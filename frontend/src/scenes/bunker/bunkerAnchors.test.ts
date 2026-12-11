import test from 'node:test'
import assert from 'node:assert/strict'
import { bunkerAnchors, imageToWorld, worldToImage } from './bunkerAnchors.ts'
const image = { width: 1670, height: 941 }
test('image corners map to world corners without flipping', () => {
  assert.deepEqual(imageToWorld({ u: 0, v: 0 }, image), [-835, 470.5, 0])
  assert.deepEqual(imageToWorld({ u: 1, v: 1 }, image, 4), [835, -470.5, 4])
})
test('all anchors stay normalized and round-trip at arbitrary native dimensions', () => {
  for (const anchor of Object.values(bunkerAnchors)) {
    assert.ok(anchor.u >= 0 && anchor.u <= 1 && anchor.v >= 0 && anchor.v <= 1)
    const roundTrip = worldToImage(imageToWorld(anchor, { width: 2048, height: 1000 }), { width: 2048, height: 1000 })
    assert.ok(Math.abs(roundTrip.u - anchor.u) < 1e-12)
    assert.ok(Math.abs(roundTrip.v - anchor.v) < 1e-12)
  }
})
