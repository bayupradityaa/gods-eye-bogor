<script setup lang="ts">
import { ref, computed, watch, nextTick, onUnmounted } from 'vue'
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  RotateCw,
  Star,
  ChevronLeft,
  ChevronRight,
} from '@lucide/vue'
import type { Camera } from '@/types/camera'
import { formatCoords, formatId, locationOf, CATEGORY_LABEL } from '@/lib/utils'
import { useHls } from '@/composables/useHls'
import { useCameraPreferences } from '@/composables/useCameraPreferences'
import { lockScroll, unlockScroll } from '@/composables/useSmoothScroll'
import StatusPill from '@/components/ui/StatusPill.vue'
import WeatherReadout from '@/components/weather/WeatherReadout.vue'

const props = defineProps<{
  camera: Camera | null
  open: boolean
  /** Cameras adjacent in the current result list, for prev/next navigation. */
  previous?: Camera | null
  next?: Camera | null
}>()

const emit = defineEmits<{ close: []; step: [direction: 1 | -1] }>()

const { isFavorite, toggleFavorite } = useCameraPreferences()

const dialogRef = ref<HTMLElement | null>(null)
const videoRef = ref<HTMLVideoElement | null>(null)
const titleId = 'camera-viewer-title'

const {
  status,
  isPlaying,
  isMuted,
  load,
  destroy,
  reload,
  toggleMute,
  togglePlay,
  onPlaying,
  onPause,
  onWaiting,
  onError,
} = useHls({ timeoutMs: 14000 })

const coords = computed(() => (props.camera ? formatCoords(props.camera) : null))
const location = computed(() => (props.camera ? locationOf(props.camera) : null))

const unavailable = computed(() => status.value === 'offline' || status.value === 'error')

let lastFocused: HTMLElement | null = null
/** Tracks our own hold on the shared lock, so unmounting never unlocks someone else's. */
let holdsLock = false

function onKeydown(e: KeyboardEvent) {
  if (!props.open) return

  if (e.key === 'Escape') {
    e.preventDefault()
    emit('close')
    return
  }
  if (e.key === 'ArrowLeft' && props.previous) {
    e.preventDefault()
    emit('step', -1)
    return
  }
  if (e.key === 'ArrowRight' && props.next) {
    e.preventDefault()
    emit('step', 1)
    return
  }

  // Focus trap — the viewer is a modal, so tab must not escape it.
  if (e.key === 'Tab' && dialogRef.value) {
    const focusables = dialogRef.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], video, [tabindex]:not([tabindex="-1"])',
    )
    if (focusables.length === 0) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      lastFocused = document.activeElement as HTMLElement | null
      lockScroll()
      holdsLock = true
      window.addEventListener('keydown', onKeydown)
      await nextTick()
      if (props.camera && videoRef.value) load(props.camera.stream, videoRef.value)
      dialogRef.value?.focus()
    } else {
      releaseLock()
      window.removeEventListener('keydown', onKeydown)
      destroy()
      lastFocused?.focus()
      lastFocused = null
    }
  },
)

/**
 * Switching camera while the viewer is already open used to leave the old
 * stream attached — the watcher only fired on `open`.
 */
watch(
  () => props.camera?.id,
  (id) => {
    if (!props.open || !id || !videoRef.value || !props.camera) return
    load(props.camera.stream, videoRef.value)
  },
)

/** Releases only the hold this component took. */
function releaseLock() {
  if (!holdsLock) return
  holdsLock = false
  unlockScroll()
}

onUnmounted(() => {
  releaseLock()
  window.removeEventListener('keydown', onKeydown)
  destroy()
})

function toggleFullscreen() {
  const el = dialogRef.value
  if (!el) return
  if (document.fullscreenElement) document.exitFullscreen()
  else el.requestFullscreen().catch(() => {})
}
</script>

<template>
  <Teleport to="body">
    <Transition name="viewer">
      <div
        v-if="open && camera"
        class="fixed inset-0 z-[1000] flex items-center justify-center p-0 sm:p-6"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
      >
        <div
          class="absolute inset-0"
          :style="{ background: 'rgba(5,7,10,0.82)', backdropFilter: 'blur(6px)' }"
          @click="emit('close')"
        />

        <div
          ref="dialogRef"
          tabindex="-1"
          class="relative w-full h-full sm:h-auto sm:max-w-6xl flex flex-col overflow-hidden sm:rounded-xl border-0 sm:border outline-none"
          :style="{
            background: 'var(--surface)',
            borderColor: 'var(--border)',
            maxHeight: '100dvh',
          }"
        >
          <!-- Header -->
          <header
            class="flex items-start justify-between gap-4 px-4 sm:px-6 py-4 border-b shrink-0"
            :style="{ borderColor: 'var(--border)' }"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-3 flex-wrap">
                <h2
                  :id="titleId"
                  class="text-lg sm:text-2xl font-semibold tracking-tight truncate"
                  :style="{ color: 'var(--text)' }"
                >
                  {{ camera.name }}
                </h2>
                <StatusPill :status="status" size="sm" />
              </div>
              <p
                class="mt-1.5 font-mono text-2xs uppercase tracking-widest"
                :style="{ color: 'var(--text-muted)' }"
              >
                {{ formatId(camera.id) }} · {{ CATEGORY_LABEL[camera.category]
                }}<template v-if="location"> · {{ location }}</template>
              </p>
            </div>

            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                class="icon-btn"
                :aria-label="
                  isFavorite(camera.id) ? 'Hapus dari favorit' : 'Simpan ke favorit'
                "
                :aria-pressed="isFavorite(camera.id)"
                :style="{ color: isFavorite(camera.id) ? 'var(--accent)' : undefined }"
                @click="toggleFavorite(camera.id)"
              >
                <Star
                  :size="17"
                  :stroke-width="isFavorite(camera.id) ? 2.4 : 1.8"
                  :fill="isFavorite(camera.id) ? 'currentColor' : 'none'"
                />
              </button>
              <button type="button" class="icon-btn" aria-label="Tutup" @click="emit('close')">
                <X :size="18" />
              </button>
            </div>
          </header>

          <!-- Screen -->
          <div
            class="relative flex-1 min-h-0 grid place-items-center"
            :style="{ background: 'var(--frame)' }"
          >
            <video
              ref="videoRef"
              class="w-full h-full max-h-[62dvh] object-contain"
              playsinline
              :muted="isMuted"
              @playing="onPlaying"
              @pause="onPause"
              @waiting="onWaiting"
              @error="onError"
            />

            <div
              v-if="status === 'connecting'"
              class="absolute inset-0 grid place-items-center"
              :style="{ background: 'var(--frame-overlay)' }"
            >
              <p class="font-mono text-2xs uppercase tracking-widest" :style="{ color: 'var(--status-connecting)' }">
                Menghubungkan…
              </p>
            </div>

            <div
              v-else-if="unavailable"
              class="absolute inset-0 grid place-items-center px-6 text-center"
              :style="{ background: 'var(--frame-overlay)' }"
            >
              <div>
                <p class="text-base font-semibold" style="color: #fff">
                  Kamera tidak tersedia
                </p>
                <p class="mt-1.5 text-xs" :style="{ color: 'rgba(255,255,255,0.6)' }">
                  {{
                    status === 'error'
                      ? 'Feed bermasalah saat diputar.'
                      : 'Kamera ini tidak mengirim gambar saat ini.'
                  }}
                </p>
                <button
                  type="button"
                  class="mt-5 inline-flex items-center gap-2 h-10 px-4 rounded-md border text-xs font-semibold uppercase tracking-wider"
                  :style="{
                    borderColor: 'rgba(255,255,255,0.2)',
                    color: '#fff',
                    background: 'rgba(255,255,255,0.06)',
                  }"
                  @click="reload"
                >
                  <RotateCw :size="13" />
                  Coba lagi
                </button>
              </div>
            </div>
          </div>

          <!-- Weather, only where BMKG data exists for this camera -->
          <div
            class="px-4 sm:px-6 py-2.5 border-t shrink-0"
            :style="{ borderColor: 'var(--border)', background: 'var(--surface-muted)' }"
          >
            <WeatherReadout :camera="camera" />
          </div>

          <!-- Toolbar -->
          <footer
            class="flex items-center justify-between gap-4 px-4 sm:px-6 py-3 border-t shrink-0"
            :style="{ borderColor: 'var(--border)' }"
          >
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                class="icon-btn icon-btn--boxed"
                :aria-label="isPlaying ? 'Jeda' : 'Putar'"
                @click="togglePlay"
              >
                <Pause v-if="isPlaying" :size="15" />
                <Play v-else :size="15" />
              </button>
              <button
                type="button"
                class="icon-btn icon-btn--boxed"
                :aria-label="isMuted ? 'Nyalakan suara' : 'Bisukan'"
                @click="toggleMute"
              >
                <VolumeX v-if="isMuted" :size="15" />
                <Volume2 v-else :size="15" />
              </button>
              <button
                type="button"
                class="icon-btn icon-btn--boxed"
                aria-label="Muat ulang feed"
                @click="reload"
              >
                <RotateCw :size="15" />
              </button>
              <button
                type="button"
                class="icon-btn icon-btn--boxed"
                aria-label="Layar penuh"
                @click="toggleFullscreen"
              >
                <Maximize :size="15" />
              </button>
            </div>

            <!-- Real coordinates only, when the record has them -->
            <p class="hidden md:block font-mono text-2xs tabular-nums" :style="{ color: 'var(--text-muted)' }">
              {{ coords ?? 'Koordinat tidak tersedia' }}
            </p>

            <div class="flex items-center gap-1.5">
              <button
                type="button"
                class="icon-btn icon-btn--boxed"
                aria-label="Kamera sebelumnya"
                :disabled="!previous"
                @click="emit('step', -1)"
              >
                <ChevronLeft :size="16" />
              </button>
              <button
                type="button"
                class="icon-btn icon-btn--boxed"
                aria-label="Kamera berikutnya"
                :disabled="!next"
                @click="emit('step', 1)"
              >
                <ChevronRight :size="16" />
              </button>
            </div>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.viewer-enter-active,
.viewer-leave-active {
  transition: opacity 250ms var(--ease-out);
}
.viewer-enter-from,
.viewer-leave-to {
  opacity: 0;
}

.icon-btn {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: var(--radius-md);
  border: none;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  transition:
    background-color 180ms var(--ease-out),
    color 180ms var(--ease-out);
}
.icon-btn:hover {
  background: var(--surface-muted);
  color: var(--text);
}
.icon-btn--boxed {
  border: 1px solid var(--border);
}
.icon-btn:disabled {
  opacity: 0.35;
}

/* On phones the controls sit in a row of their own and can be a little
   tighter without falling under a comfortable touch target. */
@media (min-width: 640px) {
  .icon-btn {
    width: 40px;
    height: 40px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .viewer-enter-active,
  .viewer-leave-active {
    transition: none;
  }
}
</style>
