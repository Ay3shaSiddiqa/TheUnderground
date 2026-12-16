import * as T from 'three'

// These three originals each contain a single indexed mesh. Keep its vertex
// colours and all of the little disconnected details (laces, cuffs, hair).
export function rigCompanion(source: T.Group, id: number) {
  const original = source.children[0] as T.Mesh
  const geo = original.geometry.clone()
  const mesh = new T.SkinnedMesh(geo, original.material)
  mesh.frustumCulled = false
  mesh.castShadow = true
  const root = new T.Group()
  root.add(mesh)
  const bones: T.Bone[] = []
  function joint(parent: T.Object3D, name: string, x: number, y: number, z = 0) {
    const b = new T.Bone()
    b.name = name
    parent.add(b)
    b.position.copy(parent.worldToLocal(new T.Vector3(x, y, z)))
    bones.push(b)
    return b
  }
  // Match the rest pose of the original Hips track. Other tracks are rotations.
  const hips = joint(root, 'Hips', 0, 0.9925, 0)
  const offset = id === 3 ? -0.055 : 0
  const spine = joint(hips, 'Spine', 0, 1.025 + offset)
  const head = joint(spine, 'Head', 0, 1.48 + offset)
  const sides = [-1, 1].map((sign) => {
    const side = sign === 1 ? 'Right' : 'Left'
    const hip = joint(hips, side + 'Hip', sign * 0.105, 0.93 + offset)
    const knee = joint(hip, side + 'Knee', sign * 0.135, 0.535, 0.01)
    const ankle = joint(knee, side + 'Ankle', sign * 0.14, 0.178)
    const shoulder = joint(spine, side + 'Shoulder', sign * 0.194, 1.411 + offset)
    const elbow = joint(shoulder, side + 'Elbow', sign * 0.248, 1.18 + offset, 0.043)
    const hand = joint(elbow, side + 'Hand', sign * 0.237, 0.97 + offset, 0.09)
    return { hip, knee, ankle, shoulder, elbow, hand }
  })
  const pos = geo.getAttribute('position'),
    indices = geo.index!
  // Connected components keep accessories bound to the same limb even where
  // the original trousers overlap the midline or long hair crosses a sleeve.
  const parent = Int32Array.from({ length: pos.count }, (_, i) => i)
  function find(i: number) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }
  for (let i = 0; i < indices.count; i += 3) {
    const a = find(indices.getX(i))
    parent[find(indices.getX(i + 1))] = a
    parent[find(indices.getX(i + 2))] = a
  }
  const bounds = new Map<number, T.Box3>(),
    v = new T.Vector3()
  for (let i = 0; i < pos.count; i++) {
    const k = find(i)
    if (!bounds.has(k)) bounds.set(k, new T.Box3())
    bounds.get(k)!.expandByPoint(v.fromBufferAttribute(pos, i))
  }
  const joints = new Uint16Array(pos.count * 4),
    weights = new Float32Array(pos.count * 4)
  for (let i = 0; i < pos.count; i++) {
    const { min, max } = bounds.get(find(i))!
    const x = (max.x + min.x) / 2,
      y = pos.getY(i),
      z = (min.z + max.z) / 2
    const s = sides[x < 0 ? 0 : 1]
    function blend(lo: T.Bone, hi = lo, at = 0, width = 0.07) {
      const t = T.MathUtils.smoothstep(y, at - width, at + width)
      joints[4 * i] = bones.indexOf(lo)
      joints[4 * i + 1] = bones.indexOf(hi)
      weights[4 * i] = 1 - t
      weights[4 * i + 1] = t
    }
    if (id === 3 && min.y > 0.87 && max.z > 0.18 && max.y < 1.56) {
      // In this bind pose the watch and right palm cross the body centre.
      const folded = max.y > 1.4 ? sides[0] : sides[1]
      blend(folded.elbow)
    } else if (max.y > 1.56 + offset || min.y > 1.47 + offset) blend(head)
    else if (min.y < 0.78 && max.y < 1.025 + offset) {
      if (max.y < 0.235) blend(s.ankle)
      else if (y < 0.3) blend(s.ankle, s.knee, 0.21)
      else if (y < 0.75) blend(s.knee, s.hip, 0.53, 0.105)
      else blend(s.hip, hips, 0.944 + offset, 0.095)
    } else if (
      ((Math.abs(x) > 0.18 && max.x - min.x < 0.23) ||
        (Math.abs(x) > 0.099 && min.y > 0.82 && max.y < 1.01 && min.z > 0.035)) &&
      min.y < 1.4 + offset &&
      max.y > 0.84 &&
      z > -0.055
    ) {
      if (y < 1.065 + offset) blend(s.hand, s.elbow, 0.975 + offset, 0.045)
      else if (y < 1.305 + offset) blend(s.elbow, s.shoulder, 1.18 + offset)
      else blend(s.shoulder, spine, 1.45 + offset, 0.07)
    } else blend(hips, spine, 1.02 + offset, 0.1)
  }
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  root.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(bones))
  // Hidden sole samples use the same ankle matrices as the skin for grounding.
  sides.forEach(({ ankle }, i) => {
    const samples: number[] = []
    for (let j = 0; j < pos.count; j++)
      if (pos.getY(j) < 0.018 && pos.getX(j) > 0 === (i === 1)) {
        samples.push(...ankle.worldToLocal(v.fromBufferAttribute(pos, j)).toArray())
      }
    const sole = new T.BufferGeometry()
    sole.setAttribute('position', new T.Float32BufferAttribute(samples, 3))
    const marker = new T.Mesh(sole, original.material)
    marker.name = ankle.name + '_Rubber_tread'
    marker.visible = false
    ankle.add(marker)
  })
  return root
}
