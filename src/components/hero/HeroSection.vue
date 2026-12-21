<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { Play, Pause, Volume2, VolumeX, RotateCw } from '@lucide/vue'
import { CAMERAS } from '@/data/cameras'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { useHls } from '@/composables/useHls'
import { cameraName, locationOf } from '@/lib/utils'
import type { Camera, CameraStatus } from '@/types/camera'
import StatusPill from '@/components/ui/StatusPill.vue'
import WeatherReadout from '@/components/weather/WeatherReadout.vue'

const emit = defineEmits<{ select: [camera: Camera] }>()

const { statusOf, frameAtOf, onlineCount, totalCount, checkedCount } = useCameraStatus()

/** Order that prefers recognisable city-centre cameras once probing answers. */
const PREFERRED = [79, 81, 82, 100, 118, 120, 124, 198]

const featured = computed<Camera[]>(() => {
  const online = CAMERAS.filter((c) => statusOf(c) === 'online')
  const pool = online.length >= 4 ? online : CAMERAS
  const rank = (cam: Camera) => {
    const pref = PREFERRED.indexOf(cam.id)
    return (pref === -1 ? 100 : pref) - (cam.weatherLocation ? 0.5 : 0)
  }
  return [...pool].sort((a, b) => rank(a) - rank(b)).slice(0, 4)
})

const index = ref(0)
const activeCamera = computed(() => featured.value[index.value] ?? featured.value[0])

watch(featured, () => {
  if (index.value >= featured.value.length) index.value = 0
})

const videoRef = ref<HTMLVideoElement | null>(null)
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
} = useHls({ timeoutMs: 14000, autoplay: true, muted: true })

const activeStatus = computed(() => statusOf(activeCamera.value))
/** Playback state is authoritative once the stream is actually attempted. */
const shownStatus = computed<CameraStatus>(() =>
  status.value === 'unknown' ? activeStatus.value : status.value,
)

const name = computed(() => (activeCamera.value ? cameraName(activeCamera.value.name) : '—'))
const location = computed(() => {
  const cam = activeCamera.value
  if (!cam) return ''
  return locationOf(cam) ?? cam.category
})

watch(activeCamera, (camera) => {
  if (camera && videoRef.value) load(camera.stream, videoRef.value)
})

const clock = ref('')
const nowTick = ref(0)
let clockTimer: ReturnType<typeof setInterval> | null = null

function tick() {
  clock.value = new Date().toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour12: false,
  })
  nowTick.value += 1
}

const frameLabel = computed(() => {
  nowTick.value
  const at = frameAtOf(activeCamera.value)
  if (!at) return null
  const secs = Math.max(0, Math.round((Date.now() - at) / 1000))
  if (secs < 60) return `Gambar ${secs} detik lalu`
  return `Gambar ${Math.round(secs / 60)} menit lalu`
})

function selectCamera(i: number) {
  index.value = i
}

onMounted(() => {
  tick()
  clockTimer = setInterval(tick, 1000)
  if (activeCamera.value && videoRef.value) load(activeCamera.value.stream, videoRef.value)
})

onUnmounted(() => {
  destroy()
  if (clockTimer) clearInterval(clockTimer)
})
</script>

<template>
  <section id="top" class="border-b border-border">
    <div class="container-page grid items-center gap-10 py-10 lg:grid-cols-12 lg:gap-12 lg:py-14">
      <div class="lg:col-span-5">
        <h1 class="text-[2rem] font-bold leading-[1.15] tracking-tight sm:text-[2.5rem]">
          Kamera publik Kota Bogor, bisa dilihat langsung.
        </h1>
        <p class="mt-4 max-w-md text-[15px] leading-relaxed text-text-secondary">
          {{ totalCount }} titik kamera dari Diskominfo Kota Bogor dan Dinas Perhubungan Kabupaten
          Bogor. Setiap kamera diperiksa saat halaman dibuka, jadi status di sini menunjukkan apakah
          kamera benar-benar mengirim gambar.
        </p>
        <p class="mt-4 text-sm text-text-secondary" aria-live="polite">
          <template v-if="checkedCount === 0">Sedang memeriksa kamera…</template>
          <template v-else>
            <span class="font-semibold text-text">{{ onlineCount }} dari {{ totalCount }}</span>
            kamera mengirim gambar saat diperiksa.
          </template>
        </p>
        <div class="mt-7 flex flex-wrap gap-3">
          <a href="#cameras" class="btn btn-primary">Jelajahi kamera</a>
          <a href="#map" class="btn btn-secondary">Lihat peta</a>
        </div>
      </div>

      <div class="lg:col-span-7">
        <div class="card overflow-hidden">
          <button
            type="button"
            class="relative block aspect-video w-full bg-frame text-left focus-visible:outline-offset-[-3px]"
            :aria-label="activeCamera ? `Buka kamera ${name}` : 'Kamera unggulan'"
            @click="activeCamera && emit('select', activeCamera)"
          >
            <video
              ref="videoRef"
              class="absolute inset-0 size-full object-cover"
              playsinline
              :muted="isMuted"
              @playing="onPlaying"
              @pause="onPause"
              @waiting="onWaiting"
              @error="onError"
            />

            <span class="absolute left-3 top-3">
              <StatusPill :status="shownStatus" on-media />
            </span>

            <span
              v-if="status === 'connecting'"
              class="absolute inset-0 grid place-items-center bg-overlay text-sm text-white/90"
            >
              Menghubungkan…
            </span>
            <span
              v-else-if="status === 'offline' || status === 'error'"
              class="absolute inset-0 grid place-items-center bg-overlay px-6 text-center"
            >
              <span>
                <span class="block text-sm font-medium text-white">Kamera tidak tersedia</span>
                <span class="mt-1 block text-xs text-white/70">Coba kamera lain di bawah.</span>
              </span>
            </span>
          </button>

          <div class="p-4">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0">
                <h2 class="truncate text-base font-semibold">{{ name }}</h2>
                <p class="mt-0.5 truncate text-sm text-text-secondary">{{ location }}</p>
              </div>
              <div class="shrink-0 text-right text-xs tabular-nums text-text-muted">
                <p>{{ clock }} WIB</p>
                <p v-if="frameLabel" class="mt-0.5">{{ frameLabel }}</p>
              </div>
            </div>

            <div class="mt-3 flex flex-wrap items-center justify-between gap-3">
              <WeatherReadout :camera="activeCamera ?? null" />
              <div class="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  class="icon-btn icon-btn-bordered size-9"
                  :aria-label="isPlaying ? 'Jeda video' : 'Putar video'"
                  @click="togglePlay"
                >
                  <Pause v-if="isPlaying" :size="15" />
                  <Play v-else :size="15" />
                </button>
                <button
                  type="button"
                  class="icon-btn icon-btn-bordered size-9"
                  :aria-label="isMuted ? 'Nyalakan suara' : 'Bisukan'"
                  @click="toggleMute"
                >
                  <VolumeX v-if="isMuted" :size="15" />
                  <Volume2 v-else :size="15" />
                </button>
                <button
                  type="button"
                  class="icon-btn icon-btn-bordered size-9"
                  aria-label="Muat ulang video"
                  @click="reload"
                >
                  <RotateCw :size="15" />
                </button>
              </div>
            </div>
          </div>

          <div
            class="grid grid-cols-2 border-t border-border sm:flex sm:overflow-x-auto"
            role="group"
            aria-label="Pilih kamera unggulan"
          >
            <button
              v-for="(cam, i) in featured"
              :key="cam.id"
              type="button"
              class="flex min-w-0 items-center gap-2 border-b border-r border-border px-3 py-2.5 text-left text-[13px] font-medium transition-colors sm:shrink-0 sm:border-b-0 sm:px-3.5 sm:py-3"
              :class="
                i === index
                  ? 'bg-surface-muted text-text'
                  : 'text-text-secondary hover:bg-surface-muted hover:text-text'
              "
              :aria-pressed="i === index"
              @click="selectCamera(i)"
            >
              <StatusPill :status="statusOf(cam)" variant="dot" size="sm" />
              <span class="truncate">{{ cameraName(cam.name) }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
