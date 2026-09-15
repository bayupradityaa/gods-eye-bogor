import type { Directive, DirectiveBinding } from 'vue'
import { prefersReducedMotion } from '@/composables/useMediaQuery'

/**
 * Entrance animation, opt-in per element: `v-reveal` or `v-reveal="120"` for a
 * delay in milliseconds.
 *
 * Two rules shaped this:
 *
 * 1. Content is never withheld. Entrances always start from a legible state,
 *    so if the observer never fires — no IntersectionObserver, reduced motion,
 *    a background tab, a failed animation — the page simply renders. Nothing
 *    here can leave a section invisible.
 * 2. Reduced motion gets no entrance at all, not a fast one.
 */

const REVEAL_DISTANCE = 14 // px
const REVEAL_DURATION = 520 // ms
const REVEAL_STAGGER_CAP = 240 // ms — a long list must not take a second to appear

let observer: IntersectionObserver | null = null

function ensureObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        play(entry.target as HTMLElement)
        observer?.unobserve(entry.target)
      }
    },
    // Fires slightly before the element is on screen, so the motion has
    // finished by the time it is properly in view rather than starting then.
    { rootMargin: '0px 0px -12% 0px', threshold: 0.08 },
  )
  return observer
}

function play(el: HTMLElement) {
  const delay = Number(el.dataset.revealDelay ?? 0)

  // Promotion is taken only for the duration of the animation. Setting it at
  // mount would leave every off-screen card holding a compositor layer.
  el.style.willChange = 'opacity, transform'

  const animation = el.animate(
    [
      { opacity: 0, transform: `translateY(${REVEAL_DISTANCE}px)` },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    {
      duration: REVEAL_DURATION,
      delay: Math.min(delay, REVEAL_STAGGER_CAP),
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      // Nothing is held on the element afterwards: no fill, no inline styles
      // to clean up, so hover transforms and later theme changes stay in
      // control of the element itself.
      fill: 'backwards',
    },
  )

  // `finished` rather than an `animationend` listener: these are Web Animations
  // API animations, which resolve their own promise and never fire the CSS event.
  animation.finished
    .catch(() => {
      // Cancelled — the element was removed mid-flight. Nothing to undo.
    })
    .finally(() => {
      el.style.willChange = ''
    })
}

export const vReveal: Directive<HTMLElement, number | undefined> = {
  mounted(el, binding: DirectiveBinding<number | undefined>) {
    if (prefersReducedMotion()) return

    const delay = typeof binding.value === 'number' ? binding.value : 0
    if (delay) el.dataset.revealDelay = String(delay)

    const io = ensureObserver()
    // No observer support: leave the element exactly as authored.
    if (!io) return

    io.observe(el)
  },

  unmounted(el) {
    observer?.unobserve(el)
  },
}
