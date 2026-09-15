<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { RotateCw } from '@lucide/vue'
import { CAMERAS } from '@/data/cameras'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { useHls } from '@/composables/useHls'
import { formatCoords, locationOf, formatId } from '@/lib/utils'
import type { Camera } from '@/types/camera'
import StatusPill from '@/components/ui/StatusPill.vue'
import WeatherReadout from '@/components/weather/WeatherReadout.vue'

const emit = defineEmits<{ select: [camera: Camera] }>()

const { statusOf, frameAtOf, ensureProbed } = useCameraStatus()

/**
 * Featured cameras are chosen from cameras that are actually serving a feed,
 * so the hero never leads with a black rectangle. Falls back to the first
 * records while the probe is still running.
 */
const FEATURED_FALLBACK = [79, 80, 81, 82, 85, 100]

const featured = computed(() => {
  const online = CAMERAS.filter((c) => statusOf(c) === 'online')
  if (online.length >= 4) {
    // Prefer the ones with a weather location: the telemetry panel then has
    // something real to show.
    return [...online].sort((a, b) => Number(!!b.weatherLocation) - Number(!!a.weatherLocation)).slice(0, 4)
  }
  return FEATURED_FALLBACK.map((id) => CAMERAS.find((c) => c.id === id)).filter(
    (c): c is Camera => Boolean(c),
  )
})

const index = ref(0)
const activeCamera = computed(() => featured.value[index.value])

const videoRef = ref<HTMLVideoElement | null>(null)
const { status, isMuted, load, destroy, onPlaying, onPause, onWaiting, onError, toggleMute, togglePlay, isPlaying } =
  useHls({ timeoutMs: 14000, autoplay: true, muted: true })

function selectCamera(i: number) {
  index.value = i
}

watch(
  activeCamera,
  (camera) => {
    if (camera && videoRef.value) load(camera.stream, videoRef.value)
  },
)

/** Clock reflects the viewer's real local time, labelled as such. */
const clock = ref('')
let clockTimer: ReturnType<typeof setInterval> | null = null

function tick() {
  clock.value = new Date().toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour12: false,
  })
}

/** Frame capture time comes from the server, when it exposes one. */
const frameLabel = computed(() => {
  const at = frameAtOf(activeCamera.value)
  if (!at) return null
  const secs = Math.max(0, Math.round((Date.now() - at) / 1000))
  if (secs < 60) return `Frame ${secs} detik lalu`
  const mins = Math.round(secs / 60)
  return `Frame ${mins} menit lalu`
})

const nowTick = ref(0)

const activeStatus = computed(() => statusOf(activeCamera.value))

const coords = computed(() => (activeCamera.value ? formatCoords(activeCamera.value) : null))
const location = computed(() => (activeCamera.value ? locationOf(activeCamera.value) : null))

let rotation: ReturnType<typeof setInterval> | null = null
const hovered = ref(false)

function startRotation() {
  stopRotation()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (window.matchMedia('(pointer: coarse)').matches) return
  rotation = setInterval(() => {
    if (!hovered.value && featured.value.length > 0) {
      index.value = (index.value + 1) % featured.value.length
    }
  }, 12000)
}

function stopRotation() {
  if (rotation) {
    clearInterval(rotation)
    rotation = null
  }
}

onMounted(async () => {
  tick()
  clockTimer = setInterval(() => {
    tick()
    nowTick.value++
  }, 1000)

  // Measure first, then pick the best feeds to feature.
  await ensureProbed()
  const c = featured.value[0]
  if (c && videoRef.value) load(c.stream, videoRef.value)
  startRotation()
})

onUnmounted(() => {
  stopRotation()
  destroy()
  if (clockTimer) clearInterval(clockTimer)
})

function onCardEnter() {
  hovered.value = true
}
function onCardLeave() {
  hovered.value = false
}
</script>

<template>
  <section
    id="top"
    class="relative isolate pt-28 sm:pt-32 pb-10 sm:pb-14"
    @mouseenter="onCardEnter"
    @mouseleave="onCardLeave"
  >
    <div class="layout-container">
      <div class="grid gap-10 lg:grid-cols-12 lg:gap-12 items-center">
        <!-- Editorial column — a short cascade, capped well under half a second -->
        <div class="lg:col-span-5">
          <p v-reveal class="eyebrow flex items-center gap-2.5">
            <span class="inline-block w-8 h-px" :style="{ background: 'var(--accent)' }" />
            Kota Bogor · Jawa Barat
          </p>

          <h1
            v-reveal="60"
            class="mt-5 font-extrabold tracking-[-0.045em] leading-[0.86] text-display uppercase"
          >
            <span class="block">Bogor</span>
            <span class="block">Berlari<span :style="{ color: 'var(--accent-text)' }">.</span></span>
          </h1>

          <p
            v-reveal="120"
            class="mt-5 text-lg sm:text-xl font-medium tracking-tight"
            :style="{ color: 'var(--text)' }"
          >
            Real-time eyes across the city.
          </p>
          <p
            v-reveal="160"
            class="mt-3 text-sm leading-relaxed max-w-md"
            :style="{ color: 'var(--text-secondary)' }"
          >
            {{ CAMERAS.length }} kamera publik Kota Bogor, dari jalur utama hingga taman kota —
            dapat dipantau langsung tanpa aplikasi tambahan.
          </p>

          <div v-reveal="200" class="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#cameras"
              class="btn-primary inline-flex items-center gap-2 h-12 px-6 rounded-md text-sm font-semibold text-white"
              :style="{ background: 'var(--primary-solid)', color: '#fff' }"
            >
              Jelajahi kamera
              <span aria-hidden="true" class="text-base leading-none">→</span>
            </a>
            <a
              href="#map"
              class="inline-flex items-center gap-2 h-12 px-6 rounded-md text-sm font-semibold border"
              :style="{
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--text)',
              }"
            >
              Lihat peta
            </a>
          </div>
        </div>

        <!-- Instrument column — arrives just after the headline, so the eye
             reads the words first and then finds the picture. -->
        <div v-reveal="140" class="lg:col-span-6 lg:col-start-7">
          <div
            class="rounded-lg overflow-hidden border"
            :style="{
              borderColor: 'var(--border)',
              background: 'var(--surface)',
            }"
          >
            <!-- Screen -->
            <button
              type="button"
              class="group relative block w-full aspect-video text-left"
              :style="{ background: 'var(--frame)' }"
              :aria-label="
                activeCamera
                  ? `Buka kamera ${activeCamera.name}`
                  : 'Kamera unggulan belum tersedia'
              "
              @click="activeCamera && emit('select', activeCamera)"
            >
              <video
                ref="videoRef"
                class="absolute inset-0 w-full h-full object-cover"
                playsinline
                :muted="isMuted"
                @playing="onPlaying"
                @pause="onPause"
                @waiting="onWaiting"
                @error="onError"
              />

              <!-- Frame corner brackets: the only decoration on the video -->
              <span class="frame-corner frame-corner--tl" aria-hidden="true" />
              <span class="frame-corner frame-corner--br" aria-hidden="true" />

              <!-- Top metadata, thin layer over the feed -->
              <span
                class="absolute inset-x-0 top-0 p-3 flex items-start justify-between gap-3 pointer-events-none"
              >
                <StatusPill :status="activeStatus" size="sm" />
                <span
                  class="font-mono text-meta uppercase tracking-widest text-white/85 tabular-nums"
                  :style="{ textShadow: '0 1px 4px rgba(0,0,0,0.7)' }"
                >
                  {{ activeCamera ? formatId(activeCamera.id) : '—' }}
                </span>
              </span>

              <!-- Connecting / unavailable overlay -->
              <span
                v-if="status === 'connecting'"
                class="absolute inset-0 grid place-items-center"
                :style="{ background: 'var(--frame-overlay)' }"
              >
                <span
                  class="font-mono text-2xs uppercase tracking-widest"
                  :style="{ color: 'var(--status-connecting)' }"
                >
                  Menghubungkan…
                </span>
              </span>
              <span
                v-else-if="status === 'offline' || status === 'error'"
                class="absolute inset-0 grid place-items-center px-6 text-center"
                :style="{ background: 'var(--frame-overlay)' }"
              >
                <span>
                  <span
                    class="block font-mono text-2xs uppercase tracking-widest"
                    :style="{ color: 'var(--status-error)' }"
                  >
                    Kamera tidak tersedia
                  </span>
                  <span
                    class="block mt-2 text-xs"
                    :style="{ color: 'rgba(255,255,255,0.65)' }"
                  >
                    Coba kamera lain di bawah ini.
                  </span>
                </span>
              </span>

              <!-- Hover affordance -->
              <span
                class="absolute inset-0 grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                aria-hidden="true"
              >
                <span
                  class="px-3 py-1.5 rounded-md text-2xs font-semibold uppercase tracking-widest backdrop-blur-sm"
                  :style="{
                    background: 'rgba(5,7,10,0.55)',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.16)',
                  }"
                >
                  Buka kamera
                </span>
              </span>
            </button>

            <!-- Data strip -->
            <div class="px-4 py-3.5 flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0">
                <p
                  class="text-base sm:text-lg font-semibold tracking-tight truncate"
                  :style="{ color: 'var(--text)' }"
                >
                  {{ activeCamera?.name ?? '—' }}
                </p>
                <p
                  class="mt-1 font-mono text-2xs uppercase tracking-widest truncate"
                  :style="{ color: 'var(--text-muted)' }"
                >
                  {{ location ?? `${activeCamera?.category ?? ''} · Kota Bogor` }}
                </p>
              </div>

              <div class="text-right shrink-0 font-mono text-2xs">
                <p :style="{ color: 'var(--text-secondary)' }" class="tabular-nums">
                  {{ clock }} <span :style="{ color: 'var(--text-muted)' }">WIB</span>
                </p>
                <p class="mt-1" :style="{ color: 'var(--text-muted)' }">
                  <template v-if="frameLabel">{{ frameLabel }}</template>
                  <template v-else-if="coords">{{ coords }}</template>
                  <template v-else>Waktu perangkat Anda</template>
                </p>
              </div>
            </div>

            <!-- Weather, only where BMKG data actually exists for this camera -->
            <div
              class="px-4 py-2.5 border-t"
              :style="{ borderColor: 'var(--border)', background: 'var(--surface-muted)' }"
            >
              <WeatherReadout :camera="activeCamera ?? null" />
            </div>

            <!-- Feed selector -->
            <div
              class="flex items-stretch overflow-x-auto hide-scrollbar border-t"
              :style="{ borderColor: 'var(--border)' }"
            >
              <button
                v-for="(cam, i) in featured"
                :key="cam.id"
                type="button"
                class="relative flex items-center gap-2 px-4 py-2.5 shrink-0 font-mono text-meta uppercase tracking-widest transition-colors"
                :style="{
                  color: i === index ? 'var(--text)' : 'var(--text-muted)',
                  background: i === index ? 'var(--surface-muted)' : 'transparent',
                  borderRight: '1px solid var(--border)',
                }"
                :aria-pressed="i === index"
                @click="selectCamera(i)"
              >
                <StatusPill :status="statusOf(cam)" variant="dot" size="sm" />
                {{ formatId(cam.id) }}
                <span
                  v-if="i === index"
                  class="absolute bottom-0 inset-x-0 h-0.5"
                  :style="{ background: 'var(--accent)' }"
                />
              </button>
            </div>
          </div>

          <!-- Playback + mute, kept off the video itself -->
          <div class="mt-3 flex items-center justify-between gap-3 font-mono text-meta uppercase tracking-widest" :style="{ color: 'var(--text-muted)' }">
            <span>
              {{ activeCamera ? `CAM ${String(activeCamera.id).padStart(3, '0')}` : '—' }} ·
              {{ activeCamera?.category ?? '—' }}
            </span>
            <span class="flex items-center gap-2">
              <button type="button" class="hero-ctl" @click="togglePlay">
                {{ isPlaying ? 'Jeda' : 'Putar' }}
              </button>
              <button type="button" class="hero-ctl" @click="toggleMute">
                {{ isMuted ? 'Suara' : 'Bisu' }}
              </button>
              <button
                type="button"
                class="hero-ctl inline-flex items-center gap-1.5"
                @click="activeCamera && videoRef && load(activeCamera.stream, videoRef)"
              >
                <RotateCw :size="11" />
                Muat ulang
              </button>
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.frame-corner {
  position: absolute;
  width: 22px;
  height: 22px;
  border: 1.5px solid var(--accent);
  opacity: 0.85;
}
.frame-corner--tl {
  top: 10px;
  left: 10px;
  border-right: none;
  border-bottom: none;
}
.frame-corner--br {
  bottom: 10px;
  right: 10px;
  border-left: none;
  border-top: none;
}

.hero-ctl {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  padding-inline: 0.7rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-secondary);
  font: inherit;
  cursor: pointer;
  transition:
    color 180ms var(--ease-out),
    border-color 180ms var(--ease-out);
}
.hero-ctl:hover {
  color: var(--text);
  border-color: var(--border-hover);
}
</style>
