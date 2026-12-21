import { ref, computed } from 'vue'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'bogor-live-theme'
const THEME_COLOR = { dark: '#0b0d11', light: '#f5f6f8' }
const DEFAULT_THEME: Theme = 'dark'

function getStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === 'dark' || stored === 'light' ? stored : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

const theme = ref<Theme>(getStoredTheme())

function applyTheme(t: Theme) {
  document.documentElement.setAttribute('data-theme', t)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[t])
}

/** Colour transitions only run for the duration of an explicit theme switch. */
let transitionTimer: ReturnType<typeof setTimeout> | null = null

export function useTheme() {
  const isDark = computed(() => theme.value === 'dark')

  function setTheme(t: Theme) {
    if (t === theme.value) return

    const root = document.documentElement
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduceMotion) root.setAttribute('data-theme-transition', '')
    if (transitionTimer) clearTimeout(transitionTimer)
    transitionTimer = setTimeout(() => {
      root.removeAttribute('data-theme-transition')
      transitionTimer = null
    }, 300)

    theme.value = t
    try {
      localStorage.setItem(STORAGE_KEY, t)
    } catch {
      // Private mode / blocked storage: theme still applies for this visit.
    }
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
