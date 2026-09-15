<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { Sun, Moon, Search, Download, Menu, X } from '@lucide/vue'
import { useTheme } from '@/composables/useTheme'
import { usePwaInstall } from '@/composables/usePwaInstall'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { useSmoothScroll } from '@/composables/useSmoothScroll'
import { prefersReducedMotion } from '@/composables/useMediaQuery'

const emit = defineEmits<{ openSearch: [] }>()

const { isDark, toggleTheme } = useTheme()
const { isInstallable, promptInstall } = usePwaInstall()
const { onlineCount, totalCount, checkedCount } = useCameraStatus()

// Scroll position is owned by useSmoothScroll, which already runs one rAF loop
// for Lenis. This component only reads it.
const { scrollProgress, scrolled } = useSmoothScroll()

const SECTIONS = [
  { id: 'cameras', label: 'Kamera' },
  { id: 'map', label: 'Peta' },
  { id: 'watchlist', label: 'Pantauan' },
] as const

const menuOpen = ref(false)
const activeSection = ref('')
const menuRef = ref<HTMLElement | null>(null)
const menuButtonRef = ref<HTMLElement | null>(null)

let observer: IntersectionObserver | null = null

function closeMenu() {
  menuOpen.value = false
  menuButtonRef.value?.focus()
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && menuOpen.value) closeMenu()
}

function onDocumentPointerDown(e: PointerEvent) {
  if (!menuOpen.value) return
  const target = e.target as Node
  if (menuRef.value?.contains(target) || menuButtonRef.value?.contains(target)) return
  closeMenu()
}

/** Real measured availability, shown only once the probe has answered. */
const statusSummary = computed(() => {
  if (checkedCount.value === 0) return 'Memeriksa feed…'
  return `${onlineCount.value} dari ${totalCount} feed aktif`
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  document.addEventListener('pointerdown', onDocumentPointerDown)

  // Observe once the sections exist rather than racing a fixed timeout.
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) activeSection.value = entry.target.id
      }
    },
    { rootMargin: '-20% 0px -60% 0px' },
  )

  const observed = new MutationObserver(() => {
    let found = 0
    for (const { id } of SECTIONS) {
      const el = document.getElementById(id)
      if (el) {
        observer?.observe(el)
        found += 1
      }
    }
    if (found === SECTIONS.length) observed.disconnect()
  })
  observed.observe(document.body, { childList: true, subtree: true })
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  observer?.disconnect()
})

const canAnimate = !prefersReducedMotion()
</script>

<template>
  <header
    class="fixed top-0 inset-x-0 z-50 pointer-events-none px-3 sm:px-6 pt-3"
    :class="canAnimate ? 'transition-[padding] duration-300' : ''"
  >
    <div
      ref="menuRef"
      class="nav-shell pointer-events-auto mx-auto flex items-center justify-between gap-4"
      :class="scrolled ? 'nav-shell--scrolled' : 'nav-shell--top'"
    >
      <!-- Reading position. Decorative: the same information is available from
           the page itself, so it is hidden from assistive tech. -->
      <span
        v-if="canAnimate"
        class="nav-progress"
        :style="{ transform: `scaleX(${scrollProgress})` }"
        aria-hidden="true"
      />

      <!-- Identity -->
      <a
        href="#top"
        class="flex items-center gap-2.5 shrink-0"
        aria-label="Pantauan Bogor — ke atas halaman"
      >
        <img src="/Kujang.webp" alt="" class="w-7 h-7 object-contain" />
        <span class="text-[13px] sm:text-sm font-extrabold tracking-tight uppercase leading-none">
          Pantauan
          <span :style="{ color: 'var(--nav-fg-dim)' }">Bogor</span><span :style="{ color: 'var(--accent-text)' }">.</span>
        </span>
      </a>

      <!-- Section navigation -->
      <nav class="hidden md:flex items-center gap-1" aria-label="Bagian halaman">
        <a
          v-for="section in SECTIONS"
          :key="section.id"
          :href="`#${section.id}`"
          class="nav-link"
          :aria-current="activeSection === section.id ? 'true' : undefined"
        >
          {{ section.label }}
        </a>
      </nav>

      <!-- Controls -->
      <div class="flex items-center gap-1.5 shrink-0">
        <button
          v-if="isInstallable"
          type="button"
          class="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-meta font-bold uppercase tracking-wider border"
          :style="{
            color: 'var(--accent-text)',
            borderColor: 'var(--accent-dim)',
            background: 'var(--accent-dim)',
          }"
          @click="promptInstall"
        >
          <Download :size="13" />
          Install
        </button>

        <button
          type="button"
          class="nav-icon"
          aria-label="Cari kamera"
          @click="emit('openSearch')"
        >
          <Search :size="16" />
        </button>

        <button
          type="button"
          class="nav-icon"
          :aria-label="isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'"
          :aria-pressed="isDark"
          @click="toggleTheme"
        >
          <Moon v-if="isDark" :size="15" />
          <Sun v-else :size="15" />
        </button>

        <!-- Live availability, measured -->
        <span
          class="hidden lg:inline-flex items-center gap-2 pl-2 ml-1 border-l"
          :style="{ borderColor: 'var(--nav-border)' }"
          :title="statusSummary"
        >
          <span
            class="w-1.5 h-1.5 rounded-full"
            :class="checkedCount > 0 && onlineCount > 0 ? 'animate-pulse-live' : ''"
            :style="{
              background:
                checkedCount === 0
                  ? 'var(--text-muted)'
                  : onlineCount > 0
                    ? 'var(--status-online)'
                    : 'var(--status-offline)',
            }"
          />
          <span
            class="font-mono text-meta uppercase tracking-widest tabular-nums"
            :style="{ color: 'var(--nav-fg-dim)' }"
          >
            {{ checkedCount === 0 ? '—' : `${onlineCount}/${totalCount}` }}
          </span>
        </span>

        <!-- Mobile menu -->
        <button
          ref="menuButtonRef"
          type="button"
          class="nav-icon md:hidden"
          aria-label="Menu"
          aria-controls="nav-menu"
          :aria-expanded="menuOpen"
          @click="menuOpen ? closeMenu() : (menuOpen = true)"
        >
          <X v-if="menuOpen" :size="16" />
          <Menu v-else :size="16" />
        </button>
      </div>
    </div>

    <!-- Mobile dropdown -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-2"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div
        v-if="menuOpen"
        id="nav-menu"
        class="pointer-events-auto md:hidden mx-auto mt-2 max-w-[var(--container-max)] rounded-lg border p-2"
        :style="{ background: 'var(--surface-elevated)', borderColor: 'var(--border)' }"
      >
        <nav class="flex flex-col" aria-label="Bagian halaman">
          <a
            v-for="section in SECTIONS"
            :key="section.id"
            :href="`#${section.id}`"
            class="px-3 py-3 rounded-md text-sm font-semibold"
            :style="{
              color: activeSection === section.id ? 'var(--primary)' : 'var(--text)',
            }"
            @click="closeMenu"
          >
            {{ section.label }}
          </a>
          <button
            v-if="isInstallable"
            type="button"
            class="mt-1 flex items-center justify-between px-3 py-3 rounded-md text-sm font-semibold text-left"
            :style="{ color: 'var(--accent)' }"
            @click="
              () => {
                promptInstall()
                closeMenu()
              }
            "
          >
            Install aplikasi
            <Download :size="15" />
          </button>
        </nav>
      </div>
    </Transition>
  </header>
</template>

<style scoped>
.nav-shell {
  max-width: var(--container-max);
  border: 1px solid transparent;
  border-radius: 9999px;
  padding-inline: 0.75rem;
  height: 52px;
  position: relative;
  overflow: hidden;
}

/* Scale-X only: no width change, so it never triggers layout while scrolling. */
.nav-progress {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 2px;
  width: 100%;
  transform-origin: 0 50%;
  background: var(--accent);
  opacity: 0.85;
  will-change: transform;
  pointer-events: none;
}

.nav-shell--top {
  --nav-fg-dim: var(--text-secondary);
  --nav-border: var(--border);
  background: transparent;
}

/* One token flip instead of a dozen !important colour overrides. */
.nav-shell--scrolled {
  --nav-fg-dim: rgba(255, 255, 255, 0.72);
  --nav-border: rgba(255, 255, 255, 0.3);
  background: rgba(20, 121, 166, 0.94);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-color: rgba(255, 255, 255, 0.16);
  box-shadow: 0 10px 30px -12px rgba(0, 0, 0, 0.5);
}

.nav-shell {
  color: var(--nav-fg-dim);
}

.nav-shell--top :deep(a),
.nav-shell--top button {
  color: var(--text);
}
.nav-shell--top .nav-link {
  color: var(--text-secondary);
}

.nav-shell--scrolled :deep(a),
.nav-shell--scrolled button {
  color: #ffffff;
}
.nav-shell--scrolled .nav-link {
  color: rgba(255, 255, 255, 0.86);
}

.nav-link {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding-inline: 0.75rem;
  border-radius: 9999px;
  font-size: var(--fs-2xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  transition:
    background-color 200ms var(--ease-out),
    color 200ms var(--ease-out);
}
.nav-link:hover {
  background: var(--surface-muted);
  color: var(--text);
}
.nav-shell--scrolled .nav-link:hover {
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
}
.nav-link[aria-current='true'] {
  color: var(--text);
  font-weight: 700;
}
.nav-shell--scrolled .nav-link[aria-current='true'] {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.12);
}
.nav-shell--top .nav-link[aria-current='true'] {
  color: var(--primary);
}

.nav-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 9999px;
  background: transparent;
  border: none;
  cursor: pointer;
  transition:
    background-color 200ms var(--ease-out),
    color 200ms var(--ease-out);
}
.nav-icon:hover {
  background: var(--surface-muted);
}
.nav-shell--scrolled .nav-icon:hover {
  background: rgba(255, 255, 255, 0.14);
}
</style>
