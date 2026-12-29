'use client'

import * as THREE from 'three'
import Image from 'next/image'
import { useEffect, useRef } from 'react'
import styles from './styles.module.css'

const HUBS: Array<[number, number, number]> = [
  [-3, 1.9, 0],
  [3, 1.9, -0.5],
  [-3, -1.9, -0.5],
  [3, -1.9, 0],
]
const HUB_COLORS = ['#b9121b', '#0f5f9c', '#1fb4e8', '#e2555c']
const TAG_NAMES = ['TenO', 'Ready-to-pay clients', 'Support partners', 'Referral partners', 'Collaborators']
const STEPS = [
  { title: 'Random contacts', text: 'Many meetings, little relevance.' },
  { title: 'TenO matches', text: 'Four kinds of connection built around your goals.' },
  { title: '10X momentum', text: 'The right matches, working together for growth.' },
]

export function HeroParticles() {
  const stageRef = useRef<HTMLDivElement>(null)
  const buttonsRef = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    const el = stageRef.current
    if (!el) return undefined
    const btns = buttonsRef.current.filter(
      (button): button is HTMLButtonElement => button !== null,
    )

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      el.textContent = '10X'
      el.style.cssText =
        'font:800 8rem Montserrat;display:grid;place-items:center;color:#b9121b'
      return () => {
        el.textContent = ''
        el.style.cssText = ''
      }
    }

    const still = window.matchMedia('(prefers-reduced-motion:reduce)').matches
    const N = window.innerWidth < 820 ? 1100 : 2200
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100)
    const group = new THREE.Group()
    scene.add(group)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    el.appendChild(renderer.domElement)

    const rnd = (amount: number) => (Math.random() - 0.5) * amount
    const col = (hex: string) => new THREE.Color(hex)

    // Sample "10X" from a 2D canvas to form the final particle state.
    const sampleCanvas = document.createElement('canvas')
    sampleCanvas.width = 400
    sampleCanvas.height = 180
    const sampleCtx = sampleCanvas.getContext('2d')
    const points2d: Array<[number, number]> = []
    let split = 200
    if (sampleCtx) {
      sampleCtx.font = '900 160px Arial'
      sampleCtx.textAlign = 'center'
      sampleCtx.textBaseline = 'middle'
      sampleCtx.fillText('10X', 200, 95)
      const data = sampleCtx.getImageData(0, 0, 400, 180).data
      for (let j = 0; j < 180; j += 2) {
        for (let i = 0; i < 400; i += 2) {
          if (data[(j * 400 + i) * 4 + 3] > 128) points2d.push([i, j])
        }
      }
      split =
        200 -
        sampleCtx.measureText('10X').width / 2 +
        sampleCtx.measureText('10').width
    }

    const positions: number[][] = [[], [], []]
    const colors: number[][] = [[], [], []]
    const hubColors = HUB_COLORS.map(col)
    for (let i = 0; i < N; i += 1) {
      positions[0].push(rnd(10), rnd(7), rnd(5))
      colors[0].push(0.62, 0.68, 0.75)
      const hubIndex = i % 4
      const hub = HUBS[hubIndex]
      if (i % 10 < 7) {
        const offset = new THREE.Vector3(rnd(1), rnd(1), rnd(1))
          .normalize()
          .multiplyScalar(0.75 * Math.cbrt(Math.random()))
        positions[1].push(hub[0] + offset.x, hub[1] + offset.y, hub[2] + offset.z)
      } else {
        const u = Math.random()
        positions[1].push(hub[0] * u + rnd(0.08), hub[1] * u + rnd(0.08), hub[2] * u)
      }
      const hubColor = hubColors[hubIndex]
      colors[1].push(hubColor.r, hubColor.g, hubColor.b)
      const sampled = points2d[Math.floor(Math.random() * points2d.length)] ?? [200, 90]
      const sampledColor = col(sampled[0] < split ? '#c4141c' : '#168bd0')
      positions[2].push((sampled[0] - 200) / 45, (95 - sampled[1]) / 45, rnd(0.5))
      colors[2].push(sampledColor.r, sampledColor.g, sampledColor.b)
    }

    const geometry = new THREE.BufferGeometry()
    const pos = new Float32Array(positions[0])
    const clr = new Float32Array(colors[0])
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(clr, 3))

    const dotCanvas = document.createElement('canvas')
    dotCanvas.width = dotCanvas.height = 32
    const dotCtx = dotCanvas.getContext('2d')
    if (dotCtx) {
      dotCtx.fillStyle = '#fff'
      dotCtx.arc(16, 16, 15, 0, 7)
      dotCtx.fill()
    }
    group.add(
      new THREE.Points(
        geometry,
        new THREE.PointsMaterial({
          size: 0.085,
          map: new THREE.CanvasTexture(dotCanvas),
          vertexColors: true,
          transparent: true,
          alphaTest: 0.4,
        }),
      ),
    )
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.7, 1),
      new THREE.MeshBasicMaterial({ color: '#0f5f9c', wireframe: true, transparent: true }),
    )
    group.add(core)

    const tags = TAG_NAMES.map((name, i) => {
      const element = document.createElement('div')
      element.className = styles.tag
      element.textContent = name
      el.appendChild(element)
      const base = i ? HUBS[i - 1] : [0, 0, 0]
      return {
        element,
        vector: new THREE.Vector3(base[0], base[1], base[2]).add(
          new THREE.Vector3(0, i ? (i < 3 ? 1 : -1) : 0, 0),
        ),
      }
    })

    let state = 0
    let timer: number | undefined
    let mx = 0
    let my = 0
    let width = 0
    let height = 0
    let on = true
    let last = 0
    let raf = 0

    const go = (next: number) => {
      state = next
      btns.forEach((button, i) => button.setAttribute('aria-pressed', String(i === next)))
    }
    const play = () => {
      window.clearInterval(timer)
      if (!still) timer = window.setInterval(() => go((state + 1) % 3), 4200)
    }
    const clickHandlers = btns.map((button, i) => {
      const handler = () => {
        window.clearInterval(timer)
        go(i)
      }
      button.addEventListener('click', handler)
      return handler
    })

    const onResize = () => {
      width = el.clientWidth
      height = el.clientHeight
      renderer.setSize(width, height)
      camera.aspect = width / height
      camera.position.z = Math.max(11, 12.5 / camera.aspect)
      camera.updateProjectionMatrix()
    }
    const onPointerMove = (event: PointerEvent) => {
      mx = event.clientX / window.innerWidth - 0.5
      my = event.clientY / window.innerHeight - 0.5
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onPointerMove)
    onResize()

    const observer = new IntersectionObserver((entries) => {
      on = entries[0]?.isIntersecting ?? true
    })
    observer.observe(el)

    if (still) {
      go(2)
    } else {
      go(0)
      play()
    }

    const projected = new THREE.Vector3()
    const frame = (ms: number) => {
      raf = window.requestAnimationFrame(frame)
      if (!on) return
      const dt = Math.min((ms - last) / 1000, 0.05)
      last = ms
      const alpha = still ? 1 : 1 - Math.exp(-3 * dt)
      const targetPositions = positions[state] ?? positions[0]
      const targetColors = colors[state] ?? colors[0]
      for (let i = 0; i < N * 3; i += 1) {
        const targetPos = targetPositions[i] ?? 0
        const targetClr = targetColors[i] ?? 0
        pos[i] = (pos[i] ?? 0) + (targetPos - (pos[i] ?? 0)) * alpha
        clr[i] = (clr[i] ?? 0) + (targetClr - (clr[i] ?? 0)) * alpha
      }
      const positionAttribute = geometry.getAttribute('position')
      const colorAttribute = geometry.getAttribute('color')
      if (positionAttribute) positionAttribute.needsUpdate = true
      if (colorAttribute) colorAttribute.needsUpdate = true
      if (!still) {
        group.rotation.y +=
          (mx * 0.5 + Math.sin(ms / 2600) * (state === 2 ? 0.12 : 0.22) - group.rotation.y) * alpha
        group.rotation.x += (my * 0.25 - group.rotation.x) * alpha
        core.rotation.y = ms / 2000
      }
      const coreMaterial = core.material as THREE.MeshBasicMaterial
      coreMaterial.opacity += ((state === 1 ? 0.9 : 0) - coreMaterial.opacity) * alpha
      group.updateMatrixWorld()
      tags.forEach((tag) => {
        projected.copy(tag.vector).applyMatrix4(group.matrixWorld).project(camera)
        tag.element.style.left = `${((projected.x + 1) * width) / 2}px`
        tag.element.style.top = `${((1 - projected.y) * height) / 2}px`
        tag.element.style.opacity = state === 1 ? '1' : '0'
      })
      renderer.render(scene, camera)
    }
    raf = window.requestAnimationFrame(frame)

    return () => {
      window.cancelAnimationFrame(raf)
      window.clearInterval(timer)
      btns.forEach((button, i) => {
        const handler = clickHandlers[i]
        if (handler) button.removeEventListener('click', handler)
      })
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onPointerMove)
      observer.disconnect()
      tags.forEach((tag) => tag.element.remove())
      renderer.domElement.remove()
      geometry.dispose()
      scene.traverse((object) => {
        if (object instanceof THREE.Points || object instanceof THREE.Mesh) {
          const materials = Array.isArray(object.material) ? object.material : [object.material]
          materials.forEach((material) => material.dispose())
        }
      })
      renderer.dispose()
    }
  }, [])

  return (
    <div className={styles.root}>
      <section className={styles.hero}>
        <header className={styles.siteHeader}>
          <Image
            src="/brand/hi10x-logo.png"
            alt="Hi10xHub. Match, Connect, Grow."
            width={170}
            height={67}
            priority
          />
        </header>
        <main className={styles.main}>
          <div>
            <h1>
              Stop networking.
              <br />
              Start matching.
            </h1>
            <p>
              TenO, our AI engine, connects you with clients, partners and collaborators who fit
              your business, so you can work towards 10X growth.
            </p>
            <div className={styles.cta}>
              <a className={styles.primary} href="https://www.hi10xhub.com/founding-circle-page">
                Start free trial
              </a>
              <a href="https://www.hi10xhub.com/solutions">Explore solutions</a>
            </div>
          </div>
          <div
            ref={stageRef}
            className={styles.stage}
            role="img"
            aria-label="Scattered contacts organise into four kinds of business match, then form 10X"
          />
          <div className={styles.steps}>
            {STEPS.map((step, i) => (
              <button
                key={step.title}
                type="button"
                ref={(button) => {
                  buttonsRef.current[i] = button
                }}
                aria-pressed={i === 0}
              >
                <b>{step.title}</b>
                <span>{step.text}</span>
              </button>
            ))}
          </div>
        </main>
      </section>
    </div>
  )
}
