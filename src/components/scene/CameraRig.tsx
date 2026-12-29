import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import type { RefObject } from 'react'

interface CameraRigProps {
  target: RefObject<THREE.Group | null>
}

/**
 * Applies subtle pointer parallax (±~3°) and idle breathing to the scene
 * group. Damping follows 1 - 0.001^delta, per spec.
 */
export function CameraRig({ target }: CameraRigProps) {
  useFrame((state, delta) => {
    const group = target.current
    if (!group) return
    const time = state.clock.elapsedTime
    const step = Math.min(delta, 0.05)
    const targetY = state.pointer.x * 0.09
    const targetX = -state.pointer.y * 0.06 + Math.sin(time * 0.25) * 0.01
    const rotation = group.rotation
    // Intentional: mutating a Three.js object's rotation inside the frame loop.
    // eslint-disable-next-line react-hooks/immutability
    rotation.y = THREE.MathUtils.damp(rotation.y, targetY, 4, step)
    rotation.x = THREE.MathUtils.damp(rotation.x, targetX, 4, step)
  })
  return null
}
