import * as THREE from 'three'
import { Edges, RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { COLORS } from '../../lib/brand'

const isMobile = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches

export function TenOCore() {
  const groupRef = useRef<THREE.Group>(null)
  const innerRef = useRef<THREE.MeshPhysicalMaterial>(null)
  const mobile = isMobile()

  useFrame((state) => {
    const time = state.clock.elapsedTime
    const group = groupRef.current
    if (group) {
      group.rotation.y = Math.sin(time * 0.12) * 0.35
      group.rotation.x = Math.sin(time * 0.3) * 0.06
      const intro = 0.6 + 0.4 * THREE.MathUtils.smoothstep(time, 0.4, 1.6)
      group.scale.setScalar(intro)
    }
    if (innerRef.current) {
      // Slow cyan pulse; brief crimson pulse roughly every 8 seconds.
      const crimsonWindow = time % 8
      const crimsonPulse = crimsonWindow > 6.8 ? Math.sin((crimsonWindow - 6.8) / 1.2 * Math.PI) : 0
      const cyanPulse = 1.15 + 0.35 * Math.sin((time * Math.PI) / 3)
      innerRef.current.emissiveIntensity = cyanPulse + crimsonPulse * 1.4
      innerRef.current.emissive.copy(
        new THREE.Color(COLORS.cyanBright).lerp(new THREE.Color('#D91E27'), crimsonPulse * 0.7),
      )
    }
  })

  const beam = (rotationZ: number, key: string) => (
    <RoundedBox
      key={key}
      args={[1.95, 0.37, 0.37]}
      radius={0.09}
      smoothness={4}
      rotation={[0, 0, rotationZ]}
      castShadow
    >
      <meshPhysicalMaterial
        color={COLORS.obsidian}
        roughness={0.15}
        metalness={0.65}
        clearcoat={1}
        clearcoatRoughness={0.1}
        transmission={mobile ? 0 : 0.35}
        ior={1.4}
        thickness={0.5}
        envMapIntensity={1.4}
      />
      <Edges scale={1.002} color={COLORS.cyanGlow} transparent opacity={0.25} />
    </RoundedBox>
  )

  return (
    <group ref={groupRef}>
      {beam(Math.PI / 4, 'beam-a')}
      {beam(-Math.PI / 4, 'beam-b')}
      <RoundedBox
        args={[0.98, 0.11, 0.11]}
        radius={0.05}
        smoothness={4}
        rotation={[0, 0, Math.PI / 4]}
        position={[0, 0, 0.16]}
      >
        <meshPhysicalMaterial
          ref={innerRef}
          color={COLORS.cyanBright}
          emissive={COLORS.cyanBright}
          emissiveIntensity={1.15}
          roughness={0.2}
          metalness={0}
        />
      </RoundedBox>
      <RoundedBox
        args={[0.98, 0.11, 0.11]}
        radius={0.05}
        smoothness={4}
        rotation={[0, 0, -Math.PI / 4]}
        position={[0, 0, 0.16]}
      >
        <meshPhysicalMaterial
          color={COLORS.cyanBright}
          emissive={COLORS.cyanBright}
          emissiveIntensity={0.95}
          roughness={0.2}
          metalness={0}
          transparent
          opacity={0.92}
        />
      </RoundedBox>
    </group>
  )
}
