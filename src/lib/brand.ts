/**
 * Hi10xHub Brand Tokens & Copy Constants
 * Centralized tunables — no magic numbers scattered across components.
 */

// ——— Color tokens (matching the spec) ———
export const COLORS = {
  // Canvas / background
  canvas: '#F8FAFC',
  canvas2: '#EEF3F8',
  ink: '#0B1320',
  slate: '#4A5A6F',
  obsidian: '#0A1220',

  // Accent colors
  crimson: '#A50D13',
  crimsonHover: '#C4161F',
  cyanDeep: '#0077B6',
  cyanBright: '#00C2FF',
  cyanGlow: '#7BE8FF',

  // Derived / UI
  card: '#FFFFFF',
  border: '#E2E8F0',
} as const

// ——— Match type categories (4 types) ———
export type MatchType = 1 | 2 | 3 | 4

export const MATCH_TYPES: Record<MatchType, string> = {
  1: 'Clients',
  2: 'Support Partners',
  3: 'Referral Partners',
  4: 'Collaborators',
}

// ——— Copy constants ———
export const COPY = {
  // Headline options (expose as constant at top of HeroCopy.tsx)
  headlineOptions: {
    A: 'Match. Connect. Grow. Get to 10X.',
    B: "India's AI-Powered Business Matchmaking Hub.",
    C: 'Stop Networking. Start Matching for Revenue.',
  } as const,

  // Default headline
  defaultHeadline: 'A' as const,

  // Subcopy
  subcopy:
    'Hi10xHub connects verified founders and business owners through intent-based, AI-matched introductions — so every connection has a reason, a fit, and a measurable outcome.',

  // Primary CTA
  primaryCTA: 'Apply for Membership',

  // Secondary CTA
  secondaryCTA: 'Explore the 10X Path',

  // Trust strip
  trustStrip: {
    label: '90% MATCH PRECISION · INVITE-ONLY · 30 MEMBERS/CHAPTER · 30-DAY MONEY-BACK',
    // 12px SVG icons: shield, users, star, refund
  } as const,
} as const

// ——— Tunable scene parameters ———
export const SCENE = {
  // Core position in screen space (percent X, percent Y)
  corePosition: { x: 68, y: 50 },

  // Core size (units)
  coreSize: 1.8,

  // Node field
  nodeCount: 56,
  nodesPerBand: 14,
  bandRadii: [1.9, 2.3, 2.6, 2.9] as const,
  bandTilts: [18, -22, 12, -16] as const, // degrees

  // Filaments
  filamentCadence: 4.0, // seconds ( ±0.5s jitter )
  filamentMinConcurrent: 0,
  filamentMaxConcurrent: 2,

  // Camera
  cameraFov: 38,
  cameraPosition: [0, 0, 9.5],

  // Post-processing
  enableBloomDesktop: true,
  bloomIntensity: 0.35,
  bloomLuminanceThreshold: 0.85,

  // Reduced motion
  reducedMotionFallback: 'poster', // 'poster' or 'disabled'

  // DPR caps
  dprDesktop: [1, 1.75],
  dprMobile: [1, 1.25],
} as const

// ——— CSS-related tunables ———
export const CSS = {
  // Scrim
  scrimDesktop: 'from-[#F8FAFC] via-[#F8FAFC]/90 to-transparent',
  scrimMobile: 'from-[#F8FAFC] via-[#F8FAFC]/90 to-transparent', // top-to-bottom via config

  // Grid gutters
  gridGutter: 6,

  // Nav pill
  navHeight: 'max-h-[60px]',

  // CTA magnetic range
  magneticRange: 6, // px
} as const