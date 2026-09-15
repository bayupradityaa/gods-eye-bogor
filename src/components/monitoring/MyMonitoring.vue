<script setup lang="ts">
import { computed } from 'vue'
import { Star, Clock, ArrowRight } from '@lucide/vue'
import type { Camera } from '@/types/camera'
import { useCameraPreferences } from '@/composables/useCameraPreferences'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { formatId } from '@/lib/utils'
import CameraCard from '@/components/cameras/CameraCard.vue'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import StatusPill from '@/components/ui/StatusPill.vue'

const { favoriteCameraList, recentCameraList, hasPreferences } = useCameraPreferences()
const { statusOf } = useCameraStatus()

const emit = defineEmits<{ select: [cam: Camera] }>()

const favouriteCount = computed(() => favoriteCameraList.value.length)
</script>

<template>
  <section id="watchlist" class="layout-container">
    <!-- Empty -->
    <div
      v-if="!hasPreferences"
      class="rounded-xl border px-6 py-14 sm:py-20 text-center max-w-3xl mx-auto"
      :style="{ background: 'var(--surface)', borderColor: 'var(--border)' }"
    >
      <span
        class="inline-grid place-items-center w-12 h-12 rounded-lg border"
        :style="{ borderColor: 'var(--border)', background: 'var(--surface-muted)' }"
      >
        <Star :size="20" :stroke-width="1.6" :style="{ color: 'var(--text-muted)' }" />
      </span>
      <h2 class="mt-5 text-h3 font-semibold tracking-tight">Belum ada kamera yang disimpan</h2>
      <p
        class="mt-2.5 max-w-md mx-auto text-sm leading-relaxed"
        :style="{ color: 'var(--text-secondary)' }"
      >
        Tandai kamera yang paling sering Anda pantau, lalu akses kembali dalam satu klik.
        Riwayat kamera yang pernah dibuka juga tersimpan di peramban Anda.
      </p>
      <a
        href="#cameras"
        class="mt-7 inline-flex items-center h-11 px-5 rounded-md border text-sm font-semibold"
        :style="{ borderColor: 'var(--border)', color: 'var(--text)' }"
      >
        Jelajahi kamera
      </a>
    </div>

    <!-- Populated -->
    <template v-else>
      <SectionHeading
        eyebrow="Personal"
        :title="`Pantauan saya`"
        description="Kamera yang Anda simpan dan riwayat yang terakhir dibuka. Data ini hanya tersimpan di peramban Anda."
      >
        <template #aside>
          <p
            v-if="favouriteCount"
            class="font-mono text-2xs uppercase tracking-widest tabular-nums"
            :style="{ color: 'var(--text-muted)' }"
          >
            {{ favouriteCount }} favorit
          </p>
        </template>
      </SectionHeading>

      <div class="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12 items-start">
        <div v-if="favouriteCount > 0" class="min-w-0">
          <h3 class="eyebrow flex items-center gap-2 mb-4">
            <Star :size="12" aria-hidden="true" :style="{ color: 'var(--accent)' }" />
            Favorit
          </h3>
          <div class="flex gap-4 overflow-x-auto hide-scrollbar pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
            <div
              v-for="(cam, i) in favoriteCameraList"
              :key="cam.id"
              v-reveal="Math.min(i * 60, 240)"
              class="shrink-0 w-[280px]"
            >
              <CameraCard :camera="cam" @select="emit('select', cam)" />
            </div>
          </div>
        </div>

        <div v-if="recentCameraList.length > 0" class="min-w-0">
          <h3 class="eyebrow flex items-center gap-2 mb-4">
            <Clock :size="12" aria-hidden="true" />
            Terakhir dibuka
          </h3>
          <ul class="space-y-2 list-none m-0 p-0">
            <li v-for="(cam, i) in recentCameraList" :key="cam.id" v-reveal="Math.min(i * 40, 200)">
              <button
                type="button"
                class="recent-row w-full flex items-center gap-3 px-3.5 py-3 rounded-md border text-left"
                :style="{ background: 'var(--surface)', borderColor: 'var(--border)' }"
                @click="emit('select', cam)"
              >
                <StatusPill :status="statusOf(cam)" variant="dot" size="sm" />
                <span class="min-w-0 flex-1">
                  <span class="block text-xs font-medium truncate" :style="{ color: 'var(--text)' }">
                    {{ cam.name }}
                  </span>
                  <span
                    class="block mt-0.5 font-mono text-meta uppercase tracking-widest"
                    :style="{ color: 'var(--text-muted)' }"
                  >
                    {{ formatId(cam.id) }} · {{ cam.category }}
                  </span>
                </span>
                <ArrowRight
                  :size="14"
                  aria-hidden="true"
                  class="shrink-0"
                  :style="{ color: 'var(--text-muted)' }"
                />
              </button>
            </li>
          </ul>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.recent-row {
  transition:
    border-color 180ms var(--ease-out),
    background-color 180ms var(--ease-out);
}
.recent-row:hover {
  border-color: var(--border-hover);
  background: var(--surface-elevated);
}
</style>
