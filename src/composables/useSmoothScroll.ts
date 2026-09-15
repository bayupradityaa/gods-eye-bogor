import { ref } from 'vue'
import { prefersReducedMotion, isCoarsePointer } from './useMediaQuery'

/**
 * One owner for everything that moves the document.
 *
 * Previously Lenis was booted in `App.vue` while the navbar ran its own scroll
 * listener, both modal components toggled `body.no-scroll` by hand, and the
 * GSAP + ScrollTrigger pair was imported purely to supply a requestAnimationFrame
 * loop for Lenis — roughly 180 kB of animation library, loaded on every visit,
 * to drive one `raf()` call. The loop lives here now, the scroll lock is
 * reference-counted, anchor links glide instead of jumping, and the navbar reads
 * `scrollProgress` rather than opening a second listener.
 *
 * Clearance under the fixed navbar is expressed once, as `scroll-margin-top` on
 * `section[id]` in style.css. Lenis reads that property itself, so the native
 * path and the smooth path land in exactly the same place.
 */

interface LenisScrollEvent {
  progress: number
  scroll: number
}

interface LenisInstance {
  raf: (timeMs: number) => void
  scrollTo: (target: string | HTMLElement | number, options?: Record<string, unknown>) => void
  stop: () => void
  start: () => void
  destroy: () => void
  on: (event: 'scroll', handler: (instance: LenisScrollEvent) => void) => void
  off: (event: 'scroll', handler: (instance: LenisScrollEvent) => void) => void
}

const scrollProgress = ref(0)
const scrolled = ref(false)
const reducedMotion = ref(false)

let lenis: LenisInstance | null = null
let rafId = 0
let lockCount = 0
let listenersBound = false
let initialised = false

/**
 * Bumped on every boot and on every teardown. A boot that finishes after a
 * teardown happened in the meantime must not install itself — without this,
 * destroying during the async `import('lenis')` gap leaves an orphan instance
 * driving the page.
 */
let bootGeneration = 0

function readProgress() {
  const doc = document.documentElement
  const max = doc.scrollHeight - window.innerHeight
  const y = window.scrollY

  scrollProgress.value = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0
  scrolled.value = y > 24
}

function onNativeScroll() {
  if (rafId) return
  rafId = requestAnimationFrame(() => {
    readProgress()
    rafId = 0
  })
}

/**
 * Glides to an in-page section and hands focus to it, so keyboard users carry
 * on from where they landed rather than from the top of the page.
 */
export function scrollToSection(target: string | HTMLElement, moveFocus = true) {
  const el = typeof target === 'string' ? document.getElementById(target.replace(/^#/, '')) : target
  if (!el) return

  if (lenis) {
    lenis.scrollTo(el, { duration: 1.1 })
  } else {
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.scrollY,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
  }

  if (moveFocus) {
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
    // preventScroll: the glide above already owns the position.
    el.focus({ preventScroll: true })
  }
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { duration: 1.1 })
  else window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

/**
 * Reference-counted, so the command palette opening above the camera viewer
 * cannot unlock the page when only one of the two has closed.
 */
export function lockScroll() {
  lockCount += 1
  if (lockCount === 1) {
    document.body.classList.add('no-scroll')
    lenis?.stop()
  }
}

export function unlockScroll() {
  lockCount = Math.max(0, lockCount - 1)
  if (lockCount === 0) {
    document.body.classList.remove('no-scroll')
    lenis?.start()
  }
}

function onDocumentClick(e: MouseEvent) {
  // Modified clicks keep their native behaviour: new tab, download, and so on.
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return

  const anchor = (e.target as Element | null)?.closest?.('a[href^="#"]')
  if (!anchor) return

  const hash = anchor.getAttribute('href') ?? ''
  if (hash === '#' || hash === '#top') {
    e.preventDefault()
    scrollToTop()
    return
  }

  const id = hash.slice(1)
  if (!document.getElementById(id)) return

  e.preventDefault()
  // pushState, not location.hash: assigning the hash makes the browser jump
  // immediately and fight the glide.
  history.pushState(null, '', hash)
  scrollToSection(id)
}

function bindListeners() {
  if (listenersBound) return
  window.addEventListener('scroll', onNativeScroll, { passive: true })
  window.addEventListener('resize', onNativeScroll, { passive: true })
  document.addEventListener('click', onDocumentClick)
  listenersBound = true
}

function unbindListeners() {
  if (!listenersBound) return
  window.removeEventListener('scroll', onNativeScroll)
  window.removeEventListener('resize', onNativeScroll)
  document.removeEventListener('click', onDocumentClick)
  listenersBound = false
}

/**
 * Boots inertial scrolling where it helps. Skipped for reduced-motion users and
 * for touch devices, where native inertia beats an emulation of it — in both
 * cases anchor links still glide, using the browser's own smooth scrolling.
 */
export async function initSmoothScroll() {
  if (initialised) return
  initialised = true

  const generation = ++bootGeneration

  reducedMotion.value = prefersReducedMotion()
  bindListeners()
  readProgress()

  if (reducedMotion.value || isCoarsePointer()) return

  let instance: LenisInstance
  try {
    const { default: Lenis } = await import('lenis')
    instance = new Lenis({
      // A touch longer than the 0.1 default: fast flicks stop overshooting
      // without the scroll feeling heavy.
      lerp: 0.09,
      wheelMultiplier: 1,
      smoothWheel: true,
      // Touch is left to the platform; `syncTouch` reads as lag.
      syncTouch: false,
      // Anchor clicks are handled above, where the URL hash and focus are
      // managed too.
      anchors: false,
    }) as unknown as LenisInstance
  } catch {
    // The chunk failed to load. Native scrolling already works; leave it be.
    return
  }

  // Torn down while the chunk was still loading.
  if (generation !== bootGeneration) {
    instance.destroy()
    return
  }

  lenis = instance

  const onLenisScroll = ({ progress }: LenisScrollEvent) => {
    scrollProgress.value = Math.min(1, Math.max(0, progress))
  }
  instance.on('scroll', onLenisScroll)

  let id = 0
  const loop = (time: number) => {
    instance.raf(time)
    id = requestAnimationFrame(loop)
  }
  id = requestAnimationFrame(loop)
  rafId = id

  // A dialog opened before the chunk resolved must not leave the page live.
  if (lockCount > 0) instance.stop()
}

export function destroySmoothScroll() {
  // Invalidates any boot still waiting on the dynamic import.
  bootGeneration += 1
  cancelAnimationFrame(rafId)
  rafId = 0
  unbindListeners()
  lockCount = 0
  document.body.classList.remove('no-scroll')
  // Lenis removes its own `lenis` / `lenis-*` classes on destroy.
  lenis?.destroy()
  lenis = null
  initialised = false
}

export function useSmoothScroll() {
  return {
    scrollProgress,
    scrolled,
    reducedMotion,
    scrollToSection,
    scrollToTop,
    lockScroll,
    unlockScroll,
  }
}
