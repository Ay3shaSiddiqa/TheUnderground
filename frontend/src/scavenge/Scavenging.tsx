import { Exposure, HealthBar } from '../Exposure'
import { Canvas, createPortal, useFrame, useLoader } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { command, type Opening } from '../notebook/runtime'
import { ITEM_NAMES, nameFor, SURVIVOR_IDS } from '../notebook/model'
import { sound } from '../sound'
import { rigCompanion } from './rig'
import { Ash, Crate, Mutant } from './RuinDetails'
import { createRuins } from './ruins'
import { createJuniper } from './juniper'
import './scavenge.css'

const companionName = (token: number) => nameFor(SURVIVOR_IDS[token - 101])
const models = ['Ahsan', 'FieldShirt', 'DenimCurls', 'RedHoops'].map((n) => '/assets/juniper/' + n + '.glb')
const icons = Array.from({ length: 15 }, (_, i) => '/assets/ui/journal/' + (i + 1) + '.webp')
useLoader.preload(GLTFLoader, models)
useLoader.preload(T.TextureLoader, icons)

function Home({ focus, destroyed, paused }: { focus: T.Vector3; destroyed: boolean; paused: boolean }) {
  const house = useMemo(() => {
    const h = destroyed ? createRuins() : createJuniper()
    // Draw the same seeded, vertex-coloured rooms. Cut away only the geometry
    // between the camera and Ahsan, leaving both the floor and shadows intact.
    h.material.onBeforeCompile = (shader) => {
      shader.uniforms.player = { value: focus }
      shader.vertexShader =
        'varying vec3 housePoint;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nhousePoint=position;',
        )
      shader.fragmentShader =
        'uniform vec3 player; varying vec3 housePoint;\n' +
        shader.fragmentShader
          .replace(
            '#include <clipping_planes_fragment>',
            `#include <clipping_planes_fragment>
 vec3 rel=housePoint-player;
 if(rel.z>0.13 && housePoint.y>0.20 && abs(rel.x)<1.23 && housePoint.y>rel.z*1.16-.25) discard;`,
          )
          .replace(
            '#include <dithering_fragment>',
            'gl_FragColor.rgb *= .959 + .082*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.545);',
          )
    }
    return h
  }, [focus, destroyed])
  const sun = useMemo(() => {
    const s = new T.DirectionalLight(0xffedd5, 2.04)
    s.position.set(5, 21, 13)
    s.target.position.set(10, 0, 6)
    s.castShadow = true
    s.shadow.mapSize.set(2048, 2048)
    Object.assign(s.shadow.camera, { left: -14, right: 14, bottom: -13, top: 13, near: 1, far: 50 })
    s.shadow.camera.updateProjectionMatrix()
    s.shadow.normalBias = 0.016
    s.shadow.bias = -0.00025
    return s
  }, [])
  useEffect(
    () => () => {
      house.building.traverse((m) => {
        if (m instanceof T.Mesh) m.geometry.dispose()
      })
      house.material.dispose()
      sun.dispose()
    },
    [house, sun],
  )
  return (
    <>
      <color attach="background" args={[destroyed ? 8483694 : 0xbba999]} />
      <hemisphereLight args={[0xffeedb, 0xdec3af, 1.61]} />
      <primitive object={sun} />
      <primitive object={sun.target} />
      {destroyed ? (
        <Ash fires={house.lights} paused={paused} />
      ) : (
        house.lights.map((p, i) => <pointLight key={i} position={p} args={[0xffb652, 2.8, 3.4]} />)
      )}
      <primitive object={house.building} />
    </>
  )
}

function Delivery({ active, ruins }: { active: boolean; ruins: boolean }) {
  const map = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 296
    const g = c.getContext('2d')!
    g.strokeStyle = g.fillStyle = '#ffcc3d'
    g.lineWidth = 8
    g.setLineDash([30, 7])
    g.strokeRect(6, 6, 244, 284)
    g.setLineDash([])
    g.beginPath()
    g.moveTo(77, 145)
    g.lineTo(77, 190)
    g.lineTo(179, 190)
    g.lineTo(179, 145)
    g.stroke()
    g.fill(new Path2D('M117 86H139V130H162L128 166L94 130H117Z'))
    if (ruins) {
      g.fillStyle = '#ffd259'
      g.font = 'bold 39px sans-serif'
      g.textAlign = 'center'
      g.fillText('EXIT', 128, 63)
      g.clearRect(182, 35, 12, 5)
    }
    for (let i = 1; i < 4200; i++) g.clearRect((i * 77.7) % 256, (i * 23.7) % 296, i % 6, 1)
    const texture = new T.CanvasTexture(c)
    texture.colorSpace = T.SRGBColorSpace
    return texture
  }, [ruins])
  useEffect(() => () => map.dispose(), [map])
  return (
    <group position={[16.42, 0.036, 6.43]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <planeGeometry args={[1.56, 1.8]} />
        <meshBasicMaterial map={map} transparent opacity={active ? 1 : 0.83} depthWrite={false} />
      </mesh>
      {active && (
        <mesh position={[0, 0, -0.005]}>
          <planeGeometry args={[1.56, 1.8]} />
          <meshBasicMaterial color="#ffe577" transparent opacity={0.22} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

function Supply({ map, size, lit = false }: { map: T.Texture; size: number; lit?: boolean }) {
  const image = map.image as HTMLImageElement
  const ratio = image.width / image.height
  const w = size * Math.min(1, ratio),
    h = size * Math.min(1, 1 / ratio)
  return (
    <>
      <sprite scale={[w, h, 1]} position={[0, h * 0.52, 0]}>
        <spriteMaterial map={map} alphaTest={0.15} toneMapped={false} />
      </sprite>
      {lit && (
        <sprite scale={[w * 1.14, h * 1.14, 1]} position={[0, h * 0.52, -0.018]} renderOrder={-1}>
          <spriteMaterial
            map={map}
            color="#fff1a2"
            blending={T.AdditiveBlending}
            transparent
            depthWrite={false}
          />
        </sprite>
      )}
    </>
  )
}
function cast(source: T.Group) {
  const actor = source.clone(true)
  actor.traverse((n) => {
    if (n instanceof T.Mesh) n.castShadow = true
  })
  return actor
}
function Actors({ state, paused, focus }: { state: Opening; paused: boolean; focus: T.Vector3 }) {
  const files = useLoader(GLTFLoader, models)
  const textures = useLoader(T.TextureLoader, icons)
  const art = useMemo(
    () =>
      textures.map((t) => {
        t.colorSpace = T.SRGBColorSpace
        return t
      }),
    [textures],
  )
  const actor = state.mission?.actorId ?? 1
  const friends = useMemo(() => files.slice(1).map((f) => cast(f.scene)), [files])
  const hero = useMemo(
    () => (actor === 1 ? cast(files[0].scene) : rigCompanion(files[actor - 1].scene, actor)),
    [files, actor],
  )
  const heldId = state.mission?.gear || state.slots[0]
  useEffect(
    () => () => {
      if (actor !== 1)
        hero.traverse((o) => {
          if (o instanceof T.SkinnedMesh) o.skeleton.dispose()
          if (o instanceof T.Mesh) o.geometry.dispose()
        })
    },
    [actor, hero],
  )
  const rig = useMemo(() => {
    const mixer = new T.AnimationMixer(hero)
    const actions = ['Idle', 'Walk', 'Run'].map((name, i) =>
      mixer
        .clipAction(T.AnimationClip.findByName(files[0].animations, name)!)
        .setEffectiveWeight(i ? 0 : 1)
        .play(),
    )
    const arm = ['RightShoulder', 'RightElbow', 'RightHand'].map((n) => hero.getObjectByName(n)!)
    const base = arm.map((n) => n.quaternion.clone())
    const soles = ['Left', 'Right'].map((side) => hero.getObjectByName(side + 'Ankle_Rubber_tread') as T.Mesh)
    return { mixer, actions, arm, base, soles, rest: new T.Quaternion(), vertex: new T.Vector3() }
  }, [hero, files])
  useEffect(() => {
    rig.actions.forEach((action) => action.play())
    return () => {
      rig.mixer.stopAllAction()
    }
  }, [rig])
  const reach = useRef(1),
    previous = useRef(state)
  const target = useRef(0)
  useEffect(() => {
    const last = previous.current
    if (!paused && state.mission && Math.hypot(state.vx,state.vz) > .3) sound('step')
    if (state.mission && last.mission?.uses !== state.mission.uses) {
      reach.current = 0
      const closest = state.mission.enemies
        .slice()
        .sort(
          (a, b) => Math.hypot(a.x - state.x, a.z - state.z) - Math.hypot(b.x - state.x, b.z - state.z),
        )[0]
      target.current = closest ? Math.atan2(closest.x - state.x, closest.z - state.z) : hero.rotation.y
      sound('grab')
    }
    if (last.action !== state.action && state.notice === 'Picked up') {
      const picked =
        last.loot.find((l) => !state.loot.some((n) => n.id === l.id)) ??
        last.people.find((p) => !state.people.some((n) => n.id === p.id))
      if (picked) {
        target.current = Math.atan2(picked.x - state.x, picked.z - state.z)
        reach.current = 0
      }
    }
    previous.current = state
  }, [state])
  const follow = useRef(new T.Vector3(state.x, 0, state.z))

  useFrame(({ camera, size, gl }, delta) => {
    const dt = paused ? 0 : Math.min(0.1, delta)
    const speed = Math.hypot(state.vx, state.vz)
    const mix = 1 - Math.exp(-17 * dt)
    focus.x += (state.x - focus.x) * mix
    focus.z += (state.z - focus.z) * mix
    hero.position.copy(focus)
    const yaw =
      reach.current < 0.38 ? target.current : speed > 0.05 ? Math.atan2(state.vx, state.vz) : hero.rotation.y
    const difference = yaw - hero.rotation.y
    hero.rotation.y += Math.atan2(Math.sin(difference), Math.cos(difference)) * (1 - Math.exp(-20 * dt))
    const stride = Math.min(1, speed / 2.35),
      run = T.MathUtils.smoothstep(speed, 2.55, 4.75)
    const weights = [1 - stride, stride - run, run]
    rig.arm.forEach((node, i) => node.quaternion.copy(rig.base[i]))
    rig.actions.forEach((a, i) => a.setEffectiveWeight(T.MathUtils.lerp(a.weight, weights[i], mix)))
    rig.mixer.update(dt)
    // Ayesha's source pose already folds both forearms. Keep her watch and
    // hands close to the torso instead of doubling that bend.
    if (actor === 3) {
      for (const side of ['Left', 'Right']) {
        hero.getObjectByName(side + 'Shoulder')!.quaternion.slerp(rig.rest, 0.77)
        hero.getObjectByName(side + 'Elbow')!.quaternion.slerp(rig.rest, 0.94)
      }
    }
    const dominant = rig.actions.reduce((best, a) =>
      a.getEffectiveWeight() > best.getEffectiveWeight() ? a : best,
    )
    if (gl.domElement.dataset.motion !== dominant.getClip().name)
      gl.domElement.dataset.motion = dominant.getClip().name
    // The source clips lift the root. Sample only the two rubber treads after blending.
    let floor = Infinity
    for (const sole of rig.soles) {
      sole.updateWorldMatrix(true, false)
      const positions = sole.geometry.attributes.position
      for (let i = 0; i < positions.count; i++) {
        const vertex = rig.vertex.fromBufferAttribute(positions, i).applyMatrix4(sole.matrixWorld)
        floor = Math.min(floor, vertex.y)
      }
    }
    hero.position.y = 0.012 - floor
    rig.arm.forEach((node, i) => rig.base[i].copy(node.quaternion))
    reach.current = Math.min(1, reach.current + dt / 0.55)
    const extend = Math.sin(Math.PI * reach.current) * (actor === 3 ? 0.3 : 1)
    const held = heldId && actor !== 3 ? T.MathUtils.smoothstep(reach.current, 0.4, 0.9) : 0
    rig.arm[0].rotateX(-1.05 * extend - 0.45 * held)
    rig.arm[1].rotateX(-0.41 * extend - 0.91 * held)
    rig.arm[2].rotateZ(0.36 * extend + 0.23 * held)
    follow.current.lerp(focus, 1 - Math.exp(-11 * dt))
    const distance = Math.max(9.4, (7.6 * size.height) / size.width)
    const x = T.MathUtils.clamp(follow.current.x, 3.3, 16.7),
      z = T.MathUtils.clamp(follow.current.z, 2.1, 10.6)
    camera.position.set(x, 0.8 + distance * 0.79, z + distance * 0.613)
    camera.lookAt(x, 0.8, z)
  })
  return (
    <>
      <primitive object={hero} dispose={null} />
      {!!heldId &&
        heldId <= 15 &&
        createPortal(
          <group position={[0, -0.12, 0.12]}>
            <Supply map={art[heldId - 1]} size={0.36} />
          </group>,
          rig.arm[2],
        )}
      {state.mission?.enemies.map((e) => (
        <Mutant enemy={e} key={e.id} paused={paused} />
      ))}
      {state.people.map((p) => (
        <group key={p.id} position={[p.x, 0, p.z]} rotation={[0, p.yaw, 0]}>
          <primitive object={friends[p.id - 2]} dispose={null} />
          {state.nearby === 100 + p.id && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
              <ringGeometry args={[0.43, 0.47, 40]} />
              <meshBasicMaterial color="#ffed82" toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
      {state.loot.map((p) => (
        <group position={[p.x, p.y + 0.012, p.z]} key={p.id}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.68, 1]}>
            <circleGeometry args={[0.22, 24]} />
            <meshBasicMaterial transparent opacity={0.32} color="#281509" depthWrite={false} />
          </mesh>
          {state.mission?.crates.includes(p.id) ? (
            <Crate />
          ) : (
            <Supply map={art[p.itemId - 1]} size={p.itemId <= 2 ? 0.44 : 0.58} lit={state.nearby === p.id} />
          )}
          {state.nearby === p.id && (
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.28, 0.31, 32]} />
              <meshBasicMaterial color="#ffed82" toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
    </>
  )
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    let handle = requestAnimationFrame(() => {
      handle = requestAnimationFrame(onReady)
    })
    return () => cancelAnimationFrame(handle)
  }, [onReady])
  return null
}
export default function Scavenging({ opening: s, paused }: { opening: Opening; paused: boolean }) {
  const [loaded, setLoaded] = useState(false)
  const [notice, show] = useState('')
  const focus = useRef(new T.Vector3(s.x, 0, s.z))
  const current = useRef(s)
  current.current = s
  const ready = useMemo(() => () => setLoaded(true), [])
  const direction =
    Math.abs(16.42 - s.x) > Math.abs(6.43 - s.z) ? (s.x < 16.42 ? '→' : '←') : s.z > 6.43 ? '↑' : '↓'
  const seconds = Math.ceil(s.remainingMs / 1000)
  const last = useRef(s.action)
  useEffect(() => {
    if (s.action === last.current) return
    last.current = s.action
    if (s.notice === 'Picked up') sound('grab')
    if (s.notice === 'Supplies deposited' || s.notice === 'Rescue complete') sound('hatch')
    show(s.notice)
    const id = setTimeout(() => show(''), 1000)
    return () => clearTimeout(id)
  }, [s.action, s.notice])
  useEffect(() => {
    if (s.ready && !paused) sound(seconds <= 10 ? 'alarm' : 'tick')
  }, [seconds, s.ready, paused])
  useEffect(() => {
    if (!loaded || paused) return
    const keys = new Set<string>()
    let active = true,
      timeout = 0
    const down = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    function move() {
      void command('move', {
        x: down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
        z: down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp'),
        run: down('ShiftLeft', 'ShiftRight'),
      })
    }
    function key(e: KeyboardEvent) {
      if (e.repeat || !active) return
      if (e.code === 'KeyE' || e.code === 'KeyF') {
        if (e.type === 'keydown') {
          if (e.code === 'KeyF') void command('deposit')
          else if (current.current.nearby) void command('take', { id: current.current.nearby })
        }
        return
      }
      if (!/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) return
      e.preventDefault()
      if (e.type === 'keydown') keys.add(e.code)
      else keys.delete(e.code)
      move()
    }
    const stop = () => {
      if (active && keys.size) {
        keys.clear()
        move()
      }
    }
    function useItem(e: MouseEvent) {
      if (active && current.current.mission && e.button === 0 && e.target instanceof HTMLCanvasElement)
        void command('use')
    }
    const hidden = () => {
      if (document.hidden && active) {
        active = false
        clearTimeout(timeout)
        void command('pause')
      }
    }
    async function poll() {
      const result = await command(current.current.ready ? 'state' : 'ready')
      if (active && result.accepted) timeout = window.setTimeout(poll, 32)
    }
    window.addEventListener('mousedown', useItem)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', hidden)
    if (document.hidden) hidden()
    else void poll()
    return () => {
      active = false
      clearTimeout(timeout)
      window.removeEventListener('mousedown', useItem)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [loaded, paused])
  const mission = s.mission
  const near = s.loot.find((p) => p.id === s.nearby)
  const used = s.slots.filter(Boolean).length
  const carryingPerson = s.slots.some((id) => id > 100)
  return (
    <main className={mission ? 'scavenging expedition-3d' : 'scavenging'} data-actor={mission?.actorId ?? 1}>
      <Canvas
        camera={{ fov: 50, near: 0.08, far: 80 }}
        gl={{ antialias: true, toneMapping: T.NoToneMapping }}
        dpr={[1, 1.45]}
        shadows="percentage"
      >
        <Suspense fallback={null}>
          <Home focus={focus.current} destroyed={!!mission} paused={paused} />
          <Delivery active={s.zone} ruins={!!mission} />
          <Actors state={s} paused={paused} focus={focus.current} />
          <Ready onReady={ready} />
        </Suspense>
      </Canvas>
      {loaded && s.ready && !paused && <Exposure ruins={!!mission} remaining={s.remainingMs} />}
      {!loaded ? (
        <div className="loading">{mission ? 'Entering the ruins…' : 'Opening Juniper House…'}</div>
      ) : (
        <>
          <div className={'countdown ' + (seconds <= 10 ? 'urgent' : '')}>{seconds}</div>
          {mission && (
            <div className="mission-health">
              {nameFor(SURVIVOR_IDS[mission.actorId - 1])} · ♥ {mission.health}
              <HealthBar health={mission.health} />
            </div>
          )}
          {mission && (
            <div className="mission-tool">
              {!!mission.gear && <img alt="" src={icons[mission.gear - 1]} />}
              {mission.gear ? ITEM_NAMES[mission.gear] + ' · ' : ''}Click ·{' '}
              {[3, 7, 8].includes(mission.gear) ? 'Use' : 'Defend'}
            </div>
          )}
          <div className="carry">
            {s.slots.map((id, i) =>
              id > 100 ? (
                s.slots[i - 1] === id ? null : (
                  <span className="passenger" key={i}>
                    <img src={'/assets/house/' + (id - 89) + '.webp'} alt={companionName(id)} />2
                  </span>
                )
              ) : (
                <span key={i}>{id > 0 && <img src={icons[id - 1]} alt={ITEM_NAMES[id]} />}</span>
              ),
            )}{' '}
            {used}/{s.capacity}
          </div>
          <div className="scavenge-hint" role="status">
            {notice ||
              (mission
                ? s.zone
                  ? 'F — Return to bunker'
                  : seconds <= 10
                    ? 'Back to the hatch! ' + direction
                    : near
                      ? mission.crates.includes(near.id)
                        ? near.id % 1000 === 99
                          ? 'E — Inspect storage'
                          : 'E — Search crate'
                        : 'E — Pick up ' + ITEM_NAMES[near.itemId]
                      : ''
                : s.zone
                  ? carryingPerson
                    ? 'F — Shelter survivors & supplies'
                    : 'F — Deposit supplies'
                  : s.nearby > 100
                    ? 'E — Pick up ' + companionName(s.nearby) + ' (2 slots)'
                    : seconds <= 10 && used
                      ? 'Back to the hatch! ' + direction
                      : near
                        ? 'E — Pick up ' + ITEM_NAMES[near.itemId]
                        : seconds <= 10
                          ? 'Back to the hatch! ' + direction
                          : '')}
          </div>
        </>
      )}
    </main>
  )
}
