'use client'

import Image from 'next/image'
import { useEffect, useRef } from 'react'
import styles from './styles.module.css'

interface Stage {
  x: number
  y: number
  label: string
  icon: string
  mine: string
  theirs: string
}

const STAGES: Stage[] = [
  [75, 420, 'Say hello', 'M-16-12h32v20h-18l-9 8v-8h-5z', 'Join', 'Welcome to Hi10xHub.'],
  [150, 290, 'Consent', 'M0-18l15 6v10c0 10-7 15-15 19-8-4-15-9-15-19v-10zM-6-2l5 5 9-9', 'I agree', 'Thank you. Your consent is recorded.'],
  [245, 170, 'Build profile', 'M-18-9L0-17 18-9 0-1zM-18 0L0 8 18 0M-18 9l18 8 18-8', 'Profile sent', 'Personal, business and matching details saved.'],
  [380, 105, 'TenO matches', 'M-12-4h24v18h-24zM-7-4v-6a7 7 0 0 1 14 0v6', '', 'Finding your matches…'],
  [535, 190, 'Introductions', 'M-17-10h22v26h-22zM-5-16h22v26H5', '', 'You have a new match. Example: a healthcare brand.'],
  [510, 350, 'Connect', 'M-9 0a8 8 0 1 0 .1 0M9 0a8 8 0 1 0 .1 0M-3 8h6', 'View match', 'Here is who they are and why you may fit.'],
  [330, 380, 'Improve', 'M13-4a14 14 0 1 0 0 10M14-14v11H3', 'Useful', 'Thanks. Your feedback helps TenO improve.'],
].map(([x, y, label, icon, mine, theirs]) => ({
  x: x as number,
  y: y as number,
  label: label as string,
  icon: icon as string,
  mine: mine as string,
  theirs: theirs as string,
}))

const PATH_D = `M${STAGES.map((stage) => `${stage.x} ${stage.y}`).join('L')}L380 105`
const PHASE_BY_STAGE = [0, 0, 0, 1, 1, 2, 3]
const PHASE_STARTS = [0, 3, 5, 6]
const PHASE_LABELS = ['Register', 'Match', 'Connect', 'Grow']

export function MatchLine() {
  const rootRef = useRef<HTMLDivElement>(null)
  const chatRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<SVGGElement>(null)
  const buttonsRef = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    const root = rootRef.current
    const chat = chatRef.current
    const dot = dotRef.current
    if (!root || !chat || !dot) return undefined

    const nodes = Array.from(root.querySelectorAll<SVGGElement>('[data-stage-node]'))
    const phaseButtons = buttonsRef.current.filter(
      (button): button is HTMLButtonElement => button !== null,
    )
    const still = window.matchMedia('(prefers-reduced-motion:reduce)').matches
    let current = 0
    let timer: number | undefined

    const say = (text: string, mine?: boolean) => {
      if (!text) return
      const message = document.createElement('div')
      message.className = mine ? `${styles.msg} ${styles.me}` : styles.msg
      message.textContent = text
      chat.append(message)
      while (chat.children.length > 6 && chat.firstChild) chat.firstChild.remove()
    }

    const show = (index: number) => {
      current = index
      const stage = STAGES[index]
      if (!stage) return
      if (!index) chat.replaceChildren()
      say(stage.mine, true)
      say(stage.theirs)
      nodes.forEach((node, j) => node.classList.toggle(styles.on, j === index))
      phaseButtons.forEach((button, j) =>
        button.setAttribute('aria-pressed', String(j === PHASE_BY_STAGE[index])),
      )
      dot.style.transform = `translate(${stage.x}px, ${stage.y + 10}px)`
    }

    const play = () => {
      window.clearInterval(timer)
      if (!still) {
        timer = window.setInterval(() => show((current + 1) % STAGES.length), 2800)
      }
    }

    const jump = (index: number) => {
      chat.replaceChildren()
      show(index)
      play()
    }

    const cleanups: Array<() => void> = []
    nodes.forEach((node, j) => {
      const onClick = () => jump(j)
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          jump(j)
        }
      }
      node.addEventListener('click', onClick)
      node.addEventListener('keydown', onKeyDown)
      cleanups.push(() => {
        node.removeEventListener('click', onClick)
        node.removeEventListener('keydown', onKeyDown)
      })
    })
    phaseButtons.forEach((button, j) => {
      const startIndex = PHASE_STARTS[j] ?? 0
      const onClick = () => jump(startIndex)
      button.addEventListener('click', onClick)
      cleanups.push(() => button.removeEventListener('click', onClick))
    })

    show(0)
    play()

    return () => {
      window.clearInterval(timer)
      cleanups.forEach((cleanup) => cleanup())
      chat.replaceChildren()
    }
  }, [])

  return (
    <div ref={rootRef} className={styles.root}>
      <section className={styles.hero}>
        <Image
          className={styles.logo}
          src="/brand/hi10x-logo.png"
          alt="Hi10xHub. Match, Connect, Grow."
          width={170}
          height={67}
          priority
        />
        <div className={styles.copy}>
          <h1>Meet the people who move your business forward.</h1>
          <p>
            Join on WhatsApp, tell us what you seek and offer, and let TenO find your matches.
          </p>
          <a className={styles.cta} href="https://www.hi10xhub.com/founding-circle-page">
            Start your free 7-day trial
          </a>
          <small>5 AI matches. Open trial, verified membership.</small>
        </div>
        <div className={styles.board}>
          <div className={styles.phone} aria-live="off">
            <div className={styles.phoneHeader}>Hi10xHub on WhatsApp</div>
            <div ref={chatRef} className={styles.chat} />
          </div>
          <svg viewBox="0 0 640 500" aria-label="Seven stages from joining to feedback">
            <path className={styles.path} d={PATH_D} />
            <path className={styles.flow} d={PATH_D} />
            {STAGES.map((stage, i) => (
              <g
                key={stage.label}
                data-stage-node=""
                className={`${styles.node} ${i === 4 ? styles.match : ''}`}
                tabIndex={0}
                role="button"
                aria-label={stage.label}
                transform={`translate(${stage.x} ${stage.y})`}
              >
                <g className={styles.lift}>
                  <path className={styles.l} d="M-52 0L0 26V44L-52 18z" />
                  <path className={styles.r} d="M52 0L0 26V44L52 18z" />
                  <path className={styles.top} d="M0-26L52 0 0 26-52 0z" />
                  <path
                    className={styles.ic}
                    transform="translate(0 -26)"
                    d={stage.icon}
                  />
                </g>
                <text y="66">{stage.label}</text>
              </g>
            ))}
            <g ref={dotRef} className={styles.dot}>
              <circle r="8" fill="#1fb4e8" stroke="#fff" strokeWidth="3" />
            </g>
          </svg>
          <div className={styles.phases}>
            {PHASE_LABELS.map((label, i) => (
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
          </div>
        </div>
      </section>
    </div>
  )
}
