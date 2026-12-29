'use client'

import Image from 'next/image'
import { useEffect, useRef } from 'react'
import styles from './styles.module.css'

interface IndustryData {
  headline: string
  subline: string
  matches: Array<[string, string]>
}

const DATA: Record<string, IndustryData> = {
  Pharma: {
    headline: 'Contract manufacturer',
    subline: 'Seeks healthcare brands. Offers production.',
    matches: [
      ['Healthcare brand', 'Needs a production partner.'],
      ['Cold-chain firm', 'Moves your products safely.'],
      ['Regulatory consultant', 'Advises brands seeking manufacturers.'],
      ['Exporter', 'Opens overseas markets.'],
    ],
  },
  Engineering: {
    headline: 'Components maker, operations head',
    subline: 'Seeks equipment makers. Offers precision parts.',
    matches: [
      ['Equipment maker', 'Needs precision parts.'],
      ['Automation firm', 'Can speed up your line.'],
      ['Industrial consultant', 'Knows buyers seeking suppliers.'],
      ['Distributor', 'Reaches new regions.'],
    ],
  },
  IT: {
    headline: 'Software start-up founder',
    subline: 'Seeks manufacturers. Offers software.',
    matches: [
      ['Manufacturer', 'Wants to digitise operations.'],
      ['Cloud provider', 'Hosts and scales your product.'],
      ['Chartered accountant', 'Advises firms needing software.'],
      ['System integrator', 'Sells alongside you.'],
    ],
  },
  Consulting: {
    headline: 'Finance advisor',
    subline: 'Seeks growing SMEs. Offers funding advice.',
    matches: [
      ['Growing SME', 'Planning to raise funds.'],
      ['Legal firm', 'Handles your clients’ compliance.'],
      ['Banker', 'Meets owners needing advice.'],
      ['Marketing agency', 'Serves the same clients.'],
    ],
  },
}

const POSITIONS: Array<[number, number]> = [
  [50, 50],
  [23, 16],
  [77, 16],
  [23, 84],
  [77, 84],
]
const ROLES = ['You', 'Client', 'Support partner', 'Referrer', 'Collaborator']
const CAPTIONS = [
  'Thousands of contacts. Few that matter.',
  'Tell us what you seek and offer.',
  'TenO finds your fit.',
  'Meet your matches.',
  'Connect. Grow.',
]
const SVG_NS = 'http://www.w3.org/2000/svg'

export function PrivateIntroduction() {
  const stageRef = useRef<HTMLDivElement>(null)
  const crowdRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const tabsRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const tenRef = useRef<HTMLDivElement>(null)
  const capRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const stage = stageRef.current
    const crowd = crowdRef.current
    const svg = svgRef.current
    const tabsHost = tabsRef.current
    const ring = ringRef.current
    const ten = tenRef.current
    const cap = capRef.current
    if (!stage || !crowd || !svg || !tabsHost || !ring || !ten || !cap) return undefined

    const names = Object.keys(DATA)
    const still = window.matchMedia('(prefers-reduced-motion:reduce)').matches

    for (let i = 0; i < 48; i += 1) {
      const dot = document.createElement('i')
      dot.style.cssText = `left:${Math.random() * 92}%;top:${Math.random() *
        92}%;transform:translateZ(${-Math.random() * 500}px)`
      crowd.append(dot)
    }

    const lines: SVGLineElement[] = []
    POSITIONS.slice(1).forEach((point) => {
      const line = document.createElementNS(SVG_NS, 'line')
      line.setAttribute('x1', '50')
      line.setAttribute('y1', '50')
      line.setAttribute('x2', String(point[0]))
      line.setAttribute('y2', String(point[1]))
      svg.append(line)
      lines.push(line)
    })

    const cards = POSITIONS.map((point) => {
      const card = document.createElement('div')
      card.className = styles.card
      card.tabIndex = 0
      card.style.cssText = `left:${point[0]}%;top:${point[1]}%;z-index:2`
      stage.append(card)
      return card
    })

    let industry = 0
    let time = 0
    let last = 0
    let hold = false
    let phase = -1
    let raf = 0

    const fillCard = (card: HTMLElement, role: string, title: string, body: string) => {
      const label = document.createElement('em')
      label.textContent = role
      const example = document.createElement('u')
      example.textContent = 'Example'
      label.append(example)
      const heading = document.createElement('b')
      heading.textContent = title
      const text = document.createElement('span')
      text.textContent = body
      card.replaceChildren(label, heading, text)
    }

    const load = (index: number) => {
      industry = index
      phase = -1
      const entry = DATA[names[index] ?? names[0]]
      if (!entry) return
      tabs.forEach((tab, j) => tab.setAttribute('aria-pressed', String(j === index)))
      cards.forEach((card, j) => {
        if (j === 0) {
          fillCard(card, ROLES[0] ?? 'You', entry.headline, entry.subline)
        } else {
          const match = entry.matches[j - 1] ?? ['', '']
          fillCard(card, ROLES[j] ?? '', match[0], match[1])
        }
        card.className = styles.card
      })
    }

    const draw = () => {
      const nextPhase =
        time < 3 ? 0 : time < 5 ? 1 : time < 7 ? 2 : time < 13 ? 3 + Math.floor((time - 7) / 1.5) : 7
      if (nextPhase === phase) return
      phase = nextPhase
      cards.forEach((card, j) => {
        const isOn = j > 0 ? phase >= j + 2 : phase >= 1 && phase < 7
        card.classList.toggle(styles.on, isOn)
        card.classList.toggle(styles.hot, j > 0 && phase === j + 2)
      })
      lines.forEach((line, j) => {
        line.style.opacity = phase >= j + 3 ? (phase === 7 ? '1' : '0.55') : '0'
      })
      ring.className = `${styles.ring} ${phase === 2 && !still ? styles.on : ''}`
      ten.className = `${styles.ten} ${phase === 7 ? styles.on : ''}`
      Array.from(crowd.children).forEach((dot, j) => {
        ;(dot as HTMLElement).style.opacity = phase < 2 ? '1' : j % 5 ? '0.08' : '0.4'
      })
      cap.textContent = CAPTIONS[phase < 3 ? phase : phase < 7 ? 3 : 4] ?? ''
    }

    const tabs = names.map((name, i) => {
      const tab = document.createElement('button')
      tab.type = 'button'
      tab.textContent = name
      tab.addEventListener('click', () => {
        load(i)
        time = still ? 15 : 3
      })
      tabsHost.append(tab)
      return tab
    })

    const holdHandlers = cards.map((card) => {
      const enter = () => {
        hold = true
      }
      const leave = () => {
        hold = false
      }
      card.addEventListener('pointerenter', enter)
      card.addEventListener('pointerleave', leave)
      card.addEventListener('focus', enter)
      card.addEventListener('blur', leave)
      return { card, enter, leave }
    })

    load(0)
    if (still) {
      time = 15
      draw()
    }

    const frame = (ms = 0) => {
      raf = window.requestAnimationFrame(frame)
      const dt = Math.min((ms - last) / 1000, 0.1)
      last = ms
      if (!still && !hold) {
        time += dt
        if (time > 16) {
          time = 0
          load((industry + 1) % names.length)
        }
      }
      draw()
    }
    raf = window.requestAnimationFrame(frame)

    return () => {
      window.cancelAnimationFrame(raf)
      holdHandlers.forEach(({ card, enter, leave }) => {
        card.removeEventListener('pointerenter', enter)
        card.removeEventListener('pointerleave', leave)
        card.removeEventListener('focus', enter)
        card.removeEventListener('blur', leave)
        card.remove()
      })
      tabs.forEach((tab) => tab.remove())
      crowd.replaceChildren()
      svg.replaceChildren()
      cap.textContent = ''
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
          <h1>Meet the people who move your business forward.</h1>
          <p>
            TenO, our AI engine, introduces you to clients, partners and collaborators suited to
            your goals.
          </p>
          <a className={styles.cta} href="https://www.hi10xhub.com/founding-circle-page">
            Start your free 7-day trial
          </a>
          <small>
            5 AI matches. Quick sign-up.
            <br />
            Open trial. Verified membership.
          </small>
        </div>
        <div className={styles.show}>
          <div ref={tabsRef} className={styles.tabs} aria-label="Choose an industry" />
          <div ref={stageRef} className={styles.stage}>
            <div ref={crowdRef} className={styles.crowd} aria-hidden="true" />
            <svg
              ref={svgRef}
              className={styles.svg}
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            />
            <div ref={ringRef} className={styles.ring} aria-hidden="true" />
            <div ref={tenRef} className={styles.ten} aria-hidden="true">
              10X
            </div>
          </div>
          <p ref={capRef} className={styles.cap} />
        </div>
      </section>
    </div>
  )
}
