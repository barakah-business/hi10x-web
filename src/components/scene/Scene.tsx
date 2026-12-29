import * as THREE from 'three'
import { useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { SCENE } from '../../lib/brand'
import { CameraRig } from './CameraRig'
import { LightsAndEnv } from './LightsAndEnv'
import { MatchFilaments } from './MatchFilaments'
import { NodeField } from './NodeField'
import { TenOCore } from './TenOCore'

export function Scene() {
  const groupRef = useRef<THREE.Group>(null)
  const size = useThree((state) => state.size)
  const viewport = useThree((state) => state.viewport)
  const desktop = size.width >= 1024
  const compact = size.width < 768
  const offsetX = size.width > 900 ? viewport.width * 0.22 : 0
  const offsetY = compact ? 2.0 : 0
  const scale = compact ? 0.52 : 0.86

  return (
    <>
      <LightsAndEnv />
      <group
        ref={groupRef}
        position={[offsetX, offsetY, 0]}
        scale={scale}
      >
        <TenOCore />
        <NodeField />
        <MatchFilaments />
      </group>
      <CameraRig target={groupRef} />
      {desktop && SCENE.enableBloomDesktop && (
        <EffectComposer multisampling={0}>
          <>
            <Bloom
              intensity={SCENE.bloomIntensity}
              luminanceThreshold={SCENE.bloomLuminanceThreshold}
              mipmapBlur
            />
            <Vignette offset={0.35} darkness={0.45} />
          </>
        </EffectComposer>
      )}
    </>
  )
}
