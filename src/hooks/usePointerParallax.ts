import { useEffect, useRef } from 'react'

export interface PointerPosition {
  x: number
  y: number
}

/** Tracks normalized pointer position in [-1, 1] without re-renders. */
export function usePointerParallax(enabled = true) {
  const pointer = useRef<PointerPosition>({ x: 0, y: 0 })

  useEffect(() => {
    if (!enabled) return
    const handler = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', handler, { passive: true })
    return () => window.removeEventListener('pointermove', handler)
  }, [enabled])

  return pointer
}
