// Geometry and seeded palette extracted from the supplied Juniper.html scene.
// The viewer, embedded engine and physics WASM are intentionally excluded.
import {
  Group,
  MeshStandardMaterial,
  Mesh,
  BufferAttribute,
  Color,
  Vector3,
  Quaternion,
  IcosahedronGeometry,
  CylinderGeometry,
  SphereGeometry,
  BoxGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export function createJuniper() {
  var building = new Group(),
    blocks = [],
    lights = []
  building.name = `Juniper House`
  var seed = 831,
    random = () => (seed = (seed * 16807) % 0x7fffffff) / 0x7fffffff,
    af = Math.PI,
    of = [-1, 1],
    sf = 9524784,
    cf = 6502687,
    lf = 3745055,
    uf = 0xd39a47,
    df = 0xffe5bc,
    ff = 0xe2c19f,
    pf = 0xfff1da,
    mf = 8419697,
    hf = 5671042,
    material = new MeshStandardMaterial({ vertexColors: !0, roughness: 0.87 }),
    batches = new Map(),
    room = `Foundation`
  function paint(e, t, n, r, i, a = 0, o = 0, s = 0) {
    ;((e = e.index ? e.toNonIndexed() : e),
      e.deleteAttribute(`uv`),
      e.rotateX(a),
      e.rotateZ(s),
      e.rotateY(o),
      e.translate(n, r, i))
    let c = e.attributes.position.count,
      l = new Color(t).multiplyScalar(0.91 + 0.17 * random()),
      u = new Float32Array(c * 3)
    for (let e = 0; e < c; e++) l.toArray(u, 3 * e)
    ;(e.setAttribute(`color`, new BufferAttribute(u, 3)),
      batches.has(room) || batches.set(room, []),
      batches.get(room).push(e))
  }
  function box(e, t, n, r, i, a, o, s = 0, c = 0, l = 0, u = 0) {
    paint(s ? new RoundedBoxGeometry(r, i, a, 1, s) : new BoxGeometry(r, i, a), o, e, t, n, u, c, l)
  }
  function oval(e, t, n, r, i, a, o, s = 0) {
    paint(new SphereGeometry(1, 12, 8).scale(r / 2, i / 2, a / 2), o, e, t, n, 0, s)
  }
  function cylinder(e, t, n, r, i, a, o = r, s = 1, c = 0) {
    paint(new CylinderGeometry(s / 2, 0.5, 1, 20).scale(r, i, o), a, e, t, n, c)
  }
  function rod(e, t, n, r = 0.018) {
    let i = new Vector3(...e),
      a = new Vector3(...t),
      o = a.clone().sub(i),
      s = new CylinderGeometry(r, r, o.length(), 7)
    ;(s.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), o.normalize())),
      paint(s, n, ...i.lerp(a, 0.5).toArray()))
  }
  function solid(e, t, n, r, i = 1.5) {
    blocks.push({ room: room, id: `solid` + blocks.length, x: e, y: i / 2, z: t, w: n, h: i, d: r })
  }
  function wf(e, t, n, r, i) {
    for (let a of of)
      for (let o of of) box(e + a * (n / 2 - 0.075), i / 2, t + o * (r / 2 - 0.075), 0.075, i, 0.075, cf)
  }
  function table(e, t, n, r, i = 0.76) {
    ;(solid(e, t, n, r),
      wf(e, t, n, r, i),
      box(e, i - 0.095, t, n - 0.06, 0.16, r - 0.06, cf),
      box(e, i, t, n, 0.08, r, sf, 0.02))
  }
  function Ef(e, t, n, r, i, a, o = !1) {
    for (let [s, c] of [i, a, i, a, i].entries()) {
      let i = 1 - [0, 0.045, 0.085, 0.22, 0.27][s]
      o
        ? cylinder(e, 0.012 + s * 0.005, t, n * i, 0.012, c, r * i)
        : box(e, 0.012 + s * 0.005, t, n * i, 0.012, r * i, c)
    }
  }
  function Df(e, t, n, r) {
    ;(cylinder(e, t + 0.025, n, 0.28, 0.05, cf),
      cylinder(e, t + r * 0.43, n, 0.035, r * 0.85, uf),
      cylinder(e, t + r * 0.83, n, 0.49, r * 0.34, 0xffcf79, 0.49, 0.6),
      cylinder(e, t + r * 0.66, n, 0.5, 0.024, cf),
      lights.push([e, t + r * 0.78, n + 0.13]))
  }
  function Of(e, t, n, r, i = 3, a = sf) {
    ;(solid(e, t, n, 0.64),
      wf(e, t, n, 0.6, 0.18),
      box(e, r / 2 + 0.05, t, n, r - 0.1, 0.62, cf),
      box(e, r, t, n + 0.05, 0.07, 0.69, a))
    for (let o = 0; o < i; o++) {
      let s = (r - 0.15) / i,
        c = 0.12 + s * (o + 0.5)
      box(e, c, t + 0.32, n - 0.08, s - 0.025, 0.06, a, 0.015)
      for (let r of n > 1 ? of : [0]) oval(e + r * n * 0.27, c, t + 0.38, 0.067, 0.067, 0.064, uf)
    }
  }
  function kf(e, t, n, r, i, a, o = 0xa97543) {
    ;(box(e, t + i / 2, n, r, i, a, o, 0.025), box(e, t + i * 0.72, n, r + 0.012, 0.022, a + 0.012, lf))
    for (let o of of) box(e + r * o * 0.32, t + i / 2, n, 0.052, i + 0.015, a + 0.02, cf)
    box(e, t + i * 0.65, n + a / 2, 0.08, 0.12, 0.035, uf)
  }
  function shelves(e, t, n, r, i = 4, a = !1) {
    ;(solid(e, t, n, 0.51), box(e, r / 2, t - 0.21, n, r, 0.07, lf))
    for (let i of of) box(e + i * (n / 2 - 0.04), r / 2, t, 0.085, r, 0.52, cf)
    for (let o = 0; o <= i; o++) {
      let s = 0.11 + (o * (r - 0.11)) / i
      if ((box(e, s, t, n + 0.03, 0.073, 0.55, sf), o === i)) break
      if (a && o < 2)
        for (let r = -1; r <= 1; r++)
          kf(e + r * n * 0.31, s + 0.04, t + 0.02, n * 0.26, 0.32, 0.41, r === 1 ? 7760210 : 0xa67544)
      else
        for (let r = 0; r < Math.floor(n * 7); r++) {
          let i = e - n / 2 + 0.14 + r * 0.119,
            a = 0.22 + random() * 0.135
          if (i > e + n / 2 - 0.1) break
          ;(box(
            i,
            s + 0.04 + a / 2,
            t + 0.02,
            0.102,
            a,
            0.32,
            [0xb25039, 0xc7a663, 4284007, 6901816, 7238981][Math.floor(random() * 5)],
            0,
            0,
            r % 6 == 0 ? 0.15 : 0,
          ),
            box(i, s + 0.11, t + 0.185, 0.1, 0.016, 0.01, uf))
        }
    }
  }
  function jf(e, t, n, r) {
    ;(box(e, t, n, r, r * 0.6, 0.06, cf),
      box(e, t, n + 0.04, r * 0.88, r * 0.48, 0.03, uf),
      box(e, t, n + 0.061, r * 0.81, r * 0.41, 0.02, 0xadc1bb),
      oval(e + 0.16 * r, t + 0.08 * r, n + 0.079, r * 0.1, r * 0.1, 0.014, df))
    for (let i of of)
      oval(e + i * r * 0.14, t - 0.09 * r, n + 0.08, r * 0.5, r * 0.19, 0.02, i < 0 ? 6779464 : 8553556)
    box(e, t - 0.15 * r, n + 0.095, r * 0.8, r * 0.09, 0.01, 6584694)
  }
  function windowFrame(e, t, n = 1.65, r = 1.58, i = 1.35) {
    ;(box(e, n, t, r + 0.15, i + 0.14, 0.09, cf), box(e, n, t + 0.05, r, i, 0.06, 4542826))
    for (let a of [-1, 0, 1])
      (box(e + (a * r) / 2, n, t + 0.1, 0.055, i, 0.07, df),
        box(e, n + (a * i) / 2, t + 0.1, r + 0.08, 0.06, 0.07, df))
    if (t < 1) {
      rod([e - r * 0.68, n + i * 0.61, t + 0.2], [e + r * 0.68, n + i * 0.61, t + 0.2], lf, 0.029)
      for (let a of of)
        for (let o = 0; o < 6; o++)
          box(
            e + a * (r * 0.31 + o * 0.078),
            n,
            t + 0.16 + (o % 2) * 0.027,
            0.106,
            i * 1.18,
            0.09,
            o % 2 ? pf : 0xe2ba8a,
            0.036,
          )
    } else
      for (let a of of) {
        box(e + a * (r / 2 + 0.23), n, t, 0.39, i, 0.12, cf)
        for (let o = 0; o < 10; o++)
          box(e + a * (r / 2 + 0.23), n - i * 0.43 + o * i * 0.093, t + 0.08, 0.32, 0.047, 0.048, sf)
      }
  }
  box(10, -0.14, 6.25, 20.25, 0.26, 12.72, cf)
  for (let [e, t, n, r, i] of [
    [3.8, 2.5, 7.6, 5, 9860446],
    [16.8, 2.5, 6.4, 5, 9659737],
    [10, 6.45, 20, 2.9, 0x99473a],
    [3.65, 10.2, 7.3, 4.6, 6910341],
    [16.3, 10.2, 7.4, 4.6, 7890019],
  ])
    box(e, -0.02, t, n, 0.04, r, i)
  function Nf(e, t, n, r, i, a, o) {
    box(e + n / 2, -0.016, t + r / 2, n, 0.03, r, 9995895)
    for (let s = 0; s < i; s++)
      for (let c = 0; c < a; c++) {
        let l = e + (n * s) / i,
          u = t + (r * c) / a
        ;(box(l + n / i / 2, 0, u + r / a / 2, n / i - 0.014, 0.012, r / a - 0.014, o ? 0xe8d4ad : 0xe3d6bf),
          s && c && o && box(l, 0.01, u, 0.124, 0.009, 0.124, 3686463, 0, af / 4))
      }
  }
  ;(Nf(7.6, 0, 6, 5, 12, 10, !0), Nf(7.3, 7.9, 5.3, 4.6, 16, 14), Nf(0, 4.4, 1.43, 3, 5, 10))
  function wall(e, t, n, r, i, a) {
    ;(solid(e, t, n, r, 3),
      box(e, i / 2, t, n, i, r, a),
      box(e, i + 0.016, t, n + 0.036, 0.055, r + 0.036, 0xf2d8b5),
      box(e, 0.065, t, n + 0.03, 0.13, r + 0.03, cf))
  }
  room = `North walls`
  for (let [e, t, n] of [
    [3.8, 7.6, 0xd9a045],
    [10.6, 6, hf],
    [16.8, 6.4, 0x995e37],
  ])
    wall(e, 0, t, 0.18, 2.85, n)
  for (let e = 0; e < 25; e++)
    for (let t = 0; t < 8; t++) {
      let n = 0.16 + e * 0.3,
        r = 0.22 + t * 0.34
      for (let e of of) box(n + e * 0.046, r, 0.101, 0.028, 0.158, 0.012, 0xb47a36, 0, 0, e * 0.56)
      oval(n, r - 0.085, 0.11, 0.07, 0.08, 0.02, 0xe9b761)
    }
  function Ff(e, t, n, r) {
    for (let i = 0; i < n / 0.25; i++) box(e + i * 0.25, r / 2, t, 0.009, r, 0.012, 0xb2b896)
    for (let i = 0.25; i < r; i += 0.25) box(e + n / 2, i, t, n, 0.009, 0.012, 0xb2b896)
  }
  Ff(7.6, 0.1, 6, 2.85)
  for (let e = 0; e < 32; e++) box(13.65 + e * 0.2, 1.425, 0.098, 0.014, 2.85, 0.012, cf)
  for (let e of [2.72, 10.18, 16.58]) windowFrame(e, 0.126, 1.91, 1.51, 1.14)
  for (let [e, t] of [
    [0, 0xdba548],
    [7.6, 7772296],
    [13.6, 9593923],
    [20, 9855037],
  ])
    wall(e, 2.5, 0.17, 5, 2.82, t)
  room = `Hallway`
  for (let e of [0, 20]) wall(e, 6.45, 0.17, 2.9, 1.58, ff)
  function partition(e, t, n, r) {
    let i = t
    for (let t of [...n, 20.66]) {
      let n = t - 0.66 - i
      if (n > 0.01 && (wall(i + n / 2, e, n, 0.18, r, e === 5 ? ff : 0xd5b899), e === 5)) {
        ;(box(i + n / 2, 0.288, e + 0.105, n, 0.58, 0.045, sf),
          box(i + n / 2, 0.59, e + 0.13, n, 0.056, 0.058, cf))
        for (let t = 0.09; t < n; t += 0.17) box(i + t, 0.29, e + 0.13, 0.012, 0.57, 0.01, cf)
      }
      if (t < 20) {
        let n = t - 0.65,
          i = e + 0.07
        for (let n of of) box(t + n * 0.64, r / 2, e, 0.083, r + 0.07, 0.25, cf)
        let a = -1.34,
          o = Math.cos(a),
          s = -Math.sin(a)
        box(n + o * 0.594, 1, i + s * 0.594, 1.19, 2, 0.078, sf, 0.02, a)
        for (let e of [0.5, 1.47])
          box(n + o * 0.594 - 0.045, e, i + s * 0.594 + 0.03, 0.92, 0.76, 0.042, cf, 0, a)
        oval(n + o * 1.05 - 0.075, 0.89, i + s * 1.05 + 0.05, 0.092, 0.092, 0.092, uf)
        for (let e = 0; e < 9; e++) solid(n + o * e * 0.14, i + s * e * 0.14, 0.095, 0.095, 2)
      }
      i = t + 0.66
    }
  }
  ;(partition(5, 1.45, [2.75, 8.77, 14.63], 1.56),
    jf(5.5, 0.99, 5.11, 0.62),
    jf(12.4, 0.99, 5.11, 0.82),
    Df(10.98, 0.76, 5.32, 0.5),
    wall(0.715, 4.35, 1.43, 0.15, 1.65, ff),
    wall(1.43, 5.32, 0.15, 1.94, 1.65, ff),
    wall(0.72, 7.39, 1.44, 0.14, 0.36, ff),
    (room = `South walls`),
    partition(7.9, 0, [2.29, 8.06, 14.36], 2.03))
  for (let [e, t] of [
    [0, 0xb69851],
    [7.3, 9480343],
    [12.6, 0xb49372],
    [20, 0xb99570],
  ])
    wall(e, 10.2, 0.18, 4.6, 2.03, t)
  for (let e = 0; e < 44; e++) {
    let t = 0.1 + 0.164 * e
    Math.abs(t - 2.48) > 0.66 && box(t, 1, 8.01, 0.165, 2, 0.025, e % 2 ? 0xd9aa47 : 8553301)
  }
  ;(box(10.6, 1, 8.015, 3.78, 2, 0.04, 9152922),
    Ff(8.71, 8.044, 3.76, 2),
    (room = `Living room`),
    Ef(4.12, 3.7, 3.17, 2.14, 0xa47b55, 0xd7b181, !0))
  function couch(e, t, n, r, i, a) {
    ;(solid(e, t, n, 1.02), wf(e, t, n, 0.94, 0.23), box(e, 0.34, t, n, 0.37, 1, r, 0.12))
    for (let i of of) box(e + i * (n / 2 - 0.13), 0.59, t, 0.29, 0.5, 1.01, r, 0.115)
    for (let o = 0; o < a; o++) {
      let s = (n - 0.47) / a,
        c = e + (o - (a - 1) / 2) * s
      ;(box(c, 0.56, t + 0.12, s - 0.015, 0.245, 0.83, i, 0.086),
        box(c, 0.86, t - 0.354, s, 0.99, 0.33, r, 0.105, 0, 0, -0.12))
      for (let e of of) oval(c + e * s * 0.22, 0.99, t - 0.175, 0.04, 0.04, 0.03, cf)
    }
  }
  couch(3.98, 1.32, 2.85, 0xc49c70, 0xe1bc8e, 4)
  for (let e of of)
    box(3.98 + e * 0.93, 0.95, 1.52, 0.51, 0.51, 0.23, e < 0 ? 0xb4946d : 0xc57940, 0.07, 0, -e * 0.48)
  ;(box(4.47, 1.19, 1.15, 0.41, 0.47, 0.055, df, 0.02, 0, 0.15),
    couch(6.36, 3.47, 1.19, 8930643, 0xb36979, 1),
    table(4.16, 3.45, 1.3, 0.71, 0.52),
    cylinder(3.8, 0.66, 3.47, 0.17, 0.2, mf),
    box(4.31, 0.58, 3.4, 0.34, 0.04, 0.25, df, 0, 0.49),
    shelves(6.36, 0.47, 1.64, 2.04),
    jf(5.04, 1.73, 0.14, 0.92),
    cylinder(6.48, 2.2, 0.42, 0.39, 0.28, cf, 0.39, 1.3))
  for (let e = 0; e < 18; e++) {
    let t = random() * af * 2
    oval(
      6.48 + 0.28 * Math.cos(t),
      2.43 + random() * 0.22,
      0.42 + 0.25 * Math.sin(t),
      0.4,
      0.15,
      0.16,
      e % 2 ? 7503911 : 4216866,
      t,
    )
  }
  ;(table(0.96, 2.74, 1.21, 0.82, 0.61),
    box(0.95, 1.12, 2.72, 1.11, 0.93, 0.67, cf, 0.08, 0.52),
    box(1.12, 1.13, 3.02, 0.93, 0.79, 0.09, lf, 0.045, 0.52),
    box(1.155, 1.13, 3.078, 0.77, 0.65, 0.1, 7897477, 0.049, 0.52))
  for (let e of of) rod([0.95, 1.56, 2.72], [0.95 + e * 0.31, 2.24, 2.73], lf)
  ;(Df(1.85, 0, 1.58, 2.08),
    solid(1.85, 1.58, 0.31, 0.31),
    (room = `Kitchen`),
    solid(10.52, 0.59, 5.37, 0.95))
  for (let e = 0; e < 2; e++) {
    let t = e ? 0.65 : 1.13,
      n = e ? 1.505 : 0.59
    ;(box(8.39, n, 0.6, 0.91, t, 0.89, 0xeee0c6, 0.083),
      box(8.19, n + 0.07, 1.069, 0.29, 0.043, 0.05, mf, 0.016))
  }
  function counter(e, t, n) {
    ;(box(e, 0.455, t, n, 0.91, 0.79, hf, 0.029), box(e, 0.946, t, n + 0.05, 0.098, 0.86, 0xe1c8a7, 0.018))
    for (let r of of)
      (box(e + r * n * 0.244, 0.464, t + 0.402, n * 0.475, 0.787, 0.045, 6721416, 0.017),
        oval(e + r * 0.086, 0.69, t + 0.45, 0.049, 0.092, 0.057, uf))
  }
  ;(counter(9.4, 0.56, 0.99), counter(10.46, 0.56, 1.1), counter(11.69, 0.56, 1.32))
  function zf(e, t, n, r) {
    ;(box(e, n, t, r, 0.058, 0.52, mf, 0.024),
      box(e, n + 0.03, t, r * 0.88, 0.037, 0.436, 5855060, 0.015),
      box(e, n + 0.054, t, r * 0.78, 0.02, 0.345, 0xb7ae96),
      rod([e, n, t - 0.28], [e, n + 0.32, t - 0.28], mf, 0.03),
      rod([e, n + 0.32, t - 0.28], [e, n + 0.32, t - 0.07], mf, 0.029))
    for (let r of of) cylinder(e + r * 0.155, n + 0.078, t - 0.28, 0.075, 0.096, mf)
  }
  ;(zf(10.46, 0.61, 1, 0.97),
    box(12.86, 0.51, 0.62, 0.91, 1, 0.87, pf, 0.046),
    box(12.86, 0.43, 1.068, 0.69, 0.41, 0.026, lf),
    box(12.86, 0.67, 1.12, 0.67, 0.043, 0.066, mf))
  for (let e of of)
    for (let t of of)
      (cylinder(12.86 + e * 0.215, 1.022, 0.62 + t * 0.212, 0.313, 0.027, lf),
        cylinder(12.86 + e * 0.215, 1.04, 0.62 + t * 0.212, 0.174, 0.018, mf),
        oval(12.86 + e * (t > 0 ? 0.3 : 0.1), 0.825, 1.069, 0.084, 0.084, 0.06, lf))
  for (let e of [0, 1, 2]) {
    let t = 11.76 + e * 0.48
    if ((box(t, 1.994, 0.368, 0.467, 0.81, 0.445, hf, 0.02), e))
      oval(t - 0.13, 1.749, 0.608, 0.059, 0.085, 0.057, uf)
    else {
      box(t, 1.99, 0.605, 0.434, 0.692, 0.034, lf)
      for (let e = 0; e < 2; e++)
        for (let n of of)
          cylinder(t + n * 0.107, 1.795 + e * 0.302, 0.66, 0.146, 0.219, n < 0 ? 0xa54b35 : df)
    }
  }
  ;(table(10.64, 3.47, 1.65, 1.3), box(10.64, 0.758, 3.47, 1.7, 0.167, 1.35, 0xe7b598, 0.055))
  for (let e = -7; e <= 7; e++)
    (box(10.64 + e * 0.11, 0.846, 3.47, 0.026, 0.007, 1.31, 0xb7604a),
      Math.abs(e) < 6 && box(10.64, 0.849, 3.47 + e * 0.11, 1.65, 0.007, 0.027, df))
  cylinder(10.64, 0.905, 3.47, 0.24, 0.13, sf, 0.24, 1.55)
  for (let e = -1; e <= 1; e++) oval(10.64 + e * 0.082, 0.99, 3.47, 0.143, 0.119, 0.124, 0xe7a23b)
  function Bf(e, t, n) {
    ;(solid(e, t, 0.5, 0.49),
      wf(e, t, 0.49, 0.49, 0.455),
      box(e, 0.471, t, 0.5, 0.1, 0.48, 0xac4736, 0.036, n))
    for (let r of of) {
      let i = e + 0.22 * Math.sin(n),
        a = t + 0.22 * Math.cos(n)
      ;(rod(
        [i + r * 0.2 * Math.cos(n), 0.43, a - r * 0.2 * Math.sin(n)],
        [i + r * 0.2 * Math.cos(n), 1.02, a - r * 0.2 * Math.sin(n)],
        mf,
      ),
        box(i, 0.956, a, 0.48, 0.29, 0.074, 0xa84837, 0.035, n))
    }
  }
  for (let e of of) (Bf(10.64 + e * 1.074, 3.47, (e * af) / 2), Bf(10.64, 3.47 + e * 0.922, e > 0 ? 0 : af))
  ;(box(13.127, 0.329, 3.68, 0.429, 0.66, 0.489, mf, 0.049),
    box(13.127, 0.68, 3.68, 0.452, 0.085, 0.532, lf, 0.04),
    solid(13.127, 3.68, 0.45, 0.53))
  function bed(e, t, n, r, i, a) {
    ;(solid(e, t, n, 2.7),
      wf(e, t, n, 2.67, 0.337),
      box(e, 0.34, t, n, 0.254, 2.66, cf, 0.043),
      box(e, 0.57, t, n, 0.32, 2.6, pf, 0.112),
      box(e, 0.74, t + 0.317, n + 0.025, 0.212, 1.974, r, 0.08))
    for (let r of n > 1.5 ? [-1, 1] : [0])
      box(e + r * n * 0.22, 0.815, t - 0.923, n > 1.5 ? n * 0.42 : n * 0.8, 0.223, 0.57, df, 0.094, r * 0.07)
    for (let r of of) {
      let i = r < 0 ? 1.17 : 0.75
      for (let a of of) cylinder(e + a * n * 0.488, i / 2, t + r * 1.34, 0.081, i, cf)
      if ((box(e, i - 0.05, t + r * 1.34, n, 0.091, 0.085, sf, 0.04), a))
        for (let a = -2; a <= 2; a++) cylinder(e + a * n * 0.148, i / 2, t + r * 1.34, 0.039, i - 0.08, cf)
      else box(e, i * 0.6, t + r * 1.34, n, i * 0.68, 0.1, sf, 0.038)
    }
    box(e, 0.863, t - 0.594, n, 0.059, 0.2, i, 0.022)
    for (let r = 0; r < 12; r++)
      (box(e, 0.849, t - 0.462 + r * 0.144, n * 0.94, 0.008, a ? 0.028 : 0.009, i),
        r < n / 0.148 && box(e - n * 0.44 + r * 0.133, 0.854, t + 0.36, a ? 0.029 : 0.009, 0.007, 1.8, i))
  }
  function Hf(e, t, n, r, i) {
    ;(solid(e, t, n, r),
      wf(e, t, n, r, 0.2),
      box(e, i / 2 + 0.08, t, n, i - 0.16, r, cf),
      box(e, i, t, n + 0.07, 0.07, r + 0.06, sf))
    for (let a of of)
      (box(e + a * n * 0.243, i * 0.52, t + r / 2, n * 0.474, i - 0.23, 0.058, sf),
        oval(e + a * 0.075, i * 0.51, t + r / 2 + 0.04, 0.061, 0.087, 0.043, uf))
  }
  ;((room = `Main bedroom`),
    bed(16.55, 2.12, 2.07, 0xd69b43, 0xeab766, !1),
    Of(14.67, 0.624, 1.16, 1.34),
    jf(14.41, 1.59, 0.54, 0.45),
    box(14.89, 1.508, 0.619, 0.47, 0.312, 0.284, cf, 0.04),
    box(14.89, 1.54, 0.772, 0.39, 0.118, 0.015, df),
    Of(18.04, 0.83, 0.664, 0.624, 2),
    Df(18.04, 0.66, 0.84, 0.89),
    Hf(19.279, 1.87, 0.92, 1.99, 2.12),
    Ef(14.83, 2.89, 0.78, 1.84, 0xa3724f, 0xd6ac75))
  for (let e = 0; e < 5; e++) random()
  ;(kf(19.38, 0, 4.02, 0.77, 0.41, 0.576), solid(19.38, 4.02, 0.77, 0.58), (room = `Twin bedroom`))
  for (let e of of) {
    bed(4.5 + e, 10.28, 1.05, e < 0 ? 5402260 : 0xa44130, 0xefce9e, !0)
    for (let e = 0; e < 10; e++) random()
  }
  for (let e = 0; e < 7; e++) random()
  ;(shelves(0.9, 9, 1.24, 1.54, 3),
    cylinder(0.89, 1.71, 9, 0.07, 0.29, cf),
    oval(0.89, 1.97, 9, 0.53, 0.53, 0.53, 5666960))
  for (let e = 0; e < 6; e++)
    oval(0.9 + 0.18 * Math.cos(e), 1.912 + random() * 0.19, 9 + 0.2 * Math.sin(e), 0.15, 0.16, 0.12, 0xada053)
  ;(table(1.39, 10.64, 1.03, 0.845),
    box(1.62, 0.821, 10.6, 0.43, 0.03, 0.28, df, 0, 0.55),
    Bf(2.07, 10.78, 1.57),
    Ef(4.25, 11.43, 1.08, 0.93, 5464696, 7635857, !0),
    kf(5.57, 0, 11.77, 0.72, 0.46, 0.556),
    solid(5.57, 11.77, 0.72, 0.55),
    oval(2.61, 0.241, 11.45, 0.34, 0.41, 0.32, 0xb37b43),
    oval(2.61, 0.52, 11.45, 0.336, 0.33, 0.302, 0xc48b50))
  for (let e of of) {
    ;(oval(2.61 + e * 0.14, 0.645, 11.45, 0.128, 0.124, 0.117, sf),
      oval(2.61 + e * 0.068, 0.53, 11.59, 0.04, 0.04, 0.04, lf),
      oval(2.61 + e * 0.161, 0.116, 11.58, 0.184, 0.148, 0.221, sf))
    for (let t of of) oval(6.37 + e * 0.19, 0.109, 11.18 + t * 0.15, 0.156, 0.165, 0.086, lf)
  }
  ;(box(6.37, 0.196, 11.18, 0.56, 0.16, 0.296, 0xb63225, 0.045),
    box(6.42, 0.309, 11.18, 0.282, 0.156, 0.245, 0xd35330, 0.03))
  for (let e = 0; e < 3; e++)
    box(3 + e * 0.158, 0.078, 11.68 + random() * 0.19, 0.15, 0.151, 0.148, [uf, hf, sf][e], 0, random())
  function Uf(e, t) {
    ;(solid(e, t, 0.58, 0.89),
      cylinder(e, 0.182, t, 0.379, 0.371, pf, 0.52),
      oval(e, 0.36, t, 0.612, 0.39, 0.737, df),
      cylinder(e, 0.531, t, 0.567, 0.068, pf, 0.698),
      cylinder(e, 0.569, t, 0.412, 0.016, 7823953, 0.527),
      box(e, 0.669, t - 0.344, 0.556, 0.531, 0.243, pf, 0.056),
      box(e, 0.95, t - 0.345, 0.586, 0.056, 0.27, df, 0.024))
  }
  ;(Uf(0.707, 5.53),
    (room = `Bathroom`),
    Uf(11.96, 9.83),
    counter(10.49, 8.54, 1.57),
    solid(10.49, 8.54, 1.57, 0.84),
    zf(10.29, 8.58, 1, 0.91),
    box(10.28, 1.539, 8.119, 0.682, 0.812, 0.069, uf, 0.033),
    box(10.28, 1.539, 8.16, 0.596, 0.716, 0.031, 8689308),
    box(11.775, 1.72, 8.08, 0.442, 0.364, 0.061, cf))
  for (let e = 0; e < 7; e++) box(11.6 + e * 0.057, 1.72, 8.119, 0.018, 0.323, 0.03, mf)
  ;(box(9.21, 1.27, 8.171, 0.533, 0.82, 0.09, pf, 0.041),
    rod([8.856, 1.68, 8.175], [9.56, 1.68, 8.175], uf, 0.028),
    Ef(10.08, 10.643, 1.551, 1.394, 3435881, 6394762, !0),
    solid(8.09, 10.622, 1.024, 2.263),
    box(8.09, 0.319, 10.622, 1.02, 0.62, 2.27, pf, 0.2),
    box(8.09, 0.607, 10.622, 0.846, 0.075, 2.065, 0xb9a991, 0.037),
    box(8.09, 0.648, 10.622, 0.743, 0.037, 1.89, 0xe6d5b9, 0.017),
    rod([7.54, 1.937, 9.56], [8.81, 1.937, 9.56], mf),
    rod([8.81, 1.937, 9.56], [8.81, 1.937, 11.52], mf))
  for (let e = 0; e < 8; e++)
    box(8.81 + (e % 2) * 0.025, 1.23, 9.601 + 0.109 * e, 0.09, 1.4, 0.144, e % 2 ? df : pf, 0.039)
  ;((room = `Storeroom`),
    table(13.17, 10.24, 0.591, 2.47, 1.02),
    shelves(16.17, 9.14, 2.55, 1.796, 3, !0),
    Hf(19.21, 10.06, 1.04, 1.75, 2.033),
    jf(18.13, 1.191, 8.071, 0.69),
    Ef(16.21, 11.03, 1.86, 1.345, 0xb78e64, 8410164))
  for (let e = 0; e < 2; e++)
    (kf(18.214, 0, 10.12 + e * 0.693, 0.731, 0.572, 0.608, e ? 6186054 : sf),
      solid(18.214, 10.12 + e * 0.693, 0.731, 0.608))
  ;((room = `Shelter hatch`),
    solid(18.03, 6.32, 1.57, 1.726),
    box(18.03, 0.035, 6.32, 1.59, 0.078, 1.733, 2432795))
  for (let e of of) {
    for (let t = 0; t < 12; t++) {
      let n = t % 2 ? 2368032 : 0xffbb18
      ;(box(17.328 + t * 0.128, 0.082, 6.32 + e * 0.794, 0.129, 0.034, 0.123, n),
        box(18.03 + e * 0.731, 0.082, 5.64 + t * 0.12, 0.122, 0.035, 0.121, n))
    }
    rod([18.14 + e * 0.196, 0.09, 5.686], [18.14 + e * 0.196, 0.09, 6.948], mf, 0.027)
  }
  for (let e = 0; e < 6; e++) box(18.14, 0.098, 5.79 + e * 0.2, 0.423, 0.03, 0.035, 6773067)
  box(19.04, 0.739, 6.32, 1.472, 0.09, 1.607, mf, 0.029, 0, 1.225)
  for (let e of of) box(19.04, 0.739, 6.32 + e * 0.75, 1.475, 0.132, 0.055, lf, 0, 0, 1.225)
  ;((room = `Facade`), wall(10, 12.5, 20, 0.22, 1.78, 0xb49777))
  for (let e = 0; e < 11; e++) box(10, 0.079 + e * 0.157, 12.629, 20, 0.145, 0.062, 0xc2a483)
  for (let e of [2.66, 6.03, 13.73, 17.14]) windowFrame(e, 12.709, 1.003, 1.127, 0.949)
  ;(box(10, 0.89, 12.723, 1.216, 1.84, 0.121, df), box(10, 0.877, 12.804, 1.012, 1.745, 0.068, cf))
  for (let e of of)
    for (let t of of) box(10 + e * 0.22, 0.884 + t * 0.397, 12.852, 0.38, 0.696, 0.055, sf, 0.02)
  ;(oval(9.61, 0.878, 12.91, 0.091, 0.093, 0.09, uf), box(10, 1, 12.913, 0.259, 0.077, 0.03, uf))
  for (let e = 0; e < 3; e++) box(10, -0.11 - e * 0.087, 12.941 + e * 0.238, 1.45, 0.204, 0.427, 0xb19b83)
  box(10, -0.409, 6.51, 21.36, 0.23, 14.31, 9011268, 0.092)
  for (let e of [4.8, 8.32, 11.97, 15.51])
    for (let t = 0; t < 49; t++) {
      let n = random() * 6.28,
        r = random() * 0.55
      paint(
        new IcosahedronGeometry(0.125 + random() * 0.124, 0),
        [7565852, 9605427, 5857574, 4803612][t % 4],
        e + r * Math.cos(n),
        0.08 + random() * 0.428 - r * 0.576,
        12.97 + r * 0.69 * Math.sin(n),
      )
    }
  for (let [e, t] of batches) {
    let n = new Mesh(mergeGeometries(t), material)
    ;((n.name = e), (n.castShadow = n.receiveShadow = !0), building.add(n))
  }
  batches.clear()
  return { building, blocks, lights, material }
}
