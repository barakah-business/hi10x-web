'use client'

import { Canvas } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { SCENE } from '../../lib/brand'
import { HeroPoster } from '../fallback/HeroPoster'
import { Scene } from '../scene/Scene'

export default function MatchFieldCanvas() {
  const reduced = useReducedMotion()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(true)
  const [ready, setReady] = useState(false)
  const [mobile, setMobile] = useState(false)

  useEffect(() => {
    const update = () => setMobile(window.innerWidth < 768)
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  useEffect(() => {
    const element = wrapperRef.current
    if (!element) return
    const observer = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? true),
      { threshold: 0.05 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  if (reduced) {
    return <HeroPoster />
  }

  const dpr: [number, number] = mobile ? [1, 1.25] : [1, 1.75]

  return (
    <div ref={wrapperRef} className="absolute inset-0" aria-hidden="true">
      <div
        className="absolute inset-0 transition-opacity duration-400"
        style={{ opacity: ready ? 0 : 1 }}
        aria-hidden="true"
      >
        <HeroPoster />
      </div>
      <Canvas
        dpr={dpr}
        frameloop={inView ? 'always' : 'never'}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ fov: SCENE.cameraFov, position: SCENE.cameraPosition, near: 0.1, far: 60 }}
        onCreated={() => setReady(true)}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: ready ? 1 : 0,
          transition: 'opacity 400ms ease',
        }}
      >
        <Scene />
      </Canvas>
    </div>
  )
}
