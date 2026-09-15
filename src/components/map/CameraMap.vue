<script setup lang="ts">
import { computed } from 'vue'
import { Compass, Layers } from '@lucide/vue'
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

/**
 * The map only ever shows cameras whose records carry coordinates. Saying so
 * is the difference between an honest interface and one that looks broken.
 */
const online = computed(() => mapCameras.value.filter((c) => statusOf(c) === 'online').length)
</script>

<template>
  <section id="map" class="section-pad" :style="{ background: 'var(--bg-secondary)' }">
    <div class="layout-container">
      <SectionHeading
        eyebrow="Jelajahi Bogor"
        title="Sebaran kamera di peta"
        :description="`${mappedCount} dari ${totalCount} kamera Kota Bogor punya koordinat di sumber data dan bisa ditampilkan di peta. Sisanya hanya muncul di daftar kamera.`"
      >
        <template #aside>
          <p
            class="font-mono text-2xs uppercase tracking-widest"
            :style="{ color: 'var(--text-muted)' }"
          >
            {{ mapCameras.length }} dari {{ mappedCount }} titik
            <template v-if="checkedCount > 0"> · {{ online }} aktif</template>
          </p>
        </template>
      </SectionHeading>

      <div class="mt-8">
        <div
          class="relative w-full h-[68vh] min-h-[440px] max-h-[760px] rounded-xl overflow-hidden flex border"
          :style="{ background: 'var(--surface)', borderColor: 'var(--border)' }"
        >
          <aside
            class="hidden md:flex flex-col w-[320px] shrink-0 border-r"
            :style="{ borderColor: 'var(--border)' }"
            aria-label="Daftar kamera pada peta"
          >
            <MapSidebar />
          </aside>

          <div class="relative flex-1 min-w-0" :style="{ background: 'var(--surface-inset)' }">
            <MapEngine :cameras="mapCameras" />

            <div class="absolute top-3 right-3 z-[800] flex flex-col gap-2">
              <button
                type="button"
                class="map-ctl"
                aria-label="Tampilkan seluruh kamera di peta"
                title="Tampilkan seluruh kamera"
                @click="resetMapBounds"
              >
                <Compass :size="17" />
              </button>
            </div>

            <CameraPreview />
          </div>
        </div>

        <p
          class="mt-3 flex items-center gap-2 font-mono text-meta uppercase tracking-widest"
          :style="{ color: 'var(--text-muted)' }"
        >
          <Layers :size="12" aria-hidden="true" />
          Marker hijau menandakan feed yang terukur aktif · abu-abu berarti tidak mengirim gambar
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.map-ctl {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  cursor: pointer;
  box-shadow: var(--shadow-sm);
  transition:
    color 180ms var(--ease-out),
    border-color 180ms var(--ease-out);
}
.map-ctl:hover {
  color: var(--primary);
  border-color: var(--primary);
}
</style>
