'use client'

import Image from 'next/image'
import { useEffect, useRef } from 'react'
import styles from './styles.module.css'

const CHIP_TEXTS = [
  'Cold pitches',
  'Another event',
  'Unread cards',
  'Random leads',
  'Wrong fit',
  'No follow-up',
  'Ad spend',
  'Endless groups',
]

const MATCHES: Array<[string, string]> = [
  ['Client', 'Needs what you offer.'],
  ['Support partner', 'Helps you deliver.'],
  ['Referrer', 'Knows who needs you.'],
  ['Collaborator', 'Helps you expand.'],
]

const MOON_LABELS = ['Noise', 'TenO', 'You']
const NAV_LABELS = ['01  The noise', '02  TenO focuses', '03  Your matches']
const ROLL_WORDS = ['client.', 'partner.', 'referrer.', 'collaborator.']

export function OutOfNoise() {
  const loadRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const rollRef = useRef<HTMLSpanElement>(null)
  const moonRef = useRef<HTMLDivElement>(null)
  const buttonsRef = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    const scene = sceneRef.current
    const loadElement = loadRef.current
    const roll = rollRef.current
    const moon = moonRef.current
    if (!scene || !loadElement || !roll || !moon) return undefined

    const buttons = buttonsRef.current.filter(
      (button): button is HTMLButtonElement => button !== null,
    )
    const still = window.matchMedia('(prefers-reduced-motion:reduce)').matches

    const make = (className: string, text: string) => {
      const element = document.createElement('div')
      element.className = className
      element.textContent = text
      scene.append(element)
      return element
    }

    const chips = CHIP_TEXTS.map((text) => make(styles.chip, text))
    const matches = MATCHES.map(([title, body]) => {
      const element = make(styles.match, '')
      const heading = document.createElement('b')
      heading.textContent = title
      const text = document.createElement('span')
      text.textContent = body
      const example = document.createElement('span')
      example.textContent = 'Example'
      text.append(document.createElement('br'), example)
      element.append(heading, text)
      return element
    })

    let stage = 0
    let word = 0
    let timer: number | undefined
    let rollTimer: number | undefined

    const place = () => {
      const width = scene.clientWidth
      const height = scene.clientHeight
      const radiusX = Math.min(width / 2 - 70, 250)
      const radiusY = height / 2 - 40
      chips.forEach((chip, i) => {
        const angle = i * 0.785 + 0.3
        const radius = i % 2 ? 1 : 0.75
        const inside = stage > 0
        chip.style.transform = `translate(-50%,-50%) translate3d(${
          inside ? 0 : Math.cos(angle) * radiusX * radius
        }px,${inside ? 0 : Math.sin(angle) * radiusY}px,${
          inside ? -300 : (i % 3) * 50 - 50
        }px) scale(${inside ? 0.2 : 1})`
        chip.style.opacity = inside ? '0' : '1'
      })
      const matchX = Math.max(0, width / 2 - (window.innerWidth <= 860 ? 75 : 95))
      matches.forEach((match, i) => {
        const signX = i % 2 ? 1 : -1
        const signY = i < 2 ? -1 : 1
        const onStage = stage === 2
        match.style.transform = `translate(-50%,-50%) translate3d(${
          onStage ? signX * matchX : 0
        }px,${onStage ? signY * (height / 2 - 75) : 0}px,${
          onStage ? 20 : -300
        }px) rotateY(${onStage ? -signX * 10 : 80}deg)`
        match.style.transitionDelay = onStage ? `${i * 0.18}s` : '0s'
        match.style.opacity = onStage ? '1' : '0'
      })
    }

    const go = (next: number) => {
      stage = next
      scene.dataset.s = String(next)
      moon.textContent = MOON_LABELS[next] ?? ''
      buttons.forEach((button, i) =>
        button.setAttribute('aria-pressed', String(i === next)),
      )
      place()
    }

    const play = () => {
      window.clearInterval(timer)
      if (!still) timer = window.setInterval(() => go((stage + 1) % 3), 4500)
    }

    const clickHandlers = buttons.map((button, i) => {
      const handler = () => {
        go(i)
        play()
      }
      button.addEventListener('click', handler)
      return handler
    })

    const onResize = () => place()
    const onPointerMove = (event: PointerEvent) => {
      if (still) return
      const moveX = event.clientX / window.innerWidth - 0.5
      const moveY = event.clientY / window.innerHeight - 0.5
      scene.style.transform = `rotateY(${moveX * 10}deg) rotateX(${-moveY * 8}deg)`
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onPointerMove)

    if (!still) {
      rollTimer = window.setInterval(() => {
        word = (word + 1) % 4
        roll.style.transform = `translateY(${-1.15 * word}em)`
      }, 2200)
    }

    const start = () => {
      if (still) {
        go(2)
        return
      }
      go(0)
      play()
    }

    let loadTimer: number | undefined
    if (still) {
      start()
    } else {
      let count = 0
      loadTimer = window.setInterval(() => {
        count = Math.min(100, count + 4)
        loadElement.textContent = String(count).padStart(3, '0')
        if (count === 100) {
          window.clearInterval(loadTimer)
          loadElement.classList.add(styles.done)
          start()
        }
      }, 28)
    }

    return () => {
      window.clearInterval(timer)
      window.clearInterval(rollTimer)
      window.clearInterval(loadTimer)
      buttons.forEach((button, i) => {
        const handler = clickHandlers[i]
        if (handler) button.removeEventListener('click', handler)
      })
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onPointerMove)
      chips.forEach((chip) => chip.remove())
      matches.forEach((match) => match.remove())
      scene.style.transform = ''
      roll.style.transform = ''
    }
  }, [])

  return (
    <div className={styles.root}>
      <div ref={loadRef} className={styles.load} aria-hidden="true">
        000
      </div>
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
              Find your next
              <span className={styles.roll}>
                <span ref={rollRef} className={styles.rollInner}>
                  {ROLL_WORDS.map((rollWord) => (
                    <i key={rollWord}>{rollWord}</i>
                  ))}
                </span>
              </span>
            </h1>
            <p>
              Out of the noise, into focus. TenO finds the business connections that fit you and
              brings them to your WhatsApp.
            </p>
            <a className={styles.cta} href="https://www.hi10xhub.com/founding-circle-page">
              Start your free 7-day trial
            </a>
          </div>
          <div ref={sceneRef} className={styles.scene} data-s="0" aria-hidden="true">
            <div className={styles.orbit} />
            <div className={styles.sun} />
            <div ref={moonRef} className={styles.moon}>
              Noise
            </div>
          </div>
        </main>
        <nav className={styles.nav} aria-label="How TenO works">
          {NAV_LABELS.map((label, i) => (
            <button
              key={label}
              type="button"
              ref={(button) => {
                buttonsRef.current[i] = button
              }}
              aria-pressed={i === 0}
            >
              {label}
            </button>
          ))}
        </nav>
      </section>
    </div>
  )
}
