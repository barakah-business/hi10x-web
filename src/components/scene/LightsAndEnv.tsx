import { Environment, Lightformer } from '@react-three/drei'
import { COLORS } from '../../lib/brand'

export function LightsAndEnv() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[-4, 6, 5]} intensity={1.1} color="#ffffff" />
      <directionalLight position={[5, 2, -4]} intensity={0.7} color={COLORS.cyanBright} />
      <directionalLight position={[-4, -3, 2]} intensity={0.35} color={COLORS.crimson} />
      <Environment resolution={128}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={4}
            position={[-4, 3, -1]}
            scale={[6, 2.5, 1]}
            color="#ffffff"
          />
          <Lightformer
            form="rect"
            intensity={2.2}
            position={[4, 1, -2]}
            scale={[4, 1.6, 1]}
            color={COLORS.cyanGlow}
          />
          <Lightformer
            form="circle"
            intensity={1.2}
            position={[-2, -3, 2]}
            scale={[2.5, 2.5, 1]}
            color="#ffd9d9"
          />
        </group>
      </Environment>
    </>
  )
}
