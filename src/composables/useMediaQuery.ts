export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
export const COARSE_POINTER_QUERY = '(pointer: coarse)'

/**
 * Non-reactive checks, safe outside a component setup. Every motion decision
 * in the app routes through these so reduced-motion users never get an
 * animation we forgot to gate.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

export function isCoarsePointer(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia(COARSE_POINTER_QUERY).matches
}
