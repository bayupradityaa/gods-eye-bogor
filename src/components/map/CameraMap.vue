<script setup lang="ts">
import { computed } from 'vue'
import { Compass } from '@lucide/vue'
import MapEngine from './MapEngine.vue'
import MapSidebar from './MapSidebar.vue'
import CameraPreview from './CameraPreview.vue'
import { useCameraMap } from '@/composables/useCameraMap'
import { useCameras } from '@/composables/useCameras'
import { useCameraStatus } from '@/composables/useCameraStatus'
import SectionHeading from '@/components/ui/SectionHeading.vue'

const { resetMapBounds, mapCameras } = useCameraMap()
const { mappedCount, cameras } = useCameras()
const { statusOf, checkedCount } = useCameraStatus()

const totalCount = cameras.length
const online = computed(() => mapCameras.value.filter((c) => statusOf(c) === 'online').length)
</script>

<template>
  <section class="ground-map py-12 sm:py-16">
    <div class="container-page">
      <SectionHeading
        
        :description="`${mappedCount} dari ${totalCount} kamera punya koordinat di sumber data dan bisa ditampilkan di peta. Kamera lainnya tetap muncul di daftar.`"
      >
        <template #title>
          Sebaran kamera di <em class="serif-accent">peta.</em>
        </template>
        <template #aside>
          <p class="tabular-nums">
            {{ mapCameras.length }} dari {{ mappedCount }} titik
            <template v-if="checkedCount > 0"> · {{ online }} aktif</template>
          </p>
        </template>
      </SectionHeading>

      <div class="mt-6">
        <div
          class="relative flex h-[68vh] max-h-[760px] min-h-[440px] w-full overflow-hidden rounded-xl border border-border bg-surface"
        >
          <aside
            class="hidden w-[320px] shrink-0 flex-col border-r border-border md:flex"
            aria-label="Daftar kamera pada peta"
          >
            <MapSidebar />
          </aside>

          <div class="relative min-w-0 flex-1 bg-surface-inset">
            <MapEngine :cameras="mapCameras" />

            <button
              type="button"
              class="icon-btn icon-btn-bordered absolute right-3 top-3 z-[800] size-10 bg-surface-elevated shadow-sm"
              aria-label="Tampilkan semua kamera di peta"
              title="Tampilkan semua kamera"
              @click="resetMapBounds"
            >
              <Compass :size="18" />
            </button>

            <CameraPreview />
          </div>
        </div>

        <p class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-secondary">
          <span class="inline-flex items-center gap-1.5">
            <span class="size-2 rounded-full bg-online" aria-hidden="true" />
            Kamera mengirim gambar
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="size-2 rounded-full bg-offline" aria-hidden="true" />
            Tidak mengirim gambar atau belum diperiksa
          </span>
        </p>
      </div>
    </div>
  </section>
</template>
