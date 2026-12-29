/**
 * Monotone cubic (Fritsch–Carlson) keyframe tracks over story time τ.
 * Flat tangents at both ends; values never overshoot.
 */

export type TrackKeys = ReadonlyArray<readonly [number, number]>

export interface Track {
  values: number[]
  times: number[]
  slopes: number[]
}

export function createTrack(keys: TrackKeys): Track {
  const times = keys.map(([time]) => time)
  const values = keys.map(([, value]) => value)
  const slopes: number[] = []

  for (let i = 0; i < keys.length - 1; i += 1) {
    const dx = times[i + 1] - times[i]
    const dy = values[i + 1] - values[i]
    slopes.push(dx > 0 ? dy / dx : 0)
  }

  const tangents: number[] = new Array(keys.length).fill(0)
  for (let i = 1; i < keys.length - 1; i += 1) {
    const left = slopes[i - 1] ?? 0
    const right = slopes[i] ?? 0
    if (left === 0 || right === 0 || Math.sign(left) !== Math.sign(right)) {
      tangents[i] = 0
      continue
    }
    const widthLeft = (times[i] ?? 0) - (times[i - 1] ?? 0)
    const widthRight = (times[i + 1] ?? 0) - (times[i] ?? 0)
    const w1 = widthRight + 2 * widthLeft
    const w2 = 2 * widthRight + widthLeft
    // Weighted harmonic mean (Fritsch–Carlson), preserving direction.
    const harmonic = (w1 + w2) / (w1 / left + w2 / right)
    tangents[i] = Math.sign(left) * Math.min(3 * Math.abs(left), 3 * Math.abs(right), Math.abs(harmonic))
  }

  return { values, times, slopes: tangents }
}

export function sampleTrack(track: Track, time: number): number {
  const { times, values, slopes } = track
  const lastIndex = times.length - 1
  if (time <= (times[0] ?? 0)) return values[0] ?? 0
  if (time >= (times[lastIndex] ?? 0)) return values[lastIndex] ?? 0

  let segment = 0
  while (segment < lastIndex - 1 && time > (times[segment + 1] ?? 0)) segment += 1

  const t0 = times[segment] ?? 0
  const t1 = times[segment + 1] ?? t0
  const width = t1 - t0
  const u = width > 0 ? (time - t0) / width : 0
  const u2 = u * u
  const u3 = u2 * u
  const h00 = 2 * u3 - 3 * u2 + 1
  const h10 = u3 - 2 * u2 + u
  const h01 = -2 * u3 + 3 * u2
  const h11 = u3 - u2
  const m0 = slopes[segment] ?? 0
  const m1 = slopes[segment + 1] ?? 0
  return (
    h00 * (values[segment] ?? 0) +
    h10 * width * m0 +
    h01 * (values[segment + 1] ?? 0) +
    h11 * width * m1
  )
}

/** Piecewise-linear story-time mapping from smoothed scroll s to τ. */
const STORY_S = [0, 2.5, 3.0, 10.5, 11.1, 18.0]
const STORY_TAU = [3.2, 5.7, 7.0, 14.5, 15.7, 22.6]

export function storyTime(smoothedScroll: number): number {
  const s = smoothedScroll
  if (s <= STORY_S[0]) return STORY_TAU[0]
  for (let i = 0; i < STORY_S.length - 1; i += 1) {
    const s0 = STORY_S[i]
    const s1 = STORY_S[i + 1]
    if (s >= s0 && s <= s1) {
      const t0 = STORY_TAU[i]
      const t1 = STORY_TAU[i + 1]
      return t0 + ((s - s0) / (s1 - s0)) * (t1 - t0)
    }
  }
  return STORY_TAU[STORY_TAU.length - 1]
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))
export const clamp01 = (value: number) => clamp(value, 0, 1)
export const smoothstep = (value: number) => {
  const t = clamp01(value)
  return t * t * (3 - 2 * t)
}
