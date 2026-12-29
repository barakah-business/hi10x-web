'use client'

import * as THREE from 'three'
import Image from 'next/image'
import { useEffect, useRef } from 'react'
import styles from './styles.module.css'

const DATA: Record<string, string[]> = {
  Pharma: ['Healthcare brand', 'Cold-chain firm', 'Exporter', 'production partner'],
  Engineering: [
    'Equipment maker',
    'Automation firm',
    'Distributor',
    'precision parts supplier',
  ],
  IT: ['Manufacturer', 'Cloud provider', 'System integrator', 'software partner'],
  Consulting: ['Growing SME', 'Legal firm', 'Banker', 'funding advisor'],
}

type LabelMesh = THREE.Mesh & { set: (text: string) => void }

export function BriefingInMotion() {
  const stageRef = useRef<HTMLDivElement>(null)
  const glRef = useRef<HTMLDivElement>(null)
  const chatRef = useRef<HTMLDivElement>(null)
  const phoneRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const pauseRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const stage = stageRef.current
    const el = glRef.current
    const chat = chatRef.current
    const phone = phoneRef.current
    const bar = barRef.current
    const pauseButton = pauseRef.current
    if (!stage || !el || !chat || !phone || !bar || !pauseButton) return undefined

    const names = Object.keys(DATA)
    const still = window.matchMedia('(prefers-reduced-motion:reduce)').matches
    let industry = 0
    let time = 0
    let step = -1
    let paused = false
    let moveX = 0
    let moveY = 0
    let draw: (alpha: number, clock: number) => void = () => {}
    let paint: () => void = () => {}

    const say = (text: string, mine?: boolean) => {
      const message = document.createElement('div')
      message.className = mine ? `${styles.msg} ${styles.me}` : styles.msg
      message.textContent = text
      chat.append(message)
      while (chat.children.length > 5 && chat.firstChild) chat.firstChild.remove()
    }

    const enter = (nextStep: number) => {
      step = nextStep
      const entry = DATA[names[industry] ?? names[0]] ?? []
      if (nextStep === 0) {
        say(`Seeking: a buyer who needs a ${entry[3]}. Offering: my services.`, true)
      }
      if (nextStep === 1) say('TenO is looking for your matches…')
      if (nextStep === 2) {
        say(`Three introductions for you (examples): ${entry.slice(0, 3).join(', ')}.`)
      }
      if (nextStep === 3) {
        say(`View the ${entry[0]?.toLowerCase()}`, true)
        say('Here is why this match may fit what you offer.')
      }
    }

    const load = (index: number) => {
      industry = index
      time = still ? 14 : 0
      step = -1
      chat.replaceChildren()
      tabs.forEach((tab, j) => tab.setAttribute('aria-pressed', String(j === index)))
      paint()
      if (still) [0, 1, 2, 3].forEach(enter)
    }

    const tabs = names.map((name, i) => {
      const tab = document.createElement('button')
      tab.type = 'button'
      tab.textContent = name
      tab.addEventListener('click', () => load(i))
      bar.insertBefore(tab, pauseButton)
      return tab
    })

    const onPauseClick = () => {
      paused = !paused
      pauseButton.textContent = paused ? 'Play' : 'Pause'
    }
    pauseButton.addEventListener('click', onPauseClick)

    const onPointerMove = (event: PointerEvent) => {
      moveX = event.clientX / window.innerWidth - 0.5
      moveY = event.clientY / window.innerHeight - 0.5
    }
    window.addEventListener('pointermove', onPointerMove)

    let renderer: THREE.WebGLRenderer | undefined
    let scene: THREE.Scene | undefined

    try {
      const webglRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer = webglRenderer
      const webglScene = new THREE.Scene()
      scene = webglScene
      const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100)
      const world = new THREE.Group()
      webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      el.append(webglRenderer.domElement)
      webglScene.add(world, new THREE.HemisphereLight('#cfe8ff', '#0a1830', 0.8))
      const sun = new THREE.DirectionalLight('#fff', 0.9)
      sun.position.set(3, 5, 6)
      webglScene.add(sun)

      const standard = (color: string, extra?: THREE.MeshStandardMaterialParameters) =>
        new THREE.MeshStandardMaterial({
          color,
          metalness: 0.6,
          roughness: 0.3,
          ...extra,
        })
      const add = (
        geometry: THREE.BufferGeometry,
        material: THREE.Material | THREE.Material[],
        parent: THREE.Object3D = world,
      ) => {
        const mesh = new THREE.Mesh(geometry, material)
        parent.add(mesh)
        return mesh
      }

      const core = new THREE.Group()
      world.add(core)
      add(
        new THREE.SphereGeometry(0.65, 48, 48),
        standard('#1688d0', { transparent: true, opacity: 0.85, emissive: '#0b4f88' }),
        core,
      )
      const rings = [1, 1.25, 1.5].map((radius, i) => {
        const ring = add(
          new THREE.TorusGeometry(radius, 0.025, 12, 90),
          standard('#c8d8ea', { metalness: 0.9 }),
          core,
        )
        ring.rotation.set(i, i * 0.8, 0)
        return ring
      })

      const makeLabel = (text: string, width: number, height: number, bg: string) => {
        const canvas = document.createElement('canvas')
        canvas.width = width * 200
        canvas.height = height * 200
        const texture = new THREE.CanvasTexture(canvas)
        const setText = (value: string) => {
          const ctx = canvas.getContext('2d')
          if (!ctx) return
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          ctx.fillStyle = bg
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.fillStyle = '#fff'
          ctx.font = '600 34px Montserrat,Arial'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(value, canvas.width / 2, canvas.height / 2, canvas.width - 30)
          texture.needsUpdate = true
        }
        setText(text)
        const side = standard('#7fa6cc')
        const mesh = add(new THREE.BoxGeometry(width, height, 0.14), [
          side,
          side,
          side,
          side,
          new THREE.MeshBasicMaterial({ map: texture }),
          side,
        ]) as LabelMesh
        mesh.set = setText
        return mesh
      }

      const cards: LabelMesh[] = Array.from({ length: 9 }, (_, i) =>
        makeLabel(i < 3 ? '' : 'Member', i < 3 ? 2.2 : 1.1, i < 3 ? 0.8 : 0.5, i < 3 ? '#173b64' : '#122844'),
      )
      const seek = makeLabel('Seek', 1.1, 0.45, '#0f5f9c')
      const offer = makeLabel('Offer', 1.1, 0.45, '#127fa8')
      const view = makeLabel('View match', 1.8, 0.6, '#c4141c')

      const shield = new THREE.Group()
      world.add(shield)
      const shieldShape = new THREE.Shape()
      shieldShape.moveTo(0, 0.6)
      shieldShape.lineTo(0.5, 0.4)
      shieldShape.quadraticCurveTo(0.5, -0.3, 0, -0.65)
      shieldShape.quadraticCurveTo(-0.5, -0.3, -0.5, 0.4)
      add(
        new THREE.ExtrudeGeometry(shieldShape, { depth: 0.18, bevelSize: 0.04, bevelThickness: 0.04 }),
        standard('#53caf0'),
        shield,
      )
      const consent = makeLabel('Your consent', 1.6, 0.4, '#122844')

      const columns = [0.7, 1.1, 1.6, 2.2, 2.9].map((targetHeight, i) => {
        const column = add(
          new THREE.BoxGeometry(0.4, 1, 0.4),
          standard('#1b5b93', { transparent: true, opacity: 0.7 }),
        )
        column.position.set(1.7 + i * 0.55, -3.6, -2)
        column.userData.targetHeight = targetHeight
        return column
      })

      const threadCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ])
      const thread = new THREE.Line(
        new THREE.BufferGeometry(),
        new THREE.LineBasicMaterial({ color: '#53caf0' }),
      )
      world.add(thread)
      const pulse = add(new THREE.SphereGeometry(0.09, 16, 16), new THREE.MeshBasicMaterial({ color: '#e8fbff' }))

      let narrow = false
      const onResizeInner = () => {
        narrow = window.innerWidth <= 900
        const width = el.clientWidth
        const height = el.clientHeight
        webglRenderer.setSize(width, height)
        camera.aspect = width / height
        camera.position.z = Math.max(12, (narrow ? 11 : 12) / camera.aspect)
        camera.updateProjectionMatrix()
      }
      window.addEventListener('resize', onResizeInner)
      onResizeInner()
      const resizeCleanup = () => window.removeEventListener('resize', onResizeInner)

      paint = () => {
        const entry = DATA[names[industry] ?? names[0]] ?? []
        entry.slice(0, 3).forEach((labelText, i) => cards[i]?.set(labelText))
      }

      const vector = new THREE.Vector3()
      draw = (alpha, clock) => {
        const go = (object: THREE.Object3D, x: number, y: number, z: number, scaleValue = 1) => {
          object.position.lerp(vector.set(x, y, z), alpha)
          object.scale.lerp(vector.set(scaleValue, scaleValue, scaleValue), alpha)
        }
        const coreX = narrow ? 0 : 3
        const coreY = narrow ? 0.3 : 1.3
        go(core, coreX, coreY, -0.5, step === 1 ? 1.2 : 1)
        rings.forEach((ring, i) => {
          if (!still) {
            ring.rotation.x += 0.003 * (i + 1) * (step === 1 ? 3 : 1)
            ring.rotation.y += 0.004
          }
        })
        const spots: Array<[number, number]> = narrow
          ? [
              [-1.7, -1.9],
              [1.7, -2.9],
              [-1.3, -3.9],
            ]
          : [
              [-3.3, 0],
              [3.2, -0.9],
              [-3.1, -2],
            ]
        cards.forEach((card, i) => {
          const orbit = i * 0.7 + clock * 0.25
          const picked = i < 3 && step >= 2
          const spot = spots[i] ?? [0, 0]
          if (picked) {
            go(card, spot[0], spot[1], 0.3, step === 3 && i ? 0.8 : 1)
          } else {
            go(
              card,
              coreX + Math.cos(orbit) * (narrow ? 2.6 : 3.4),
              coreY + Math.sin(orbit) * 2.3,
              -2 + Math.sin(orbit * 2),
              step < 1 ? 0.01 : step === 1 ? 1 : 0.55,
            )
          }
          card.rotation.y = picked ? (spot[0] < 0 ? 0.25 : -0.25) : Math.sin(orbit) * 0.4
        })
        ;[seek, offer].forEach((labelMesh, i) => {
          const inCore = step >= 1
          go(
            labelMesh,
            inCore ? coreX : (i ? 0.9 : -0.9) + (narrow ? 0 : -2.4),
            inCore ? coreY : -1 + i * 0.7,
            1,
            inCore ? 0.01 : 1,
          )
        })
        go(shield, narrow ? -2 : -3.2, narrow ? 2.4 : 2.1, 0)
        go(consent, narrow ? -2 : -3.2, narrow ? 1.45 : 1.15, 0)
        shield.rotation.y = Math.sin(clock) * 0.5
        go(view, narrow ? 1.4 : 3.1, narrow ? -4.1 : -2.4, 1, step === 3 ? 1 : 0.01)
        columns.forEach((column) => {
          const targetHeight = column.userData.targetHeight as number
          column.scale.y += ((step === 3 && !narrow ? targetHeight : 0.01) - column.scale.y) * alpha
          column.position.y = -3.6 + column.scale.y / 2
        })
        const firstCard = cards[0]
        if (firstCard) {
          const curvePoints = threadCurve.points
          curvePoints[0]?.copy(firstCard.position)
          curvePoints[1]?.set((firstCard.position.x + coreX) / 2, firstCard.position.y + 1.2, 1)
          curvePoints[2]?.set(coreX, coreY, 0)
          thread.geometry.setFromPoints(threadCurve.getPoints(40))
        }
        thread.visible = pulse.visible = step >= 2
        pulse.position.copy(threadCurve.getPoint((clock * 0.5) % 1))
        world.rotation.y += (moveX * 0.25 - world.rotation.y) * alpha
        world.rotation.x += (moveY * 0.12 - world.rotation.x) * alpha
        phone.style.transform = still
          ? ''
          : `perspective(900px) rotateY(${moveX * 14 + Math.sin(clock * 0.6) * 4}deg) rotateX(${-moveY * 8}deg)`
        webglRenderer.render(webglScene, camera)
      }

      // Store the resize cleanup on the renderer for the outer cleanup.
      ;(webglRenderer as THREE.WebGLRenderer & { __variantCleanup?: () => void }).__variantCleanup =
        resizeCleanup
    } catch {
      el.style.display = 'none'
    }

    load(0)

    let last = 0
    let clock = 0
    let onScreen = true
    const observer = new IntersectionObserver((entries) => {
      onScreen = entries[0]?.isIntersecting ?? true
    })
    observer.observe(stage)

    let raf = 0
    const frame = (ms = 0) => {
      raf = window.requestAnimationFrame(frame)
      const delta = Math.min((ms - last) / 1000, 0.05)
      last = ms
      if (!onScreen) return
      if (!paused && !still) {
        time += delta
        clock += delta
        if (time >= 16) load((industry + 1) % 4)
        const nextStep = Math.floor(time / 4)
        if (nextStep !== step) enter(nextStep)
      }
      draw(still ? 1 : 1 - Math.exp(-3.5 * delta), clock)
    }
    raf = window.requestAnimationFrame(frame)

    return () => {
      window.cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      pauseButton.removeEventListener('click', onPauseClick)
      tabs.forEach((tab) => tab.remove())
      chat.replaceChildren()
      phone.style.transform = ''
      const webglRenderer = renderer as
        | (THREE.WebGLRenderer & { __variantCleanup?: () => void })
        | undefined
      webglRenderer?.__variantCleanup?.()
      if (renderer && scene) {
        scene.traverse((object) => {
          if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
            object.geometry.dispose()
            const materials = Array.isArray(object.material)
              ? object.material
              : [object.material]
            materials.forEach((material) => {
              const withMap = material as THREE.MeshBasicMaterial
              withMap.map?.dispose()
              material.dispose()
            })
          }
        })
      }
      renderer?.domElement.remove()
      renderer?.dispose()
      el.style.display = ''
    }
  }, [])

  return (
    <div className={styles.root}>
      <section className={styles.hero}>
        <div className={styles.logo}>
          <Image
            src="/brand/hi10x-logo.png"
            alt="Hi10xHub. Match, Connect, Grow."
            width={180}
            height={71}
          />
        </div>
        <div className={styles.copy}>
          <h1>Introductions worth your time.</h1>
          <p>Tell TenO what you seek and offer. Your matches are briefed to you on WhatsApp.</p>
          <a className={styles.cta} href="https://www.hi10xhub.com/founding-circle-page">
            Start your free 7-day trial
          </a>
          <small>5 AI matches. Quick sign-up.</small>
        </div>
        <div ref={stageRef} className={styles.stage}>
          <div ref={glRef} className={styles.gl} aria-hidden="true" />
          <div ref={phoneRef} className={styles.phone}>
            <div className={styles.phoneHeader}>Hi10xHub on WhatsApp</div>
            <div ref={chatRef} className={styles.chat} />
          </div>
        </div>
        <div ref={barRef} className={styles.bar}>
          <button ref={pauseRef} type="button" id="pause">
            Pause
          </button>
        </div>
      </section>
    </div>
  )
}
