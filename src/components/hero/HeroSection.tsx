'use client'

import dynamic from 'next/dynamic'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { HeroPoster } from '../fallback/HeroPoster'
import { HeroCopy } from './HeroCopy'
import { HeroNav } from './HeroNav'

const MatchFieldCanvas = dynamic(() => import('./MatchFieldCanvas'), {
  ssr: false,
  loading: () => <HeroPoster />,
})

export function HeroSection() {
  const reduced = useReducedMotion()

  return (
    <section
      id="top"
      aria-label="Hero"
      className="relative min-h-[100svh] overflow-hidden bg-[linear-gradient(180deg,#F8FAFC_0%,#EEF3F8_100%)]"
    >
      {/* Soft brand blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[68%] top-[32%] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#00C2FF]/12 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[8%] left-[18%] h-[360px] w-[360px] rounded-full bg-[#A50D13]/7 blur-[120px]"
      />
      {/* Fine dot matrix */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:radial-gradient(circle,#0B1320_1px,transparent_1px)] [background-size:24px_24px]"
      />
      {/* Film grain */}
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.025] mix-blend-multiply">
        <filter id="hero-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#hero-grain)" />
      </svg>

      {/* 3D match field */}
      <div className="absolute inset-0 z-10">
        {reduced ? <HeroPoster /> : <MatchFieldCanvas />}
      </div>

      {/* Readability scrims */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[15] bg-gradient-to-r from-[#F8FAFC] via-[#F8FAFC]/90 to-transparent max-md:bg-gradient-to-b max-md:from-transparent max-md:via-[#F8FAFC]/35 max-md:to-[#F8FAFC]/95 md:left-0 md:w-[58%]"
      />

      <HeroNav />

      <div className="relative z-20 mx-auto grid min-h-[100svh] w-full max-w-7xl grid-cols-4 px-6 pb-20 max-md:pt-[33svh] md:grid-cols-12 md:px-12 md:pt-40">
        <div className="col-span-4 flex items-start md:col-span-7">
          <HeroCopy />
        </div>
      </div>

      {/* Scroll cue (desktop) */}
      {!reduced && (
        <div
          aria-hidden="true"
          className="absolute bottom-6 left-1/2 z-20 hidden -translate-x-1/2 flex-col items-center gap-2 md:flex"
        >
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#4A5A6F]">Scroll</span>
          <span className="block h-6 w-px origin-top animate-pulse bg-[#0077B6]" />
        </div>
      )}
    </section>
  )
}
