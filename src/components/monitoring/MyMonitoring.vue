<script setup lang="ts">
import { computed } from 'vue'
import { Star, Clock } from '@lucide/vue'
import type { Camera } from '@/types/camera'
import { useCameraPreferences } from '@/composables/useCameraPreferences'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { cameraName, formatId } from '@/lib/utils'
import CameraCard from '@/components/cameras/CameraCard.vue'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import StatusPill from '@/components/ui/StatusPill.vue'

const { favoriteCameraList, recentCameraList, hasPreferences } = useCameraPreferences()
const { statusOf } = useCameraStatus()

const emit = defineEmits<{ select: [cam: Camera] }>()

const favouriteCount = computed(() => favoriteCameraList.value.length)
</script>

<template>
  <section id="watchlist" class="border-t border-border">
    <div class="container-page py-12 sm:py-16">
      <!-- Empty -->
      <div v-if="!hasPreferences" class="reveal max-w-xl">
        <h2 class="text-2xl font-bold tracking-tight sm:text-[2.1rem]">
          Belum ada yang <em class="serif-accent">disimpan.</em>
        </h2>
        <p class="mt-2.5 text-sm leading-relaxed text-text-secondary sm:text-[15px]">
          Tandai kamera dengan ikon bintang supaya mudah dibuka lagi. Kamera yang terakhir Anda
          buka juga tercatat di sini — semuanya tersimpan di peramban ini saja.
        </p>
        <a href="#cameras" class="btn btn-primary mt-6">Cari kamera</a>
      </div>

      <template v-else>
        <SectionHeading
          description="Kamera yang ditandai dan yang terakhir dibuka. Data ini hanya ada di peramban Anda."
        >
          <template #title>
            Yang Anda <em class="serif-accent">simpan.</em>
          </template>
          <template #aside>
            <p v-if="favouriteCount" class="tabular-nums">{{ favouriteCount }} favorit</p>
          </template>
        </SectionHeading>

        <div class="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
          <div v-if="favouriteCount > 0" class="min-w-0">
            <h3 class="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Star :size="14" class="text-favorite" aria-hidden="true" />
              Favorit
            </h3>
            <div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              <CameraCard
                v-for="cam in favoriteCameraList"
                :key="cam.id"
                :camera="cam"
                @select="emit('select', cam)"
              />
            </div>
          </div>

          <div v-if="recentCameraList.length > 0" class="min-w-0">
            <h3 class="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Clock :size="14" class="text-text-muted" aria-hidden="true" />
              Terakhir dibuka
            </h3>
            <ul class="space-y-2">
              <li v-for="cam in recentCameraList" :key="cam.id" class="reveal">
                <button
                  type="button"
                  class="flex w-full items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5 text-left transition-colors hover:border-border-hover hover:bg-surface-elevated"
                  @click="emit('select', cam)"
                >
                  <StatusPill :status="statusOf(cam)" variant="dot" size="sm" />
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-sm font-medium text-text">
                      {{ cameraName(cam.name) }}
                    </span>
                    <span class="block truncate text-xs text-text-muted">
                      {{ formatId(cam.id) }} · {{ cam.category }} · {{ cam.area }}
                    </span>
                  </span>
                </button>
              </li>
            </ul>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>
