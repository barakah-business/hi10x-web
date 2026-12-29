'use client'

import { useEffect, useRef, useState } from 'react'
import { ThreadEngine, defaultFanUniforms, type FrameState } from './glEngine'
import styles from './styles.module.css'
import { clamp01, createTrack, lerp, sampleTrack, smoothstep, storyTime } from './tracks'

const SECTORS = {
  Pharma: {
    you: 'Contract manufacturer',
    seek: 'food brands',
    offer: 'custom packaging',
    matches: [
      ['Client', 'Healthcare brand', 'Needs a production partner.'],
      ['Support partner', 'Cold-chain firm', 'Moves your products safely.'],
      ['Referrer', 'Regulatory consultant', 'Advises brands seeking manufacturers.'],
      ['Collaborator', 'Exporter', 'Opens overseas markets.'],
    ],
  },
  Engineering: {
    you: 'Operations head, components maker',
    seek: 'equipment makers',
    offer: 'precision parts',
    matches: [
      ['Client', 'Equipment maker', 'Needs precision parts.'],
      ['Support partner', 'Automation firm', 'Can speed up your line.'],
      ['Referrer', 'Industrial consultant', 'Knows buyers seeking suppliers.'],
      ['Collaborator', 'Distributor', 'Reaches new regions.'],
    ],
  },
  IT: {
    you: 'Software start-up founder',
    seek: 'manufacturers',
    offer: 'software',
    matches: [
      ['Client', 'Manufacturer', 'Wants to digitise operations.'],
      ['Support partner', 'Cloud provider', 'Hosts and scales your product.'],
      ['Referrer', 'Chartered accountant', 'Advises firms needing software.'],
      ['Collaborator', 'System integrator', 'Sells alongside you.'],
    ],
  },
  Consulting: {
    you: 'Finance advisor',
    seek: 'growing SMEs',
    offer: 'funding advice',
    matches: [
      ['Client', 'Growing SME', 'Planning to raise funds.'],
      ['Support partner', 'Legal firm', 'Handles your clients’ compliance.'],
      ['Referrer', 'Banker', 'Meets owners needing advice.'],
      ['Collaborator', 'Marketing agency', 'Serves the same clients.'],
    ],
  },
} as const

type SectorName = keyof typeof SECTORS

const TUBE_PATH: Array<[number, number, number]> = [
  [-3.4, -1.3, 0.2],
  [-2.6, -1.1, 0.3],
  [-1.9, -0.5, 0.2],
  [-1.5, 0.5, 0.1],
  [-1.7, 1.2, 0],
  [-1.1, 1.5, -0.1],
  [-0.3, 1.3, 0],
  [0.2, 0.7, 0.1],
  [0.5, 0.1, 0.1],
  [0.4, -0.6, 0.2],
  [0.9, -1.0, 0.3],
  [1.6, -0.9, 0.4],
  [2.2, -0.4, 0.5],
  [2.7, 0.1, 0.6],
  [3.1, 0.4, 0.8],
  [3.6, 0.5, 1.0],
]

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

interface ScrambleChar {
  element: HTMLSpanElement
  char: string
}

function prepareScramble(element: HTMLElement): ScrambleChar[] {
  const chars: ScrambleChar[] = []
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  const textNodes: Text[] = []
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text)
  textNodes.forEach((node) => {
    const parent = node.parentNode
    if (!parent) return
    const fragment = document.createDocumentFragment()
    node.textContent.split('').forEach((char) => {
      const span = document.createElement('span')
      span.textContent = char
      fragment.append(span)
      chars.push({ element: span, char })
    })
    parent.replaceChild(fragment, node)
  })
  return chars
}

function applyScramble(chars: ScrambleChar[], progress: number, seedOffset: number) {
  const resolved = Math.floor(clamp01(progress) * chars.length)
  chars.forEach(({ element, char }, index) => {
    if (index < resolved || char === ' ' || char === '\n') {
      element.textContent = char
      element.style.opacity = '1'
    } else {
      const randomChar = GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
      element.textContent = randomChar ?? char
      element.style.opacity = '0.45'
      void seedOffset
    }
  })
  if (progress >= 1) {
    chars.forEach(({ element, char }) => {
      element.textContent = char
      element.style.opacity = '1'
    })
  }
}

function LogoMark() {
  return (
    <svg className={styles.logoMark} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.5" stroke="rgba(245,244,247,.4)" />
      <path
        d="M7.5 16.5V7.5l9 9V7.5"
        stroke="#3ee0d0"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="18.2" cy="6" r="2" fill="#ff3b5c" />
    </svg>
  )
}

function EyebrowRing() {
  return (
    <svg className={styles.eyebrowRing} viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.5" stroke="#3ee0d0" strokeWidth="1.6" />
      <circle cx="7" cy="7" r="1.8" fill="#3ee0d0" />
    </svg>
  )
}

export function PrivateIntroductionStory() {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  const sectionBRef = useRef<HTMLDivElement>(null)
  const sectionCRef = useRef<HTMLDivElement>(null)
  const captionRef = useRef<HTMLParagraphElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelWrapRef = useRef<HTMLDivElement>(null)
  const wipeRef = useRef<HTMLSpanElement>(null)
  const heroParaRef = useRef<HTMLParagraphElement>(null)
  const secondaryRef = useRef<HTMLButtonElement>(null)
  const navItemsRef = useRef<Array<HTMLElement | null>>([])
  const scrambleRefs = useRef<Record<string, HTMLElement | null>>({})
  const [sector, setSector] = useState<SectorName>('Pharma')

  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    const canvas = canvasRef.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let engine: ThreadEngine | null = null
    try {
      if (canvas) engine = new ThreadEngine(canvas)
    } catch (error) {
      engine = null
      console.warn('variant-6 WebGL unavailable, showing DOM only', error)
      if (canvas) canvas.style.display = 'none'
    }

    const tubePoints = new Float32Array(48)
    TUBE_PATH.forEach((point, i) => {
      tubePoints[i * 3] = point[0]
      tubePoints[i * 3 + 1] = point[1]
      tubePoints[i * 3 + 2] = point[2]
    })

    const heroFan = defaultFanUniforms()
    const brushFan = defaultFanUniforms()
    const beamFan = defaultFanUniforms()
    beamFan.tubePoints = tubePoints
    brushFan.tubePoints = tubePoints
    heroFan.tubePoints = tubePoints

    const dollyTrack = createTrack([
      [3.2, 0],
      [3.6, 0.5],
      [4.0, 2.4],
      [4.4, 3.2],
      [5.4, 3.5],
      [8.2, 3.0],
      [11.0, 1.6],
      [14.5, 0.8],
      [18.6, 0],
    ])
    const yawTrack = createTrack([
      [3.2, 0],
      [4.0, 0.18],
      [7.0, 0],
    ])
    const introGrowTrack = createTrack([
      [0.2, 0],
      [0.4, 0.26],
      [0.6, 0.43],
      [1.0, 0.72],
      [1.5, 0.9],
      [2.1, 1],
    ])
    const wallXTrack = createTrack([
      [0, 0.47],
      [3.2, 0.47],
      [3.6, 0.48],
      [4.6, 0.53],
      [7.0, 0.55],
    ])
    const brushRevealTrack = createTrack([
      [4.6, 0],
      [4.7, 0.2],
      [4.85, 0.38],
      [5.0, 0.52],
      [5.2, 0.68],
      [5.5, 0.86],
      [5.9, 1],
    ])
    const brushDroopTrack = createTrack([
      [4.6, 2.2],
      [7.0, 2.0],
      [7.6, 0.9],
      [8.2, 0.2],
      [9.2, 0.1],
    ])
    const brushSpreadTrack = createTrack([
      [4.6, 1.0],
      [7.0, 1.1],
      [8.2, 1.8],
      [9.8, 2.2],
    ])
    const brushOriginXTrack = createTrack([
      [4.6, 0.605],
      [7.0, 0.6],
      [9.8, 1.08],
    ])
    const brushOriginYTrack = createTrack([
      [4.6, 0.5],
      [9.8, 0.18],
    ])
    const w2Track = createTrack([
      [8.5, 0.38],
      [9.05, 0.42],
      [9.1, 0.49],
      [9.25, 0.52],
      [9.8, 0.58],
      [10.5, 0.62],
      [11.5, 0.7],
    ])
    const beamRevealTrack = createTrack([
      [9.0, 0],
      [9.3, 0.2],
      [9.6, 0.45],
      [10.0, 0.8],
      [10.4, 1],
    ])
    const beamAnchorTrack = createTrack([
      [9.0, 0.52],
      [9.3, 0.58],
      [9.6, 0.62],
      [10.0, 0.66],
      [10.4, 0.5],
    ])
    const rollTrack = createTrack([
      [9.0, 0],
      [12.0, -0.35],
      [12.4, -0.52],
      [12.8, -0.7],
      [13.1, -1.15],
      [13.4, -1.8],
      [13.7, -2.62],
      [14.0, -3.1],
      [14.5, -Math.PI],
    ])
    const hornTrack = createTrack([
      [9.0, 0.04],
      [9.6, 0.4],
      [10.4, 0.09],
      [12.0, 0.09],
      [13.4, 0],
    ])
    const ringTrack = createTrack([
      [13.4, 1.0],
      [14.5, 1.35],
      [15.7, 1.35],
      [16.4, 0.03],
    ])
    const twistTrack = createTrack([
      [12.4, 0.6],
      [14.5, 2.75],
    ])
    const tubeScaleTrack = createTrack([
      [16.0, 0.7],
      [16.5, 0.82],
      [17.0, 0.98],
      [17.5, 1.08],
      [18.0, 1.22],
      [18.2, 1.5],
      [18.4, 1.9],
    ])
    const tubePushTrack = createTrack([
      [16.0, 0],
      [16.8, 0.4],
      [17.4, 0.7],
      [18.0, 1.1],
      [18.2, 2.0],
      [18.4, 2.8],
    ])
    const irisInnerTrack = createTrack([
      [18.6, 0.03],
      [18.8, 0.04],
      [19.2, 0.09],
      [19.6, 0.16],
      [20.2, 0.32],
    ])
    const irisOuterTrack = createTrack([
      [18.6, 0.05],
      [18.8, 0.09],
      [19.2, 0.19],
      [19.6, 0.45],
      [20.2, 0.95],
    ])
    const panelProgressTrack = createTrack([
      [19.3, 0],
      [20.2, 0.45],
      [21.4, 0.85],
      [22.6, 1],
    ])

    const scrambleElements: Record<string, ScrambleChar[]> = {}
    Object.entries(scrambleRefs.current).forEach(([key, element]) => {
      if (element) scrambleElements[key] = prepareScramble(element)
    })

    let portrait = false
    let viewportW = window.innerWidth
    let viewportH = window.innerHeight

    const applyLayout = () => {
      viewportW = window.innerWidth
      viewportH = window.innerHeight
      portrait = viewportW <= 820 || viewportW / viewportH < 1
      const unit = portrait ? viewportW / 430 : Math.min(viewportW / 1440, viewportH / 900)
      root.style.setProperty('--u', `${unit}px`)
      if (engine && canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.6)
        engine.resize(
          Math.round(viewportW * dpr),
          Math.round(viewportH * dpr),
          dpr,
        )
      }
    }
    applyLayout()
    window.addEventListener('resize', applyLayout)

    let smoothed = 0
    let introTime = reduced ? 99 : 0
    let lastTimestamp = performance.now()
    let raf = 0

    const unitPx = () =>
      parseFloat(getComputedStyle(root).getPropertyValue('--u')) || viewportW / 1440

    const frame = (now: number) => {
      raf = window.requestAnimationFrame(frame)
      const dtMs = Math.min(now - lastTimestamp, 100)
      lastTimestamp = now
      const dt = dtMs / 1000
      introTime += dt

      const scrollUnit = 0.22 * viewportH
      const target = scrollUnit > 0 ? Math.min(window.scrollY / scrollUnit, 18) : 0
      if (reduced) {
        smoothed = target
      } else {
        smoothed = target + (smoothed - target) * Math.exp(-dtMs / 150)
      }
      const tau = storyTime(smoothed)
      const u = unitPx()
      const aspect = viewportW / Math.max(viewportH, 1)
      const halfHAt6 = Math.tan((15 * Math.PI) / 180) * 6

      // ----- Hero fan -----
      const dropProgress = smoothstep((tau - 3.2) / 2.2)
      const heroOriginY = (portrait ? 0.36 : 0.55) + 0.25 * dropProgress
      const thinProgress = smoothstep((tau - 7.0) / 1.4)
      heroFan.origin = [1 + (portrait ? 0 : 0.15 * smoothstep((tau - 9.2) / 2.4)), heroOriginY]
      heroFan.len = 2.1 * (portrait ? 1.5 : 1)
      heroFan.spread = 2.05 * (portrait ? 0.85 : 1) * lerp(1, 0.38, thinProgress)
      heroFan.waveAmp = lerp(0.012, 0.23, smoothstep((tau - 3.2) / 2.2))
      heroFan.curl = 0.35 * smoothstep((tau - 3.2) / 2.2)
      heroFan.droop = 0.15
      heroFan.reveal = reduced ? 1 : sampleTrack(introGrowTrack, introTime)
      heroFan.density =
        lerp(1, 0.3, thinProgress) *
        (reduced ? 1 : 0.3 + 0.7 * smoothstep((introTime - 0.3) / 1.7))
      heroFan.wallX = sampleTrack(wallXTrack, tau)
      const wallSettle = reduced ? 1 : smoothstep((introTime - 1.9) / 1.1)
      const wallFade = 1 - smoothstep((tau - 7.2) / 1.0)
      heroFan.wallDim = wallSettle * wallFade
      heroFan.alpha =
        0.16 *
        lerp(1, 0.75, thinProgress) *
        (1 - smoothstep((tau - 9.2) / 2.4))
      heroFan.width = 1.05
      heroFan.focus = 6 - sampleTrack(dollyTrack, tau) * 0.9
      heroFan.dof = 0.35

      // ----- Brush -----
      brushFan.origin = [sampleTrack(brushOriginXTrack, tau), sampleTrack(brushOriginYTrack, tau)]
      brushFan.len = 1.3 * (portrait ? 1.5 : 1)
      brushFan.spread = sampleTrack(brushSpreadTrack, tau) * (portrait ? 0.85 : 1)
      brushFan.droop = sampleTrack(brushDroopTrack, tau)
      brushFan.waveAmp = 0.05
      brushFan.curl = 0.2
      brushFan.reveal = sampleTrack(brushRevealTrack, tau)
      brushFan.width = lerp(2.0, 1.4, smoothstep((tau - 7.0) / 1.2))
      brushFan.focus = lerp(8.8, 6, smoothstep((tau - 7.0) / 1.2))
      brushFan.dof = 0.6
      brushFan.wallX = sampleTrack(w2Track, tau)
      brushFan.alpha =
        0.12 * smoothstep((tau - 4.6) / 0.4) * (1 - smoothstep((tau - 9.8) / 1.2))

      // ----- Beam / hourglass / tube -----
      const morphHG = smoothstep((tau - 13.2) / 1.3)
      const morphTube = smoothstep((tau - 16.0) / 1.2)
      beamFan.origin = [sampleTrack(beamAnchorTrack, tau), 0.5]
      beamFan.len = 1.4 * (portrait ? 1.3 : 1)
      beamFan.spread = 1.35 * (portrait ? 0.85 : 1)
      beamFan.droop = 0.1
      beamFan.waveAmp = 0.03
      beamFan.curl = 0.1
      beamFan.reveal = sampleTrack(beamRevealTrack, tau)
      beamFan.roll = sampleTrack(rollTrack, tau)
      beamFan.horn = sampleTrack(hornTrack, tau)
      beamFan.morphHG = morphHG
      beamFan.morphTube = morphTube
      beamFan.snap = morphHG
      beamFan.twist = sampleTrack(twistTrack, tau)
      beamFan.ringR = sampleTrack(ringTrack, tau)
      beamFan.hgCenter = [0, 0]
      beamFan.width = lerp(1.9, 2.9, morphHG)
      beamFan.focus = tau > 13.2 && tau < 13.6 ? 15 : 6
      beamFan.dof = tau > 13.2 && tau < 13.6 ? 1.2 : 0.4
      beamFan.bundleR = lerp(0.02, 0.026, smoothstep((tau - 16) / 2))
      beamFan.tubeScale = sampleTrack(tubeScaleTrack, tau)
      const tubeDrift = smoothstep((tau - 16) / 2.4)
      beamFan.tubeOffset = [-0.7 * tubeDrift, -0.35 * tubeDrift, sampleTrack(tubePushTrack, tau)]
      beamFan.alpha =
        0.2 *
        (1 - morphTube * 0.55) *
        smoothstep((tau - 9.0) / 0.4) *
        (1 - smoothstep((tau - 18.2) / 0.4))

      const heroGlow =
        smoothstep((tau - 3.2) / 0.2) * (1 - smoothstep((tau - 7.2) / 1.0))
      const brushGlow =
        smoothstep((tau - 8.55) / 0.45) * (1 - smoothstep((tau - 10.4) / 0.8))
      const bokehAlpha =
        (reduced ? 0 : smoothstep((introTime - 0.9) / 0.9)) *
        (1 - smoothstep((tau - 3.3) / 1.3))

      const irisAlpha =
        smoothstep((tau - 18.55) / 0.25) * lerp(1, 0.25, smoothstep((tau - 21.5) / 1.1))
      const irisCenterYNorm = lerp(0.5, 0.4, smoothstep((tau - 18.6) / 1.6))

      if (engine) {
        const dolly = sampleTrack(dollyTrack, tau)
        const state: FrameState = {
          time: introTime,
          camZ: Math.max(6 - dolly, 0.8),
          yaw: sampleTrack(yawTrack, tau),
          aspect,
          hero: heroFan,
          brush: brushFan,
          beam: beamFan,
          heroGlow,
          brushGlow,
          bokehAlpha: Math.max(bokehAlpha, 0),
          iris: {
            innerR: sampleTrack(irisInnerTrack, tau),
            outerR: sampleTrack(irisOuterTrack, tau),
            tilt: lerp(0.8, 0.5, smoothstep((tau - 18.6) / 1.6)),
            alpha: irisAlpha,
            width: 1.6,
            center: [0, (0.5 - irisCenterYNorm) * 2 * halfHAt6],
          },
          sceneScale: portrait ? 0.7 : 1,
          sceneOffset: portrait ? [0, halfHAt6 * 0.3] : [0, 0],
        }
        engine.render(state)
      }

      // ----- DOM text moments -----
      const heroEl = heroRef.current
      if (heroEl) {
        const out = smoothstep((tau - 3.6) / 0.35)
        const slide = -0.75 * viewportH * out
        heroEl.style.opacity = String(1 - out)
        heroEl.style.transform = portrait
          ? `translateY(${slide}px)`
          : `translateY(calc(-50% - 185 * var(--u) + ${slide}px))`
        heroEl.style.pointerEvents = out > 0.5 ? 'none' : 'auto'
      }

      const sectionB = sectionBRef.current
      if (sectionB) {
        const fadeIn = smoothstep((tau - 4.8) / 0.35)
        const fadeOut = smoothstep((tau - 7.0) / 0.9)
        const slide = -0.45 * viewportH * fadeOut
        sectionB.style.opacity = String(Math.min(fadeIn, 1 - fadeOut))
        sectionB.style.transform = portrait
          ? `translateY(${slide}px)`
          : `translateY(calc(-50% + 66 * var(--u) + ${slide}px))`
        sectionB.style.pointerEvents = 'none'
      }

      const sectionC = sectionCRef.current
      if (sectionC) {
        const fadeIn = smoothstep((tau - 14.0) / 0.5)
        const fadeOut = smoothstep((tau - 15.75) / 0.7)
        const slide = -0.4 * viewportH * fadeOut
        sectionC.style.opacity = String(Math.min(fadeIn, 1 - fadeOut))
        sectionC.style.transform = portrait
          ? `translate(-50%, ${slide}px)`
          : `translate(-50%, calc(-50% + 168 * var(--u) + ${slide}px))`
        sectionC.style.pointerEvents = 'none'
      }

      const caption = captionRef.current
      if (caption) {
        const opacity =
          smoothstep((tau - 3.6) / 0.35) * (1 - smoothstep((tau - 5.6) / 0.6))
        caption.style.opacity = String(opacity)
      }

      const panel = panelRef.current
      const panelWrap = panelWrapRef.current
      if (panel) {
        const progress = sampleTrack(panelProgressTrack, tau)
        const rise = (1 - progress) * 0.62 * viewportH
        const rotateX = 48 * (1 - progress)
        panel.style.opacity = String(smoothstep((tau - 19.3) / 0.9))
        panel.style.transform = portrait
          ? `translate(-50%, ${rise}px) rotateX(${rotateX}deg)`
          : `translate(-50%, calc(-50% + ${rise}px)) rotateX(${rotateX}deg)`
        if (panelWrap) panelWrap.style.pointerEvents = tau > 20.4 ? 'auto' : 'none'
      }

      // ----- Intro (time-based) -----
      navItemsRef.current.forEach((item, index) => {
        if (!item) return
        const start = 0.067 + index * 0.02
        const opacity = reduced ? 1 : smoothstep((introTime - start) / 0.08)
        item.style.opacity = String(opacity)
      })
      if (wipeRef.current) {
        const wipe = reduced ? 1 : smoothstep((introTime - 0.83) / 0.3)
        wipeRef.current.style.transform = `scaleX(${wipe})`
      }
      if (heroParaRef.current) {
        heroParaRef.current.style.opacity = String(
          reduced ? 1 : smoothstep((introTime - 0.97) / 0.33),
        )
      }
      if (secondaryRef.current) {
        secondaryRef.current.style.opacity = String(
          reduced ? 1 : smoothstep((introTime - 1.17) / 0.13),
        )
      }

      // ----- Scrambles -----
      const heroScramble = reduced
        ? 1
        : clamp01((introTime - 0.13) / 0.9)
      if (scrambleElements.heroEyebrow) applyScramble(scrambleElements.heroEyebrow, heroScramble, 0)
      if (scrambleElements.heroLine1) applyScramble(scrambleElements.heroLine1, heroScramble, 1)
      const heroLine2 = clamp01((introTime - 0.4) / 0.9)
      if (scrambleElements.heroLine2) applyScramble(scrambleElements.heroLine2, reduced ? 1 : heroLine2, 2)

      const bProgress = reduced ? 1 : clamp01((tau - 4.8) / 0.9)
      const bLine2 = reduced ? 1 : clamp01((tau - 5.07) / 0.9)
      if (scrambleElements.bEyebrow) applyScramble(scrambleElements.bEyebrow, bProgress, 3)
      if (scrambleElements.bLine1) applyScramble(scrambleElements.bLine1, bProgress, 4)
      if (scrambleElements.bLine2) applyScramble(scrambleElements.bLine2, bLine2, 5)

      const cProgress = reduced ? 1 : clamp01((tau - 14.0) / 0.8)
      const cLine2 = reduced ? 1 : clamp01((tau - 14.27) / 0.8)
      if (scrambleElements.cEyebrow) applyScramble(scrambleElements.cEyebrow, cProgress, 6)
      if (scrambleElements.cLine1) applyScramble(scrambleElements.cLine1, cProgress, 7)
      if (scrambleElements.cLine2) applyScramble(scrambleElements.cLine2, cLine2, 8)

      void u
    }
    raf = window.requestAnimationFrame(frame)

    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', applyLayout)
      engine?.dispose()
    }
  }, [])

  const sectorData = SECTORS[sector]

  const scrollToStory = (story: number) => {
    const unit = 0.22 * window.innerHeight
    window.scrollTo({ top: story * unit, behavior: 'smooth' })
  }

  return (
    <div ref={rootRef} className={styles.root}>
      <div className={styles.track} aria-hidden="true" />
      <div className={styles.stage}>
        <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />

        <header className={styles.nav}>
          <a
            className={styles.logo}
            href="/home-7"
            aria-label="Hi10xHub"
            ref={(el) => {
              navItemsRef.current[0] = el
            }}
          >
            <LogoMark />
            <span className={styles.logoWord}>
              hi10x<i>hub</i>
            </span>
          </a>
          <nav
            className={styles.navLinks}
            aria-label="Primary"
            ref={(el) => {
              navItemsRef.current[1] = el
            }}
          >
            <a href="#product" onClick={(e) => { e.preventDefault(); scrollToStory(3) }}>Product</a>
            <a href="#how-it-works" onClick={(e) => { e.preventDefault(); scrollToStory(6) }}>How it works</a>
            <a href="#plans" onClick={(e) => { e.preventDefault(); scrollToStory(10) }}>Plans</a>
            <a href="#faq" onClick={(e) => { e.preventDefault(); scrollToStory(14) }}>FAQ</a>
          </nav>
          <a
            className={styles.navCta}
            href="https://www.hi10xhub.com/founding-circle-page"
            ref={(el) => {
              navItemsRef.current[2] = el
            }}
          >
            Get started
          </a>
        </header>

        <div className={styles.perspective}>
          <div ref={heroRef} className={styles.heroBlock}>
            <p className={styles.eyebrow}>
              <EyebrowRing />
              <span
                ref={(el) => {
                  scrambleRefs.current.heroEyebrow = el
                }}
              >
                TenO · AI matchmaking
              </span>
            </p>
            <h1>
              <span
                ref={(el) => {
                  scrambleRefs.current.heroLine1 = el
                }}
              >
                Introductions
              </span>
              <br />
              <span
                ref={(el) => {
                  scrambleRefs.current.heroLine2 = el
                }}
              >
                worth your time.
              </span>
            </h1>
            <p ref={heroParaRef}>
              TenO finds your next client, support partner, referrer and collaborator — matched to
              what you seek and offer, briefed to you on WhatsApp.
            </p>
            <div className={styles.ctaRow}>
              <a className={styles.btnWhite} href="https://www.hi10xhub.com/founding-circle-page">
                <span ref={wipeRef} className={styles.btnWhiteWipe} aria-hidden="true" />
                <span className={styles.btnWhiteLabel}>Start your free 7-day trial</span>
                <span className={styles.btnDisc} aria-hidden="true">
                  →
                </span>
              </a>
              <button
                ref={secondaryRef}
                type="button"
                className={styles.btnDark}
                onClick={() => scrollToStory(5)}
              >
                See how it works
              </button>
            </div>
            <p className={styles.trustNote}>Open trial · Verified membership · 5 AI matches in trial</p>
          </div>

          <div ref={sectionBRef} className={styles.sectionB}>
            <p className={styles.eyebrow}>
              <EyebrowRing />
              <span
                ref={(el) => {
                  scrambleRefs.current.bEyebrow = el
                }}
              >
                About the platform
              </span>
            </p>
            <h2>
              <span
                ref={(el) => {
                  scrambleRefs.current.bLine1 = el
                }}
              >
                One Engine.
              </span>
              <br />
              <span
                ref={(el) => {
                  scrambleRefs.current.bLine2 = el
                }}
              >
                Endless Connections.
              </span>
            </h2>
            <p>
              We unify clients, partners and collaborators into a single matchmaking flow — so you
              focus on growth, not on hunting for the right people.
            </p>
          </div>

          <div ref={sectionCRef} className={styles.sectionC}>
            <p className={styles.eyebrow}>
              <EyebrowRing />
              <span
                ref={(el) => {
                  scrambleRefs.current.cEyebrow = el
                }}
              >
                The solution
              </span>
            </p>
            <h2>
              <span
                ref={(el) => {
                  scrambleRefs.current.cLine1 = el
                }}
              >
                The Future of Networking
              </span>
              <br />
              <span
                ref={(el) => {
                  scrambleRefs.current.cLine2 = el
                }}
              >
                Starts Here
              </span>
            </h2>
          </div>

          <p ref={captionRef} className={styles.caption}>
            Thousands of contacts. Few that matter.
          </p>

          <div ref={panelWrapRef} className={styles.panelWrap}>
            <article ref={panelRef} className={styles.panel} aria-label="Example TenO match briefing on WhatsApp">
              <div className={styles.panelHeader}>
                <span className={styles.orb} aria-hidden="true" />
                <span className={styles.panelTitle}>TenO · Match briefing</span>
                <span className={styles.chipExample}>Example</span>
                <span className={styles.panelWhatsApp}>WhatsApp</span>
              </div>
              <div className={styles.panelBody}>
                <div className={styles.youCard}>
                  <span className={styles.cardLabel}>You</span>
                  <h3>{sectorData.you}</h3>
                  <p>
                    Seek: {sectorData.seek} · Offer: {sectorData.offer}
                  </p>
                </div>
                <div className={styles.matches}>
                  {sectorData.matches.map(([type, name, reason]) => (
                    <div key={type} className={styles.matchRow}>
                      <span className={styles.cardLabel}>{type}</span>
                      <span className={styles.matchNameWrap}>
                        <span className={styles.matchName}>{name}</span>
                        <span className={styles.matchReason}>{reason}</span>
                      </span>
                      <span className={styles.exampleTag}>Example</span>
                      <button type="button" className={styles.viewMatch}>
                        View match
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className={styles.panelFooter}>
                <span className={styles.summary}>04 match types · 05 matches in trial · 07 days free</span>
                <div className={styles.sectorChips} role="group" aria-label="Sector">
                  {(Object.keys(SECTORS) as SectorName[]).map((name) => (
                    <button
                      key={name}
                      type="button"
                      className={styles.sectorChip}
                      aria-pressed={sector === name}
                      onClick={() => setSector(name)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
              <a className={styles.panelCta} href="https://www.hi10xhub.com/founding-circle-page">
                Start your free 7-day trial
              </a>
            </article>
          </div>
        </div>
      </div>
    </div>
  )
}
