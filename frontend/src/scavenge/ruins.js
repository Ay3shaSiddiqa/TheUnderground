// Geometry and seeded palette extracted from the supplied JuniperRuins.html scene.
// The viewer, embedded engine and physics WASM are intentionally excluded.
import {
  DodecahedronGeometry,
  BufferGeometry,
  Float32BufferAttribute,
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
export function createRuins() {
  var building = new Group(),
    blocks = [],
    lights = []
  building.name = `Juniper Ruins`
  var of = 831,
    random = () => (of = (of * 16807) % 0x7fffffff) / 0x7fffffff,
    sf = Math.PI,
    cf = [-1, 1],
    lf = 9524784,
    uf = 6502687,
    df = 3745055,
    ff = 0xd39a47,
    pf = 0xffe5bc,
    mf = 0xe2c19f,
    hf = 0xfff1da,
    gf = 8419697,
    _f = 5671042,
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
    for (let n = 0; n < c; n++) {
      let r = e.attributes.position.getX(n),
        i = e.attributes.position.getY(n),
        a = e.attributes.position.getZ(n),
        o = Math.max(
          0,
          1 -
            Math.min(
              Math.hypot(r - 6, a - 1),
              Math.hypot(r - 12.7, a - 1.4),
              Math.hypot(r - 18.9, a - 4),
              Math.hypot(r - 5.9, a - 10.1),
              Math.hypot(r - 16.9, a - 9.5),
              Math.hypot(r - 1, a - 8.3),
            ) /
              2.28 +
            0.12 * Math.sin(r * 8 + i * 3) * Math.cos(a * 6 - i * 2),
        ),
        s = l.clone()
      ;(room !== `Shelter hatch` &&
        t !== 0xff6925 &&
        t !== 0xffaf45 &&
        (s.lerp(new Color(7825244), 0.112).multiplyScalar(0.81),
        s.lerp(new Color(2169885), Math.min(0.98, o * 1.36)),
        i > 1.5 && s.multiplyScalar(0.8)),
        s.toArray(u, n * 3))
    }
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
    blocks.push({ room, id: `solid` + blocks.length, x: e, y: i / 2, z: t, w: n, h: i, d: r })
  }
  function Ef(e, t, n, r, i) {
    for (let a of cf)
      for (let o of cf) box(e + a * (n / 2 - 0.075), i / 2, t + o * (r / 2 - 0.075), 0.075, i, 0.075, uf)
  }
  function Df(e, t, n, r, i = 0.76) {
    ;(solid(e, t, n, r),
      Ef(e, t, n, r, i),
      box(e, i - 0.095, t, n - 0.06, 0.16, r - 0.06, uf),
      box(e, i, t, n, 0.08, r, lf, 0.02))
  }
  function Of(e, t, n, r, i, a, o = !1) {
    for (let [s, c] of [i, a, i, a, i].entries()) {
      let i = 1 - [0, 0.045, 0.085, 0.22, 0.27][s]
      o
        ? cylinder(e, 0.012 + s * 0.005, t, n * i, 0.012, c, r * i)
        : box(e, 0.012 + s * 0.005, t, n * i, 0.012, r * i, c)
    }
  }
  function kf(e, t, n, r, i = 3, a = lf) {
    ;(solid(e, t, n, 0.64),
      Ef(e, t, n, 0.6, 0.18),
      box(e, r / 2 + 0.05, t, n, r - 0.1, 0.62, uf),
      box(e, r, t, n + 0.05, 0.07, 0.69, a))
    for (let o = 0; o < i; o++) {
      let s = (r - 0.15) / i,
        c = 0.12 + s * (o + 0.5)
      box(e, c, t + 0.32, n - 0.08, s - 0.025, 0.06, a, 0.015)
      for (let r of n > 1 ? cf : [0]) oval(e + r * n * 0.27, c, t + 0.38, 0.067, 0.067, 0.064, ff)
    }
  }
  function Af(e, t, n, r, i, a, o = 0xa97543) {
    ;(box(e, t + i / 2, n, r, i, a, o, 0.025), box(e, t + i * 0.72, n, r + 0.012, 0.022, a + 0.012, df))
    for (let o of cf) box(e + r * o * 0.32, t + i / 2, n, 0.052, i + 0.015, a + 0.02, uf)
    box(e, t + i * 0.65, n + a / 2, 0.08, 0.12, 0.035, ff)
  }
  function jf(e, t, n, r, i = 4, a = !1) {
    ;(solid(e, t, n, 0.51), box(e, r / 2, t - 0.21, n, r, 0.07, df))
    for (let i of cf) box(e + i * (n / 2 - 0.04), r / 2, t, 0.085, r, 0.52, uf)
    for (let o = 0; o <= i; o++) {
      let s = 0.11 + (o * (r - 0.11)) / i
      if ((box(e, s, t, n + 0.03, 0.073, 0.55, lf), o === i)) break
      if (a && o < 2)
        for (let r = -1; r <= 1; r++)
          Af(e + r * n * 0.31, s + 0.04, t + 0.02, n * 0.26, 0.32, 0.41, r === 1 ? 7760210 : 0xa67544)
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
            box(i, s + 0.11, t + 0.185, 0.1, 0.016, 0.01, ff))
        }
    }
  }
  function Mf(e, t, n, r) {
    ;(box(e, t, n, r, r * 0.6, 0.06, uf),
      box(e, t, n + 0.04, r * 0.88, r * 0.48, 0.03, ff),
      box(e, t, n + 0.061, r * 0.81, r * 0.41, 0.02, 0xadc1bb),
      oval(e + 0.16 * r, t + 0.08 * r, n + 0.079, r * 0.1, r * 0.1, 0.014, pf))
    for (let i of cf)
      oval(e + i * r * 0.14, t - 0.09 * r, n + 0.08, r * 0.5, r * 0.19, 0.02, i < 0 ? 6779464 : 8553556)
    box(e, t - 0.15 * r, n + 0.095, r * 0.8, r * 0.09, 0.01, 6584694)
  }
  function Nf(e, t, n = 1.65, r = 1.58, i = 1.35) {
    ;(box(e, n, t, r + 0.15, i + 0.14, 0.09, uf), box(e, n, t + 0.05, r, i, 0.06, 2170403))
    for (let a of [-1, 0, 1])
      (box(e + (a * r) / 2, n, t + 0.1, 0.055, i, 0.07, pf),
        box(e, n + (a * i) / 2, t + 0.1, r + 0.08, 0.06, 0.07, pf))
    for (let i of cf) box(e, n, t + 0.145, r * 0.85, 0.117, 0.053, uf, 0, 0, i * 0.42)
  }
  box(10, -0.14, 6.25, 20.25, 0.26, 12.72, uf)
  for (let [e, t, n, r, i] of [
    [3.8, 2.5, 7.6, 5, 9860446],
    [16.8, 2.5, 6.4, 5, 9659737],
    [10, 6.45, 20, 2.9, 0x99473a],
    [3.65, 10.2, 7.3, 4.6, 6910341],
    [16.3, 10.2, 7.4, 4.6, 7890019],
  ])
    box(e, -0.02, t, n, 0.04, r, i)
  function Pf(e, t, n, r, i, a, o) {
    box(e + n / 2, -0.016, t + r / 2, n, 0.03, r, 9995895)
    for (let s = 0; s < i; s++)
      for (let c = 0; c < a; c++) {
        let l = e + (n * s) / i,
          u = t + (r * c) / a
        ;(box(l + n / i / 2, 0, u + r / a / 2, n / i - 0.014, 0.012, r / a - 0.014, o ? 0xe8d4ad : 0xe3d6bf),
          s && c && o && box(l, 0.01, u, 0.124, 0.009, 0.124, 3686463, 0, sf / 4))
      }
  }
  ;(Pf(7.6, 0, 6, 5, 12, 10, !0), Pf(7.3, 7.9, 5.3, 4.6, 16, 14), Pf(0, 4.4, 1.43, 3, 5, 10))
  var Ff = 2367264,
    If = 0x9b563c,
    Lf = 7693915
  function Rf(e, t, n, r, i, a) {
    let o = n > r,
      s = Math.max(n, r),
      c = Math.ceil(s / 0.235),
      l = s / c,
      u = []
    for (let n = 0; n <= c; n++) {
      let r = n / c,
        a = e + (o ? (r - 0.5) * s : 0),
        l = t + (o ? 0 : (r - 0.5) * s),
        d =
          0.71 +
          0.34 * Math.sin(a * 1.75 + l * 2.35) +
          0.16 * Math.cos(a * 3.25 - l * 3.12) +
          0.26 * (random() - 0.5)
      ;(t === 0 && (d = Math.max(d, ...[2.72, 10.18, 16.58].map((e) => 1.23 - Math.abs(a - e) * 0.41))),
        t === 12.5 && (d = Math.max(d, ...[2.66, 10, 17.14].map((e) => 1.5 - Math.abs(a - e) * 0.69))),
        t === 7.9 && a > 9.6 && a < 10.95 && (d = 1),
        u.push(Math.max(0.22, Math.min(1, d)) * i))
    }
    solid(e, t, n, r, Math.max(...u))
    for (let d = 0; d < c; d++) {
      let c = (d + 0.5) * l - s / 2,
        f = e + (o ? c : 0),
        p = t + (o ? 0 : c),
        m = u[d],
        h = u[d + 1],
        g = Math.min(m, h),
        _ = g < i - 0.01,
        v = new BoxGeometry(o ? l : n, 1, o ? r : l),
        y = v.attributes.position
      for (let e = 0; e < y.count; e++)
        y.setY(e, y.getY(e) > 0 ? ((o ? y.getX(e) : y.getZ(e)) < 0 ? m : h) : 0)
      if ((v.computeVertexNormals(), paint(v, a, f, 0, p), _)) {
        let e = Math.ceil(l / 0.11)
        for (let t = 0; t < e; t++) {
          let n = (t + 0.5) / e,
            r = (n - 0.5) * l
          paint(
            new DodecahedronGeometry(0.11, 0).scale(o ? 0.78 : 1, 0.55 + random() * 0.55, o ? 1 : 0.78),
            [If, Ff, Lf, 0xcca477][Math.floor(random() * 4)],
            f + (o ? r : 0),
            m + (h - m) * n,
            p + (o ? 0 : r),
            random(),
            random(),
          )
        }
        random() < 0.14 &&
          box(f, (m + h) / 2 + 0.09, p, 0.064, 0.28 + random() * 0.42, 0.058, Ff, 0, 0, random() * 0.6 - 0.3)
        for (let e = 0; e < 2; e++)
          if (g > 0.34 && random() < 0.66)
            for (let t of cf)
              box(
                f + (o ? 0 : t * (n / 2 + 0.004)),
                g - 0.13 - e * 0.115,
                p + (o ? t * (r / 2 + 0.004) : 0),
                o ? l - 0.012 : 0.021,
                0.096,
                o ? 0.021 : l - 0.012,
                random() < 0.44 ? If : uf,
              )
      } else box(f, i + 0.02, p, o ? l : n + 0.025, 0.058, o ? r + 0.025 : l, 0xb59777)
      if (
        (t === 5 &&
          g > 0.4 &&
          box(f, Math.min(0.28, g * 0.4), p + 0.098, l - 0.009, Math.min(0.56, g * 0.8), 0.034, lf),
        t === 7.9 &&
          f < 7.3 &&
          box(f, g * 0.46, p + 0.099, l - 0.008, g * 0.92, 0.025, d % 2 ? 0xd9aa47 : 8553301),
        t === 12.5)
      )
        for (let e = 0.08; e < g - 0.07; e += 0.16) box(f, e, 12.625, l, 0.145, 0.04, 0xb99774)
    }
  }
  function zf(e, t, n, r) {
    for (let i = 0; i < r; i++) {
      let r = random() * sf * 2,
        a = random() ** 0.72 * n,
        o = e + Math.cos(r) * a,
        s = t + Math.sin(r) * a * 0.72,
        c = (0.04 + random() * 0.18) * (1 - (a / n) * 0.74)
      if (o < -0.3 || o > 20.3 || s < -0.25 || s > 12.64 || (o > 17 && o < 19.9 && s > 5 && s < 7.5)) continue
      if (c > 0.155) solid(o, s, c * 1.7, c * 1.4, c)
      let l = [Ff, Lf, If, 0xc6a37c, uf, 4470583][Math.floor(random() * 6)]
      i % 4 == 0
        ? box(o, c * 0.44, s, c * 1.94, c * 0.81, c, l, 0, r, random() * 0.36)
        : paint(new IcosahedronGeometry(c, 0).scale(1.4, 0.86, 1), l, o, c * 0.39, s, r, random())
    }
  }
  function Bf(e, t, n) {
    for (let r = 0; r < 4; r++) {
      let i = [],
        a = []
      for (let o = 0; o < 35; o++) {
        let s = (o * sf * 2) / 35,
          c = n * (1 - r * 0.195) * (0.69 + random() * 0.45)
        ;(i.push(e + Math.sin(s) * c, 0.018 + r * 0.003, t + Math.cos(s) * c * 0.73),
          a.push(35, o, (o + 1) % 35))
      }
      i.push(e, 0.018 + r * 0.003, t)
      let o = new BufferGeometry()
      ;(o.setAttribute(`position`, new Float32BufferAttribute(i, 3)),
        o.setIndex(a),
        o.computeVertexNormals(),
        paint(o, [6637366, 4731690, 3352357, 2170657][r], 0, 0, 0))
    }
  }
  function Vf(e, t, n, r, i, a) {
    solid(e, t, n, r)
    for (let o of cf) {
      let s = e + o * n * 0.247,
        c = o > 0 ? i * 0.38 : i * 0.69
      box(s, c, t, n * 0.49, 0.094, r, lf, 0.009, o * 0.06, o * a)
      for (let e of cf) box(s + o * n * 0.18, c / 2, t + e * r * 0.39, 0.074, c, 0.078, uf, 0, 0, -o * 0.34)
      for (let e = 0; e < 7; e++)
        box(
          s - o * n * 0.234,
          c - Math.sin(a) * n * 0.23,
          t + (e - 3) * r * 0.131,
          0.12 + random() * 0.22,
          0.061,
          r * 0.08,
          uf,
          0,
          0,
          o * a,
        )
    }
  }
  room = `North walls`
  for (let [e, t, n] of [
    [3.8, 7.6, 0xd9a045],
    [10.6, 6, _f],
    [16.8, 6.4, 0x995e37],
  ])
    Rf(e, 0, t, 0.18, 2.85, n)
  for (let e of [2.72, 10.18, 16.58]) Nf(e, 0.126, 1.91, 1.51, 1.14)
  for (let [e, t] of [
    [0, 0xdba548],
    [7.6, 7772296],
    [13.6, 9593923],
    [20, 9855037],
  ])
    Rf(e, 2.5, 0.17, 5, 2.82, t)
  room = `Hallway`
  for (let e of [0, 20]) Rf(e, 6.45, 0.17, 2.9, 1.58, mf)
  function Hf(e, t, n, r) {
    let i = t
    for (let t of [...n, 20.66]) {
      let n = t - 0.66 - i
      if ((n > 0.01 && Rf(i + n / 2, e, n, 0.18, r, e === 5 ? mf : 0xd5b899), t < 20 && t > 8 && t < 14)) {
        let n = t - 0.65,
          r = e + 0.07,
          i = -1.34,
          a = Math.cos(i),
          o = -Math.sin(i)
        box(n + a * 0.594, 1, r + o * 0.594, 1.19, 2, 0.078, lf, 0.02, i)
        for (let e of [0.5, 1.47])
          box(n + a * 0.594 - 0.045, e, r + o * 0.594 + 0.03, 0.92, 0.76, 0.042, uf, 0, i)
        oval(n + a * 1.05 - 0.075, 0.89, r + o * 1.05 + 0.05, 0.092, 0.092, 0.092, ff)
        for (let e = 0; e < 9; e++) solid(n + a * e * 0.14, r + o * e * 0.14, 0.095, 0.095, 2)
      }
      i = t + 0.66
    }
  }
  ;(Hf(5, 1.45, [2.75, 8.77, 14.63], 1.56),
    Rf(0.715, 4.35, 1.43, 0.15, 1.65, mf),
    Rf(1.43, 5.32, 0.15, 1.94, 1.65, mf),
    Rf(0.72, 7.39, 1.44, 0.14, 0.36, mf),
    (room = `South walls`),
    Hf(7.9, 0, [2.29, 8.06, 14.36], 2.03))
  for (let [e, t] of [
    [0, 0xb69851],
    [7.3, 9480343],
    [12.6, 0xb49372],
    [20, 0xb99570],
  ])
    Rf(e, 10.2, 0.18, 4.6, 2.03, t)
  ;((room = `Living room`), Of(4.12, 3.7, 3.17, 2.14, 0xa47b55, 0xd7b181, !0))
  function Uf(e, t, n, r, i, a) {
    ;(solid(e, t, n, 1.02), Ef(e, t, n, 0.94, 0.23), box(e, 0.34, t, n, 0.37, 1, r, 0.12))
    for (let i of cf) box(e + i * (n / 2 - 0.13), 0.59, t, 0.29, 0.5, 1.01, r, 0.115)
    for (let o = 0; o < a; o++) {
      let s = (n - 0.47) / a,
        c = e + (o - (a - 1) / 2) * s
      if (a > 1 && o === 2) box(c, 0.15, t + 1.25, s, 0.24, 0.83, i, 0.06, 0.6)
      else {
        ;(box(c, 0.56, t + 0.12, s - 0.015, 0.245, 0.83, i, 0.086),
          box(c, 0.86, t - 0.354, s, 0.99, 0.33, r, 0.105, 0, 0, -0.12))
        for (let e of cf) oval(c + e * s * 0.22, 0.99, t - 0.175, 0.04, 0.04, 0.03, uf)
      }
    }
  }
  Uf(3.98, 1.32, 2.85, 0xc49c70, 0xe1bc8e, 4)
  for (let e of cf)
    box(3.98 + e * 0.93, 0.95, 1.52, 0.51, 0.51, 0.23, e < 0 ? 0xb4946d : 0xc57940, 0.07, 0, -e * 0.48)
  ;(Uf(6.36, 3.47, 1.19, 8930643, 0xb36979, 1),
    Vf(4.16, 3.45, 1.3, 0.71, 0.52, 0.32),
    jf(6.36, 0.47, 1.64, 0.91, 2),
    box(6.36, 0.69, 0.91, 1.44, 0.08, 0.5, lf, 0, 0.16, 0.69),
    Df(0.96, 2.74, 1.21, 0.82, 0.61),
    box(0.95, 1.12, 2.72, 1.11, 0.93, 0.67, uf, 0.08, 0.52),
    box(1.12, 1.13, 3.02, 0.93, 0.79, 0.09, df, 0.045, 0.52),
    box(1.155, 1.13, 3.078, 0.77, 0.65, 0.1, 7897477, 0.049, 0.52))
  for (let e of cf) rod([0.95, 1.56, 2.72], [0.95 + e * 0.31, 2.24, 2.73], df)
  ;((room = `Kitchen`), solid(10.52, 0.59, 5.37, 0.95))
  for (let e = 0; e < 2; e++) {
    let t = e ? 0.65 : 1.13,
      n = e ? 1.505 : 0.59
    ;(box(8.39, n, 0.6, 0.91, t, 0.89, 0xeee0c6, 0.083),
      box(8.19, n + 0.07, 1.069, 0.29, 0.043, 0.05, gf, 0.016))
  }
  function Wf(e, t, n) {
    ;(box(e, 0.455, t, n, 0.91, 0.79, _f, 0.029), box(e, 0.946, t, n + 0.05, 0.098, 0.86, 0xe1c8a7, 0.018))
    for (let r of cf)
      (box(e + r * n * 0.244, 0.464, t + 0.402, n * 0.475, 0.787, 0.045, 6721416, 0.017),
        oval(e + r * 0.086, 0.69, t + 0.45, 0.049, 0.092, 0.057, ff))
  }
  ;(Wf(9.4, 0.56, 0.99), Wf(10.46, 0.56, 1.1), Wf(11.69, 0.56, 1.32))
  function Gf(e, t, n, r) {
    ;(box(e, n, t, r, 0.058, 0.52, gf, 0.024),
      box(e, n + 0.03, t, r * 0.88, 0.037, 0.436, 5855060, 0.015),
      box(e, n + 0.054, t, r * 0.78, 0.02, 0.345, 0xb7ae96),
      rod([e, n, t - 0.28], [e, n + 0.32, t - 0.28], gf, 0.03),
      rod([e, n + 0.32, t - 0.28], [e, n + 0.32, t - 0.07], gf, 0.029))
    for (let r of cf) cylinder(e + r * 0.155, n + 0.078, t - 0.28, 0.075, 0.096, gf)
  }
  ;(Gf(10.46, 0.61, 1, 0.97),
    box(12.86, 0.51, 0.62, 0.91, 1, 0.87, hf, 0.046),
    box(12.86, 0.43, 1.068, 0.69, 0.41, 0.026, df),
    box(12.86, 0.67, 1.12, 0.67, 0.043, 0.066, gf))
  for (let e of cf)
    for (let t of cf)
      (cylinder(12.86 + e * 0.215, 1.022, 0.62 + t * 0.212, 0.313, 0.027, df),
        cylinder(12.86 + e * 0.215, 1.04, 0.62 + t * 0.212, 0.174, 0.018, gf),
        oval(12.86 + e * (t > 0 ? 0.3 : 0.1), 0.825, 1.069, 0.084, 0.084, 0.06, df))
  Vf(10.64, 3.47, 1.65, 1.3, 0.76, 0.56)
  for (let e = 0; e < 6; e++) box(10.2, 0.55, 3 + e * 0.18, 0.76, 0.03, 0.078, 0xc97057, 0, 0.06, -0.56)
  function Kf(e, t, n) {
    ;(solid(e, t, 0.5, 0.49),
      Ef(e, t, 0.49, 0.49, 0.455),
      box(e, 0.471, t, 0.5, 0.1, 0.48, 0xac4736, 0.036, n))
    for (let r of cf) {
      let i = e + 0.22 * Math.sin(n),
        a = t + 0.22 * Math.cos(n)
      ;(rod(
        [i + r * 0.2 * Math.cos(n), 0.43, a - r * 0.2 * Math.sin(n)],
        [i + r * 0.2 * Math.cos(n), 1.02, a - r * 0.2 * Math.sin(n)],
        gf,
      ),
        box(i, 0.956, a, 0.48, 0.29, 0.074, 0xa84837, 0.035, n))
    }
  }
  ;(Kf(9.565, 3.47, -sf / 2), Kf(10.64, 4.392, 0))
  for (let [e, t] of [
    [12.1, 3.47],
    [10.64, 2.24],
  ]) {
    solid(e, t, 0.51, 0.3, 0.55)
    box(e, 0.29, t, 0.51, 0.49, 0.09, 0xa4482f, 0.024, 0.18, 0.21)
    for (let n of cf) rod([e + n * 0.22, 0.05, t - 0.47], [e + n * 0.22, 0.15, t + 0.39], gf, 0.034)
    box(e, 0.079, t - 0.39, 0.5, 0.065, 0.28, 0xab4431, 0.013, 0.18)
  }
  ;(box(13.127, 0.329, 3.68, 0.429, 0.66, 0.489, gf, 0.049),
    box(13.127, 0.68, 3.68, 0.452, 0.085, 0.532, df, 0.04),
    solid(13.127, 3.68, 0.45, 0.53))
  function qf(e, t, n, r, i, a) {
    ;(solid(e, t, n, 2.7),
      Ef(e, t, n, 2.67, 0.337),
      box(e, 0.34, t, n, 0.254, 2.66, uf, 0.043),
      box(e, 0.57, t, n, 0.32, 2.6, hf, 0.112),
      box(e, 0.74, t + 0.317, n + 0.025, 0.212, 1.974, r, 0.08))
    for (let r of n > 1.5 ? [-1, 1] : [0])
      box(e + r * n * 0.22, 0.815, t - 0.923, n > 1.5 ? n * 0.42 : n * 0.8, 0.223, 0.57, pf, 0.094, r * 0.07)
    for (let r of cf) {
      if (r === 1 && e > 5) continue
      let i = r < 0 ? 1.17 : 0.75
      for (let a of cf) cylinder(e + a * n * 0.488, i / 2, t + r * 1.34, 0.081, i, uf)
      if ((box(e, i - 0.05, t + r * 1.34, n, 0.091, 0.085, lf, 0.04), a))
        for (let a = -2; a <= 2; a++) cylinder(e + a * n * 0.148, i / 2, t + r * 1.34, 0.039, i - 0.08, uf)
      else box(e, i * 0.6, t + r * 1.34, n, i * 0.68, 0.1, lf, 0.038)
    }
    box(e, 0.863, t - 0.594, n, 0.059, 0.2, i, 0.022)
    for (let r = 0; r < 12; r++)
      (box(e, 0.849, t - 0.462 + r * 0.144, n * 0.94, 0.008, a ? 0.028 : 0.009, i),
        r < n / 0.148 && box(e - n * 0.44 + r * 0.133, 0.854, t + 0.36, a ? 0.029 : 0.009, 0.007, 1.8, i))
  }
  function Jf(e, t, n, r, i) {
    ;(solid(e, t, n, r),
      Ef(e, t, n, r, 0.2),
      box(e, i / 2 + 0.08, t, n, i - 0.16, r, uf),
      box(e, i, t, n + 0.07, 0.07, r + 0.06, lf))
    for (let a of cf)
      (box(e + a * n * 0.243, i * 0.52, t + r / 2, n * 0.474, i - 0.23, 0.058, lf),
        oval(e + a * 0.075, i * 0.51, t + r / 2 + 0.04, 0.061, 0.087, 0.043, ff))
  }
  ;((room = `Main bedroom`),
    qf(16.55, 2.12, 2.07, 0xd69b43, 0xeab766, !1),
    kf(14.67, 0.624, 1.16, 1.34),
    Mf(14.41, 1.59, 0.54, 0.45),
    box(14.89, 1.508, 0.619, 0.47, 0.312, 0.284, uf, 0.04),
    box(14.89, 1.54, 0.772, 0.39, 0.118, 0.015, pf),
    kf(18.04, 0.83, 0.664, 0.624, 2),
    Jf(19.279, 1.87, 0.92, 1.99, 2.12),
    Of(14.83, 2.89, 0.78, 1.84, 0xa3724f, 0xd6ac75))
  for (let e = 0; e < 5; e++) random()
  ;(Af(19.38, 0, 4.02, 0.77, 0.41, 0.576), solid(19.38, 4.02, 0.77, 0.58), (room = `Twin bedroom`))
  for (let e of cf) {
    qf(4.5 + e, 10.28, 1.05, e < 0 ? 5402260 : 0xa44130, 0xefce9e, !0)
    for (let e = 0; e < 10; e++) random()
  }
  for (let e = 0; e < 7; e++) random()
  ;(jf(0.9, 9, 1.24, 1.54, 3),
    cylinder(0.89, 1.71, 9, 0.07, 0.29, uf),
    oval(0.89, 1.97, 9, 0.53, 0.53, 0.53, 5666960))
  for (let e = 0; e < 6; e++)
    oval(0.9 + 0.18 * Math.cos(e), 1.912 + random() * 0.19, 9 + 0.2 * Math.sin(e), 0.15, 0.16, 0.12, 0xada053)
  ;(Df(1.39, 10.64, 1.03, 0.845),
    box(1.62, 0.821, 10.6, 0.43, 0.03, 0.28, pf, 0, 0.55),
    Kf(2.07, 10.78, 1.57),
    Of(4.25, 11.43, 1.08, 0.93, 5464696, 7635857, !0),
    Af(5.57, 0, 11.77, 0.72, 0.46, 0.556),
    solid(5.57, 11.77, 0.72, 0.55),
    oval(2.61, 0.241, 11.45, 0.34, 0.41, 0.32, 0xb37b43),
    oval(2.61, 0.52, 11.45, 0.336, 0.33, 0.302, 0xc48b50))
  for (let e of cf) {
    ;(oval(2.61 + e * 0.14, 0.645, 11.45, 0.128, 0.124, 0.117, lf),
      oval(2.61 + e * 0.068, 0.53, 11.59, 0.04, 0.04, 0.04, df),
      oval(2.61 + e * 0.161, 0.116, 11.58, 0.184, 0.148, 0.221, lf))
    for (let t of cf) oval(6.37 + e * 0.19, 0.109, 11.18 + t * 0.15, 0.156, 0.165, 0.086, df)
  }
  ;(box(6.37, 0.196, 11.18, 0.56, 0.16, 0.296, 0xb63225, 0.045),
    box(6.42, 0.309, 11.18, 0.282, 0.156, 0.245, 0xd35330, 0.03))
  for (let e = 0; e < 3; e++)
    box(3 + e * 0.158, 0.078, 11.68 + random() * 0.19, 0.15, 0.151, 0.148, [ff, _f, lf][e], 0, random())
  function Yf(e, t) {
    ;(solid(e, t, 0.58, 0.89),
      cylinder(e, 0.182, t, 0.379, 0.371, hf, 0.52),
      oval(e, 0.36, t, 0.612, 0.39, 0.737, pf),
      cylinder(e, 0.531, t, 0.567, 0.068, hf, 0.698),
      cylinder(e, 0.569, t, 0.412, 0.016, 7823953, 0.527),
      box(e, 0.669, t - 0.344, 0.556, 0.531, 0.243, hf, 0.056),
      box(e, 0.95, t - 0.345, 0.586, 0.056, 0.27, pf, 0.024))
  }
  ;(Yf(0.707, 5.53),
    (room = `Bathroom`),
    Yf(11.96, 9.83),
    Wf(10.49, 8.54, 1.57),
    solid(10.49, 8.54, 1.57, 0.84),
    Gf(10.29, 8.58, 1, 0.91),
    box(10.28, 1.539, 8.119, 0.682, 0.812, 0.069, ff, 0.033),
    box(10.28, 1.539, 8.16, 0.596, 0.716, 0.031, 8689308))
  for (let e = 0; e < 6; e++)
    rod([10.27, 1.55, 8.18], [10.27 + 0.28 * Math.cos(e), 1.55 + 0.34 * Math.sin(e), 8.18], Ff, 0.009)
  ;(Of(10.08, 10.643, 1.551, 1.394, 3435881, 6394762, !0),
    solid(8.09, 10.622, 1.024, 2.263),
    box(8.09, 0.319, 10.622, 1.02, 0.62, 2.27, hf, 0.2),
    box(8.09, 0.607, 10.622, 0.846, 0.075, 2.065, 0xb9a991, 0.037),
    box(8.09, 0.648, 10.622, 0.743, 0.037, 1.89, 0xe6d5b9, 0.017),
    rod([7.54, 1.15, 9.56], [8.81, 0.58, 9.56], gf),
    rod([8.81, 0.58, 9.56], [8.81, 0.13, 11.52], gf),
    (room = `Storeroom`),
    Df(13.17, 10.24, 0.591, 2.47, 1.02),
    jf(16.17, 9.14, 2.55, 1.04, 2, !0),
    Jf(19.21, 10.06, 1.04, 1.75, 2.033),
    box(16.4, 0.68, 9.63, 2.31, 0.09, 0.55, uf, 0, 0, -0.51),
    Of(16.21, 11.03, 1.86, 1.345, 0xb78e64, 8410164))
  for (let e = 0; e < 2; e++)
    (Af(18.214, 0, 10.12 + e * 0.693, 0.731, 0.572, 0.608, e ? 6186054 : lf),
      solid(18.214, 10.12 + e * 0.693, 0.731, 0.608))
  ;((room = `Shelter hatch`),
    solid(18.03, 6.32, 1.57, 1.726),
    box(18.03, 0.035, 6.32, 1.59, 0.078, 1.733, 2432795))
  for (let e of cf) {
    for (let t = 0; t < 12; t++) {
      let n = t % 2 ? 2368032 : 0xffbb18
      ;(box(17.328 + t * 0.128, 0.082, 6.32 + e * 0.794, 0.129, 0.034, 0.123, n),
        box(18.03 + e * 0.731, 0.082, 5.64 + t * 0.12, 0.122, 0.035, 0.121, n))
    }
    rod([18.14 + e * 0.196, 0.09, 5.686], [18.14 + e * 0.196, 0.09, 6.948], gf, 0.027)
  }
  for (let e = 0; e < 6; e++) box(18.14, 0.098, 5.79 + e * 0.2, 0.423, 0.03, 0.035, 6773067)
  box(19.04, 0.739, 6.32, 1.472, 0.09, 1.607, gf, 0.029, 0, 1.225)
  for (let e of cf) box(19.04, 0.739, 6.32 + e * 0.75, 1.475, 0.132, 0.055, df, 0, 0, 1.225)
  ;((room = `Facade`), Rf(10, 12.5, 20, 0.22, 1.78, 0xb49777))
  for (let e of [2.66, 17.14]) Nf(e, 12.709, 1.003, 1.127, 0.949)
  ;(box(10, 0.89, 12.723, 1.216, 1.84, 0.121, pf), box(10, 0.877, 12.804, 1.012, 1.745, 0.068, uf))
  for (let e of cf)
    for (let t of cf) box(10 + e * 0.22, 0.884 + t * 0.397, 12.852, 0.38, 0.696, 0.055, lf, 0.02)
  ;(oval(9.61, 0.878, 12.91, 0.091, 0.093, 0.09, ff), box(10, 1, 12.913, 0.259, 0.077, 0.03, ff))
  for (let e = 0; e < 3; e++) box(10, -0.11 - e * 0.087, 12.941 + e * 0.238, 1.45, 0.204, 0.427, 0xb19b83)
  ;(box(10, -0.409, 6.51, 21.36, 0.23, 14.31, 5523006, 0.092), (room = `Burn scars and splintered beams`))
  for (let [e, t, n] of [
    [1, 1, 1.7],
    [5.95, 1, 1.39],
    [6.5, 4.98, 1.52],
    [2.1, 3.95, 0.83],
    [8, 2, 1.22],
    [12.3, 2, 1.73],
    [14.2, 4.11, 1],
    [19, 3.7, 1.61],
    [16, 1.1, 1.2],
    [4.3, 6.4, 0.95],
    [11.46, 6.2, 1.21],
    [15.7, 7.6, 0.94],
    [0.98, 8.93, 1.33],
    [5.88, 10.85, 1.61],
    [8.24, 11.48, 0.9],
    [11.9, 8.7, 0.96],
    [13.2, 10.5, 1.73],
    [17.23, 10.01, 2],
    [19, 11.99, 0.81],
  ]) {
    ;(Bf(e, t, n), zf(e, t, n, 41))
    for (let r = 0; r < 7; r++)
      box(
        e + (random() - 0.5) * n * 1.4,
        0.07 + random() * 0.07,
        t + (random() - 0.5) * n,
        0.12 + random() * 0.93,
        0.042,
        0.034 + random() * 0.088,
        r % 3 == 1 ? lf : Ff,
        0,
        random() * sf,
        random() * 0.19,
      )
  }
  for (let [e, t, n, r, i] of [
    [1, 1.61, 2.7, 0.72, 0.46],
    [6.52, 2.14, 2.94, 1.06, 0.72],
    [12.85, 2.46, 3.62, 1.22, 0.49],
    [18.52, 3.23, 2.92, -0.81, 0.68],
    [5.74, 10.32, 3.47, 1.08, 0.48],
    [14.4, 10.46, 3.55, -0.64, 0.55],
    [16.66, 9.75, 3.31, 1.41, 0.38],
    [1.17, 8.99, 2.68, 0.82, 0.44],
    [6.57, 5.28, 2.21, -0.28, 0.35],
  ]) {
    // Sample the beam footprint along its projected centre line.
    for (let offset = -n / 2; offset <= n / 2; offset += 0.18) {
      const length = offset * Math.cos(i)
      solid(e + length * Math.cos(r), t - length * Math.sin(r), 0.19, 0.19)
    }
    let a = (n * Math.sin(i)) / 2 + 0.06
    box(e, a, t, n, 0.163, 0.17, Ff, 0, r, i)
    for (let o of cf)
      box(
        e + o * 0.073 * Math.sin(r),
        a + 0.06,
        t + o * 0.073 * Math.cos(r),
        n * 0.92,
        0.034,
        0.026,
        uf,
        0,
        r,
        i,
      )
  }
  for (let [e, t] of [
    [4.6, 5],
    [10, 5],
    [15.92, 5],
    [2, 7.98],
    [6.62, 7.9],
    [12.45, 8],
    [17.93, 8],
    [2, 12.15],
    [9.2, 12.27],
    [15.21, 12.38],
    [7.5, 2.87],
    [18.3, 0.56],
    [6.04, 3.05],
  ])
    zf(e, t, 0.94, 24)
  for (let [e, t] of [
    [1.38, 3.75],
    [9.38, 2.7],
    [11.4, 5.54],
    [16.31, 4.54],
    [2.08, 9.45],
    [9.51, 11.44],
    [14.31, 10.47],
    [18.3, 11.85],
  ]) {
    let n = random() * 6
    for (let r = 0; r < 11; r++) {
      let r = e + Math.cos(n) * 0.24,
        i = t + Math.sin(n) * 0.24
      ;(rod([e, 0.033, t], [r, 0.033, i], Ff, 0.015), (n += random() * 1.34 - 0.67), (e = r), (t = i))
    }
  }
  for (let [e, t] of [
    [6, 1.43],
    [12.2, 1.43],
    [5.93, 10.06],
    [17.5, 10.2],
  ]) {
    for (let n = 0; n < 26; n++)
      box(
        e + random() * 0.76 - 0.38,
        0.14 + random() * 0.12,
        t + random() * 0.6 - 0.3,
        0.034 + random() * 0.11,
        0.026,
        0.044,
        n % 2 ? 0xff6925 : 0xffaf45,
        0,
        random() * 4,
      )
    lights.push([e, 0.5, t])
  }
  for (let [e, t] of batches) {
    let n = new Mesh(mergeGeometries(t), material)
    ;((n.name = e), (n.castShadow = n.receiveShadow = !0), building.add(n))
  }
  batches.clear()
  return { building, lights, blocks, material }
}
