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
import { cameraName, formatCoords, formatId, locationOf, CATEGORY_LABEL } from '@/lib/utils'
import { useHls } from '@/composables/useHls'
import { useCameraPreferences } from '@/composables/useCameraPreferences'
import { lockScroll, unlockScroll } from '@/lib/scroll'
import StatusPill from '@/components/ui/StatusPill.vue'
import WeatherReadout from '@/components/weather/WeatherReadout.vue'

const props = defineProps<{
  camera: Camera | null
  open: boolean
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

const name = computed(() => (props.camera ? cameraName(props.camera.name) : ''))
const coords = computed(() => (props.camera ? formatCoords(props.camera) : null))
const location = computed(() => (props.camera ? locationOf(props.camera) : null))
const unavailable = computed(() => status.value === 'offline' || status.value === 'error')
const hasWeather = computed(() => Boolean(props.camera?.weatherLocation?.adm4))

let lastFocused: HTMLElement | null = null
/** Tracks our own hold on the shared lock, so unmounting never unlocks another modal's lock. */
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

  // Focus trap: the viewer is a modal, so Tab must not escape it.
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
  { immediate: true },
)

/** Switching camera while the viewer is already open loads the new stream. */
watch(
  () => props.camera?.id,
  (id) => {
    if (!props.open || !id || !videoRef.value || !props.camera) return
    load(props.camera.stream, videoRef.value)
  },
)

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
        class="fixed inset-0 z-[1000] flex items-center justify-center p-2 sm:p-6"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
      >
        <div class="absolute inset-0 bg-black/75 backdrop-blur-sm" @click="emit('close')" />

        <div
          ref="dialogRef"
          tabindex="-1"
          class="relative flex max-h-[calc(100dvh-1rem)] w-full flex-col overflow-hidden rounded-xl border border-border bg-surface outline-none sm:max-w-5xl"
        >
          <!-- Header -->
          <header class="flex shrink-0 items-start justify-between gap-4 border-b border-border px-4 py-3.5 sm:px-5">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2.5">
                <h2 :id="titleId" class="truncate text-lg font-semibold tracking-tight sm:text-xl">
                  {{ name }}
                </h2>
                <StatusPill :status="status" />
              </div>
              <p class="mt-1 truncate text-sm text-text-muted">
                {{ formatId(camera.id) }} · {{ CATEGORY_LABEL[camera.category]
                }}<template v-if="location"> · {{ location }}</template>
              </p>
            </div>

            <div class="flex shrink-0 items-center gap-1">
              <button
                type="button"
                class="icon-btn"
                :class="isFavorite(camera.id) && 'text-favorite'"
                :aria-label="isFavorite(camera.id) ? 'Hapus dari favorit' : 'Simpan ke favorit'"
                :aria-pressed="isFavorite(camera.id)"
                @click="toggleFavorite(camera.id)"
              >
                <Star
                  :size="18"
                  :stroke-width="isFavorite(camera.id) ? 2.2 : 1.8"
                  :fill="isFavorite(camera.id) ? 'currentColor' : 'none'"
                />
              </button>
              <button type="button" class="icon-btn" aria-label="Tutup" @click="emit('close')">
                <X :size="19" />
              </button>
            </div>
          </header>

          <!-- Screen -->
          <div class="relative grid shrink-0 place-items-center bg-frame">
            <video
              ref="videoRef"
              class="aspect-video max-h-[62dvh] w-full object-contain"
              playsinline
              :muted="isMuted"
              @playing="onPlaying"
              @pause="onPause"
              @waiting="onWaiting"
              @error="onError"
            />

            <div
              v-if="status === 'connecting'"
              class="absolute inset-0 grid place-items-center bg-overlay text-sm text-white/90"
            >
              Menghubungkan…
            </div>

            <div
              v-else-if="unavailable"
              class="absolute inset-0 grid place-items-center bg-overlay px-6 text-center"
            >
              <div>
                <p class="text-base font-medium text-white">Kamera tidak tersedia</p>
                <p class="mt-1 text-sm text-white/70">
                  {{
                    status === 'error'
                      ? 'Terjadi gangguan saat memutar feed ini.'
                      : 'Kamera ini tidak mengirim gambar saat ini.'
                  }}
                </p>
                <button
                  type="button"
                  class="btn btn-secondary mt-5 border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/15"
                  @click="reload"
                >
                  <RotateCw :size="14" aria-hidden="true" />
                  Coba lagi
                </button>
              </div>
            </div>
          </div>

          <!-- Weather, only where BMKG data exists for this camera -->
          <div
            v-if="hasWeather"
            class="shrink-0 border-t border-border bg-surface-muted px-4 py-2.5 sm:px-5"
          >
            <WeatherReadout :camera="camera" />
          </div>

          <!-- Toolbar -->
          <footer
            class="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2.5 sm:px-5"
          >
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                class="icon-btn icon-btn-bordered"
                :aria-label="isPlaying ? 'Jeda' : 'Putar'"
                @click="togglePlay"
              >
                <Pause v-if="isPlaying" :size="15" />
                <Play v-else :size="15" />
              </button>
              <button
                type="button"
                class="icon-btn icon-btn-bordered"
                :aria-label="isMuted ? 'Nyalakan suara' : 'Bisukan'"
                @click="toggleMute"
              >
                <VolumeX v-if="isMuted" :size="15" />
                <Volume2 v-else :size="15" />
              </button>
              <button
                type="button"
                class="icon-btn icon-btn-bordered"
                aria-label="Muat ulang feed"
                @click="reload"
              >
                <RotateCw :size="15" />
              </button>
              <button
                type="button"
                class="icon-btn icon-btn-bordered"
                aria-label="Layar penuh"
                @click="toggleFullscreen"
              >
                <Maximize :size="15" />
              </button>
            </div>

            <p class="hidden text-xs tabular-nums text-text-muted md:block">
              {{ coords ?? 'Koordinat tidak tersedia' }}
            </p>

            <div class="flex items-center gap-1.5">
              <button
                type="button"
                class="icon-btn icon-btn-bordered"
                aria-label="Kamera sebelumnya"
                :disabled="!previous"
                @click="emit('step', -1)"
              >
                <ChevronLeft :size="17" />
              </button>
              <button
                type="button"
                class="icon-btn icon-btn-bordered"
                aria-label="Kamera berikutnya"
                :disabled="!next"
                @click="emit('step', 1)"
              >
                <ChevronRight :size="17" />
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
  transition: opacity 200ms ease;
}
.viewer-enter-from,
.viewer-leave-to {
  opacity: 0;
}
</style>
