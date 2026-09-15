import { ref, computed } from 'vue'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'bogor-live-theme'
/** Dark-first: a CCTV wall reads as a control room, and the live feeds are the
 *  brightest thing on screen. Light mode remains fully supported. */
const DEFAULT_THEME: Theme = 'dark'

function getStoredTheme(): Theme {
  if (typeof window === 'undefined') return DEFAULT_THEME
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored === 'dark' || stored === 'light') return stored
  return DEFAULT_THEME
}

const theme = ref<Theme>(getStoredTheme())

function applyTheme(t: Theme) {
  document.documentElement.setAttribute('data-theme', t)

  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', t === 'dark' ? '#0A0C10' : '#F7F8FA')
  }
}

/**
 * A permanent universal transition on every element is far too expensive, so
 * the colour transition is enabled only for the duration of an explicit
 * theme change.
 */
let transitionTimer: ReturnType<typeof setTimeout> | null = null

export function useTheme() {
  const isDark = computed(() => theme.value === 'dark')

  function setTheme(t: Theme) {
    if (t === theme.value) return

    const root = document.documentElement
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduceMotion && transitionTimer === null) {
      root.setAttribute('data-theme-transition', '')
    }
    if (transitionTimer) clearTimeout(transitionTimer)
    transitionTimer = setTimeout(() => {
      root.removeAttribute('data-theme-transition')
      transitionTimer = null
    }, 300)

    theme.value = t
    localStorage.setItem(STORAGE_KEY, t)
    applyTheme(t)
  }

  function toggleTheme() {
    setTheme(theme.value === 'dark' ? 'light' : 'dark')
  }

  function initTheme() {
    applyTheme(theme.value)
  }

  return { theme, isDark, setTheme, toggleTheme, initTheme }
}
