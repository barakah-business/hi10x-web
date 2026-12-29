import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { COLORS, SCENE } from '../../lib/brand'

export interface NodeData {
  index: number
  band: number
  radius: number
  tilt: number
  baseAngle: number
  speed: number
  bobPhase: number
  bobSpeed: number
  scale: THREE.Vector3
  accent: boolean
}

/** Deterministic pseudo-random so filaments line up with rendered nodes. */
function seeded(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

export const NODE_DATA: NodeData[] = (() => {
  const nodes: NodeData[] = []
  for (let band = 0; band < 4; band += 1) {
    for (let i = 0; i < SCENE.nodesPerBand; i += 1) {
      const index = band * SCENE.nodesPerBand + i
      nodes.push({
        index,
        band,
        radius: SCENE.bandRadii[band],
        tilt: THREE.MathUtils.degToRad(SCENE.bandTilts[band]),
        baseAngle:
          (i / SCENE.nodesPerBand) * Math.PI * 2 +
          band * 0.7 +
          (seeded(index + 1) - 0.5) * 0.12,
        speed: 0.02 + seeded(index + 40) * 0.04,
        bobPhase: seeded(index + 80) * Math.PI * 2,
        bobSpeed: 0.6 + seeded(index + 120) * 0.8,
        scale: new THREE.Vector3(
          0.85 + seeded(index + 160) * 0.35,
          0.85 + seeded(index + 200) * 0.35,
          0.85 + seeded(index + 240) * 0.35,
        ),
        accent: seeded(index + 280) < 0.2,
      })
    }
  }
  return nodes
})()

/** Growth-lift offsets written by MatchFilaments, read here each frame. */
export const nodeLiftMap = new Map<number, number>()

export function nodePositionAt(node: NodeData, time: number, target: THREE.Vector3) {
  const angle = node.baseAngle + time * node.speed
  const ringX = Math.cos(angle) * node.radius
  const ringZ = Math.sin(angle) * node.radius
  const lift = nodeLiftMap.get(node.index) ?? 0
  target.set(
    ringX,
    -ringZ * Math.sin(node.tilt) +
      Math.sin(time * node.bobSpeed + node.bobPhase) * 0.04 +
      lift,
    ringZ * Math.cos(node.tilt),
  )
  return target
}

const smoothstep = (value: number) => {
  const t = THREE.MathUtils.clamp(value, 0, 1)
  return t * t * (3 - 2 * t)
}

export function NodeField() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const geometry = useMemo(() => new THREE.OctahedronGeometry(0.06, 2), [])
  const baseColors = useMemo(() => {
    const obsidian = new THREE.Color('#111E30')
    const cyan = new THREE.Color(COLORS.cyanDeep)
    const crimson = new THREE.Color(COLORS.crimson)
    return NODE_DATA.map((node) =>
      node.accent
        ? node.band % 2 === 0
          ? cyan.clone()
          : crimson.clone()
        : obsidian.clone(),
    )
  }, [])

  useFrame((state) => {
    const mesh = meshRef.current
    if (!mesh) return
    const time = state.clock.elapsedTime
    const matrix = new THREE.Matrix4()
    const quaternion = new THREE.Quaternion()
    const position = new THREE.Vector3()
    const scale = new THREE.Vector3()
    const color = new THREE.Color()

    // Pointer in world space at z=0, expressed in this group's local frame.
    const groupPos = new THREE.Vector3()
    mesh.parent?.getWorldPosition(groupPos)
    const pointerWorld = new THREE.Vector3(
      state.pointer.x * (state.viewport.width / 2),
      state.pointer.y * (state.viewport.height / 2),
      0,
    )
    const pointerLocal = pointerWorld.sub(groupPos)

    const distances = NODE_DATA.map((node) => {
      nodePositionAt(node, time, position)
      return { index: node.index, distance: position.distanceTo(pointerLocal) }
    }).sort((a, b) => a.distance - b.distance)
    const hovered = new Set(
      distances.filter((entry) => entry.distance < 1.4).slice(0, 3).map((e) => e.index),
    )

    NODE_DATA.forEach((node) => {
      nodePositionAt(node, time, position)
      const intro = smoothstep((time - (0.4 + node.index * 0.012)) / 0.5)
      const hoverScale = hovered.has(node.index) ? 1.15 : 1
      scale.copy(node.scale).multiplyScalar(Math.max(intro, 0.0001) * hoverScale)
      quaternion.setFromEuler(new THREE.Euler(time * 0.2 + node.bobPhase, node.baseAngle, 0))
      matrix.compose(position, quaternion, scale)
      mesh.setMatrixAt(node.index, matrix)

      // Cheap depth fade: darken far-side nodes.
      const depthFade = THREE.MathUtils.mapLinear(position.z, -3, 3, 0.75, 1)
      color.copy(baseColors[node.index])
      if (hovered.has(node.index)) color.lerp(new THREE.Color('#ffffff'), 0.35)
      color.multiplyScalar(depthFade)
      mesh.setColorAt(node.index, color)
    })

    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, SCENE.nodeCount]} frustumCulled={false}>
      <meshPhysicalMaterial
        roughness={0.25}
        metalness={0.5}
        clearcoat={1}
        clearcoatRoughness={0.1}
        envMapIntensity={0.75}
      />
    </instancedMesh>
  )
}
