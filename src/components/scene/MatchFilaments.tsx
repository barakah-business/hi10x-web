import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { COLORS, SCENE } from '../../lib/brand'
import { NODE_DATA, nodeLiftMap, nodePositionAt } from './NodeField'

interface FilamentRecord {
  id: number
  sourceIndex: number
  targetIndex: number
  startTime: number
}

const COMPLEMENTARY_PAIRS: Array<[number, number]> = [
  [0, 1],
  [2, 3],
  [0, 2],
  [1, 3],
]

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
const clamp01 = (value: number) => THREE.MathUtils.clamp(value, 0, 1)

function pickNode(band: number) {
  const inBand = NODE_DATA.filter((node) => node.band === band)
  return inBand[Math.floor(Math.random() * inBand.length)]
}

function FilamentArc({ filament }: { filament: FilamentRecord }) {
  const tubeRef = useRef<THREE.MeshBasicMaterial>(null)
  const ringRef = useRef<THREE.Mesh>(null)
  const ringMaterialRef = useRef<THREE.MeshBasicMaterial>(null)
  const meshRef = useRef<THREE.Mesh>(null)

  const { geometry, midpoint, indexCount } = useMemo(() => {
    const source = nodePositionAt(
      NODE_DATA[filament.sourceIndex],
      filament.startTime,
      new THREE.Vector3(),
    )
    const target = nodePositionAt(
      NODE_DATA[filament.targetIndex],
      filament.startTime,
      new THREE.Vector3(),
    )
    const mid = source.clone().add(target).multiplyScalar(0.5)
    const radial = mid.clone().setY(0).normalize()
    const bow = new THREE.Vector3(-radial.z, 0.55, radial.x).multiplyScalar(0.55)
    const control = mid.clone().add(bow)
    const curve = new THREE.QuadraticBezierCurve3(source, control, target)
    const tube = new THREE.TubeGeometry(curve, 32, 0.008, 6, false)

    const cyan = new THREE.Color(COLORS.cyanBright)
    const white = new THREE.Color('#ffffff')
    const crimson = new THREE.Color(COLORS.crimson)
    const uv = tube.getAttribute('uv')
    const colors = new Float32Array(uv.count * 3)
    const color = new THREE.Color()
    for (let i = 0; i < uv.count; i += 1) {
      const u = uv.getX(i)
      if (u < 0.5) color.lerpColors(cyan, white, u * 2)
      else color.lerpColors(white, crimson, (u - 0.5) * 2)
      colors.set([color.r, color.g, color.b], i * 3)
    }
    tube.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    tube.setDrawRange(0, 0)
    return {
      geometry: tube,
      midpoint: curve.getPoint(0.5),
      indexCount: tube.index ? tube.index.count : 0,
    }
  }, [filament])

  useEffect(() => {
    return () => {
      nodeLiftMap.delete(filament.sourceIndex)
      nodeLiftMap.delete(filament.targetIndex)
      geometry.dispose()
    }
  }, [filament, geometry])

  useFrame((state) => {
    const age = state.clock.elapsedTime - filament.startTime
    const draw = easeOutCubic(clamp01(age / 0.55))
    geometry.setDrawRange(0, Math.floor(indexCount * draw))

    const fade = age > 1.2 ? 1 - clamp01((age - 1.2) / 0.8) : 1
    if (tubeRef.current) tubeRef.current.opacity = fade

    // Growth lift: up over 0.8s after lock, then ease back over 1.2s.
    let lift = 0
    if (age > 0.55 && age <= 1.35) {
      lift = 0.18 * easeOutCubic((age - 0.55) / 0.8)
    } else if (age > 1.35) {
      lift = 0.18 * (1 - easeOutCubic(clamp01((age - 1.35) / 1.2)))
    }
    nodeLiftMap.set(filament.sourceIndex, lift)
    nodeLiftMap.set(filament.targetIndex, lift)

    // Pulse ring at lock (0.55s), 0.5s duration.
    const pulseAge = age - 0.55
    const pulse = pulseAge >= 0 && pulseAge <= 0.5 ? pulseAge / 0.5 : -1
    if (ringRef.current && ringMaterialRef.current) {
      ringRef.current.visible = pulse >= 0
      if (pulse >= 0) {
        const scale = 0.2 + pulse * 3.2
        ringRef.current.scale.setScalar(scale)
        ringRef.current.lookAt(state.camera.position)
        ringMaterialRef.current.opacity = (1 - pulse) * 0.9 * fade
        ringMaterialRef.current.color.copy(
          new THREE.Color(COLORS.cyanBright).lerp(new THREE.Color(COLORS.crimson), pulse),
        )
      }
    }
    void meshRef
  })

  return (
    <group>
      <mesh ref={meshRef} geometry={geometry} frustumCulled={false}>
        <meshBasicMaterial
          ref={tubeRef}
          vertexColors
          transparent
          opacity={1}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={ringRef} position={midpoint} visible={false}>
        <torusGeometry args={[0.11, 0.012, 8, 32]} />
        <meshBasicMaterial ref={ringMaterialRef} transparent opacity={0} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function MatchFilaments() {
  const [filaments, setFilaments] = useState<FilamentRecord[]>([])
  const nextAtRef = useRef(2.2)
  const idRef = useRef(0)

  useFrame((state) => {
    const time = state.clock.elapsedTime
    setFilaments((current) => {
      const alive = current.filter((f) => time - f.startTime <= 2.0)
      const changed = alive.length !== current.length
      if (time >= nextAtRef.current && alive.length < SCENE.filamentMaxConcurrent) {
        const [bandA, bandB] =
          COMPLEMENTARY_PAIRS[Math.floor(Math.random() * COMPLEMENTARY_PAIRS.length)]
        const source = pickNode(bandA)
        const target = pickNode(bandB)
        nextAtRef.current = time + SCENE.filamentCadence + (Math.random() - 0.5) * 1.0
        return [
          ...alive,
          {
            id: idRef.current++,
            sourceIndex: source.index,
            targetIndex: target.index,
            startTime: time,
          },
        ]
      }
      return changed ? alive : current
    })
  })

  if (filaments.length === 0) return null
  return (
    <>
      {filaments.map((filament) => (
        <FilamentArc key={filament.id} filament={filament} />
      ))}
    </>
  )
}
