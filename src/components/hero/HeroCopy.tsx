'use client'

import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { COPY } from '../../lib/brand'

export const HEADLINE_OPTION = 'A' as const

const TRUST_ITEMS = [
  {
    label: '90% Match Precision',
    path: 'M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6l7-3zm-1.2 12.6l5-5-1.4-1.4-3.6 3.6-1.6-1.6-1.4 1.4 3 3z',
  },
  {
    label: 'Invite-Only',
    path: 'M16 11a4 4 0 10-4-4 4 4 0 004 4zm-8 0a4 4 0 10-3.2-6.4A6 6 0 016 11a6 6 0 01-1.8 3.6A4 4 0 008 11zm8 2c-2.7 0-8 1.3-8 4v3h16v-3c0-2.7-5.3-4-8-4z',
  },
  {
    label: '30 Members/Chapter',
    path: 'M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 14.3 7.2 16.9l.9-5.4L4.2 7.7l5.4-.8L12 2z',
  },
  {
    label: '30-Day Money-Back',
    path: 'M12 2a10 10 0 100 20 10 10 0 000-20zm4.2 7.2l-5 5-2.4-2.4-1.4 1.4 3.8 3.8 6.4-6.4-1.4-1.4z',
  },
]

export function HeroCopy() {
  const reduced = useReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const primaryRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    if (reduced) return undefined

    const navElement = document.querySelector('[data-nav]')
    const ctx = gsap.context(() => {
      if (navElement) gsap.set(navElement, { y: -12, autoAlpha: 0 })
      gsap.set('.headline-line-inner', { yPercent: 110 })
      gsap.set('[data-fade-item]', { y: 12, autoAlpha: 0 })

      const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } })
      if (navElement) timeline.to(navElement, { y: 0, autoAlpha: 1, duration: 0.3 }, 0)
      timeline.to('.headline-line-inner', { yPercent: 0, duration: 0.9, stagger: 0.09 }, 0.15)
      timeline.to(
        '[data-fade-item]',
        { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.07 },
        0.45,
      )
    }, root)
    return () => ctx.revert()
  }, [reduced])

  const handleMagnetic = (event: React.PointerEvent<HTMLAnchorElement>) => {
    if (reduced || !primaryRef.current) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 12
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 8
    gsap.to(event.currentTarget, { x, y, duration: 0.35, ease: 'power3.out' })
  }

  const resetMagnetic = () => {
    if (primaryRef.current) {
      gsap.to(primaryRef.current, { x: 0, y: 0, duration: 0.4, ease: 'elastic.out(1, 0.45)' })
    }
  }

  return (
    <div ref={rootRef} className="w-full max-w-[740px]">
      <p
        data-fade-item
        className="inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[0.08em] text-[#0077B6]"
      >
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00C2FF] opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#00C2FF]" />
        </span>
        Invite-Only · India&apos;s AI Business Hub
      </p>

      <h1
        data-headline
        className="mt-6 font-[family-name:var(--font-sora)] text-[clamp(2.4rem,4vw,3.95rem)] font-semibold leading-[0.98] tracking-[-0.03em] text-[#0B1320]"
      >
        <span className="block overflow-hidden pb-1">
          <span className="headline-line-inner block">Match. Connect. Grow.</span>
        </span>
        <span className="block overflow-hidden pb-2">
          <span className="headline-line-inner block">
            Get to{' '}
            <span className="bg-gradient-to-r from-[#A50D13] to-[#0B1320] bg-clip-text text-transparent">
              10X
            </span>
            .
          </span>
        </span>
      </h1>

      <p
        data-fade-item
        className="mt-6 max-w-[520px] text-lg leading-relaxed text-[#4A5A6F]"
      >
        {COPY.subcopy}
      </p>

      <div data-fade-item className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <a
          ref={primaryRef}
          href="#apply"
          onPointerMove={handleMagnetic}
          onPointerLeave={resetMagnetic}
          className="group relative inline-flex min-h-12 items-center justify-center overflow-hidden rounded-full bg-[#A50D13] px-6 py-3.5 font-medium text-white shadow-[0_8px_30px_-8px_rgba(165,13,19,0.55)] transition-colors hover:bg-[#C4161F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0077B6]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-[120%] bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 group-hover:translate-x-[120%]"
          />
          <span className="relative">{COPY.primaryCTA}</span>
        </a>
        <a
          href="#10x-path"
          className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#0B1320]/15 bg-white/50 px-6 py-3.5 font-medium text-[#0B1320] backdrop-blur transition-colors hover:border-[#0077B6]/40 hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0077B6]"
        >
          {COPY.secondaryCTA} <span aria-hidden="true" className="ml-1">→</span>
        </a>
      </div>

      <ul
        data-fade-item
        className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-3 font-mono text-[11px] uppercase tracking-[0.08em] text-[#4A5A6F]"
        aria-label="Trust highlights"
      >
        {TRUST_ITEMS.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="text-[#0077B6]">
              <path d={item.path} />
            </svg>
            {item.label}
          </li>
        ))}
      </ul>

      <div
        data-fade-item
        className="mt-10 inline-flex items-center gap-2 rounded-full border border-[#0B1320]/10 bg-white/50 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#4A5A6F] backdrop-blur"
      >
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#00C2FF]" aria-hidden="true" />
        TenO Engine · Live
      </div>
    </div>
  )
}
