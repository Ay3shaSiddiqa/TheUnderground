import { useMemo, useRef } from 'react'
import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import type { Opening } from '../notebook/runtime'
type Enemy = NonNullable<Opening['mission']>['enemies'][number]

export function Ash({ fires, paused }: { fires: [number, number, number][]; paused: boolean }) {
  const group = useRef<T.Group>(null!)
  const dust = useMemo(() => {
    const coords = new Float32Array(900)
    for (let i = 0; i < 300; i++) coords.set([(i * 7.134) % 20, (i * 0.271) % 2.7, (i * 3.645) % 12.5], i * 3)
    return coords
  }, [])
  const time = useRef(0)
  useFrame((_, dt) => {
    if (paused) return
    const t = (time.current += dt)
    group.current.children.forEach((o, i) => {
      if (o instanceof T.PointLight)
        o.intensity = 3.7 + 0.42 * Math.sin(t * 9 + i) + 0.26 * Math.sin(t * 18.3 + i * 2)
      else if (o instanceof T.Points) o.position.set(0.22 * Math.sin(t * 0.4), 0.13 * Math.cos(t * 0.72), 0)
      else {
        const f = fires[Math.floor(i / 6)],
          a = (t * 0.32 + i * 0.2) % 1
        o.position.set(f[0] + 0.32 * Math.sin(i + a * 2), 0.16 + 1.96 * a, f[2] + a * 0.27)
        o.scale.setScalar(0.13 + 0.47 * a)
        ;((o as T.Mesh).material as T.MeshBasicMaterial).opacity = 0.115 * (1 - a)
      }
    })
  })
  return (
    <group ref={group}>
      {fires.flatMap((f, i) => [
        <pointLight key={i} position={f} args={[0xff631a, 3.7, 3.4]} />,
        ...Array.from({ length: 5 }, (_, j) => (
          <mesh key={i + '-' + j} position={f}>
            <icosahedronGeometry args={[1, 1]} />
            <meshBasicMaterial transparent opacity={0} color="#362d2c" depthWrite={false} />
          </mesh>
        )),
      ])}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dust, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#ffe3ac" size={0.028} transparent opacity={0.56} depthWrite={false} />
      </points>
    </group>
  )
}
export function Crate() {
  return (
    <group rotation={[0, 0.23, 0]}>
      <mesh castShadow position={[0, 0.19, 0]}>
        <boxGeometry args={[0.58, 0.38, 0.46]} />
        <meshStandardMaterial color="#99542a" />
      </mesh>
      {[-1, 1].map((i) => (
        <mesh key={i} position={[i * 0.2, 0.19, 0]}>
          <boxGeometry args={[0.056, 0.411, 0.48]} />
          <meshStandardMaterial color="#47362a" />
        </mesh>
      ))}
      <mesh position={[0, 0.397, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.22, 0.19]} />
        <meshBasicMaterial color="#ffcd65" />
      </mesh>
    </group>
  )
}
export function Mutant({ enemy: e, paused }: { enemy: Enemy; paused: boolean }) {
  const ref = useRef<T.Group>(null!),
    body = useRef<T.Group>(null!)
  const rat = e.id % 2 === 0
  const time = useRef(0)
  useFrame((_, dt) => {
    if (paused) return
    const t = (time.current += dt * (e.mode === 'Idle' ? 2 : e.mode === 'Patrol' ? 9 : 18))
    const g = ref.current
    g.position.x += (e.x - g.position.x) * (1 - Math.exp(-24 * dt))
    g.position.z += (e.z - g.position.z) * (1 - Math.exp(-24 * dt))
    const d = e.yaw - g.rotation.y
    g.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-18 * dt))
    body.current.position.y = 0.16 + 0.032 * Math.abs(Math.sin(t))
    body.current.rotation.x = e.mode === 'Attack' ? -0.35 : Math.sin(t) * 0.085
    body.current.children.forEach((o) => {
      if (o.name === 'leg') o.rotation.x = 0.43 * Math.sin(t + o.userData.phase)
    })
  })
  return (
    <group ref={ref} position={[e.x, 0.035, e.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.32, 16]} />
        <meshBasicMaterial color="#220f11" transparent opacity={0.5} />
      </mesh>
      <group ref={body}>
        <mesh castShadow scale={[0.21, 0.195, 0.33]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color={rat ? '#735067' : '#417953'} />
        </mesh>
        <mesh castShadow position={[0, 0.02, 0.25]} scale={[0.17, 0.15, 0.19]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color={rat ? '#916277' : '#2c3436'} />
        </mesh>
        {rat && (
          <mesh position={[0, 0.025, -0.45]} rotation={[1.47, 0, 0]}>
            <coneGeometry args={[0.036, 0.55, 6]} />
            <meshStandardMaterial color="#e09d87" />
          </mesh>
        )}
        {[-1, 1].map((i) => (
          <group key={i}>
            <mesh position={[i * 0.118, 0.098, 0.37]}>
              <sphereGeometry args={[0.058, 8, 6]} />
              <meshBasicMaterial color={e.mode === 'Chase' ? '#ff4222' : '#fff039'} />
            </mesh>
            <mesh
              position={[i * 0.15, 0.166, 0.173]}
              rotation={[0.45, 0, -i * 0.5]}
              scale={rat ? [1, 1, 0.44] : [0.22, 2, 0.24]}
            >
              <sphereGeometry args={[0.095, 10, 6]} />
              <meshStandardMaterial color={rat ? '#f28888' : '#cadb52'} />
            </mesh>
          </group>
        ))}
        {Array.from({ length: rat ? 4 : 6 }, (_, i) => (
          <group
            name="leg"
            userData={{ phase: ((i % 2) + Math.floor(i / 2)) * Math.PI }}
            key={i}
            position={[i % 2 ? 0.19 : -0.19, 0, Math.floor(i / 2) * 0.17 - 0.12]}
          >
            <mesh rotation={[0, 0, i % 2 ? 0.72 : -0.72]} position={[0, -0.066, 0]}>
              <capsuleGeometry args={[0.033, 0.2, 3, 6]} />
              <meshStandardMaterial color="#422539" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}
