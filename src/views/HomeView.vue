<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, defineAsyncComponent } from 'vue'
import { useCameras } from '@/composables/useCameras'
import { useCameraStatus } from '@/composables/useCameraStatus'
import type { Camera } from '@/types/camera'

import Navbar from '@/components/layout/Navbar.vue'
import BottomNav from '@/components/layout/BottomNav.vue'
import Footer from '@/components/layout/Footer.vue'
import HeroSection from '@/components/hero/HeroSection.vue'
import CameraSearch from '@/components/cameras/CameraSearch.vue'
import CameraFilters from '@/components/cameras/CameraFilters.vue'
import CameraGrid from '@/components/cameras/CameraGrid.vue'
import CameraViewer from '@/components/cameras/CameraViewer.vue'
import MyMonitoring from '@/components/monitoring/MyMonitoring.vue'
import CommandPalette from '@/components/ui/CommandPalette.vue'
import SectionHeading from '@/components/ui/SectionHeading.vue'

/** Map pulls in Leaflet + Supercluster (~160 KB) only when it is approached. */
const CameraMap = defineAsyncComponent(() => import('@/components/map/CameraMap.vue'))
const mapApproaching = ref(false)
const mapSentinel = ref<HTMLElement | null>(null)
let mapObserver: IntersectionObserver | null = null

const {
  allFiltered,
  filteredCameras,
  totalResults,
  canLoadMore,
  loadMore,
  activeArea,
  activeCategory,
  activeStatus,
  searchQuery,
  categoryCounts,
  areaCounts,
  mappedCount,
  selectedCamera,
  viewerOpen,
  setArea,
  setCategory,
  setStatus,
  setSearch,
  clearFilters,
  openCamera,
  closeViewer,
  stepCamera,
} = useCameras()

const { ensureProbed, probing, checkedCount } = useCameraStatus()

const ABOUT_COLUMNS = [
  {
    heading: 'Sumber video',
    body: 'Kamera Kota Bogor datang dari restreamer Diskominfo Kota Bogor; kamera Kabupaten Bogor dari portal ITS CCTV Dinas Perhubungan Kabupaten Bogor. Tidak ada rekaman, penyimpanan, atau perubahan isi siaran.',
  },
  {
    heading: 'Cara status diukur',
    body: 'Aktif berarti sumber benar-benar mengirim gambar saat halaman dibuka: Kota Bogor lewat still frame, Kabupaten Bogor lewat playlist HLS. Kalau pemeriksaan belum selesai, labelnya Belum diperiksa.',
  },
  {
    heading: 'Cuaca, peta, dan pratinjau',
    body: 'Cuaca adalah prakiraan BMKG untuk kamera yang kode wilayahnya terdaftar, bukan sensor di lokasi. Peta memuat kamera yang koordinatnya ada di sumber data. Kamera Kabupaten tidak punya still frame, jadi kartunya tampil tanpa gambar.',
  },
] as const

const showCommandPalette = ref(false)
const activeSection = ref('cameras')

function onGlobalKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    showCommandPalette.value = true
  }
}

const viewerList = computed(() => allFiltered.value)
const viewerIndex = computed(() =>
  selectedCamera.value ? viewerList.value.findIndex((c) => c.id === selectedCamera.value!.id) : -1,
)
const previousCamera = computed(() =>
  viewerIndex.value > 0 ? viewerList.value[viewerIndex.value - 1] : null,
)
const nextCamera = computed(() =>
  viewerIndex.value >= 0 && viewerIndex.value < viewerList.value.length - 1
    ? viewerList.value[viewerIndex.value + 1]
    : null,
)

let sectionObserver: IntersectionObserver | null = null

function onFocus() {
  ensureProbed()
}

onMounted(() => {
  document.addEventListener('keydown', onGlobalKeydown)
  window.addEventListener('focus', onFocus)
  ensureProbed()

  nextTick(() => {
    sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) activeSection.value = entry.target.id
        }
      },
      { rootMargin: '-30% 0px -55% 0px' },
    )
    for (const id of ['cameras', 'map', 'watchlist']) {
      const el = document.getElementById(id)
      if (el) sectionObserver.observe(el)
    }

    mapObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          mapApproaching.value = true
          mapObserver?.disconnect()
          mapObserver = null
        }
      },
      { rootMargin: '600px 0px' },
    )
    if (mapSentinel.value) mapObserver.observe(mapSentinel.value)
  })
})

onUnmounted(() => {
  document.removeEventListener('keydown', onGlobalKeydown)
  window.removeEventListener('focus', onFocus)
  sectionObserver?.disconnect()
  mapObserver?.disconnect()
})
</script>

<template>
  <div class="min-h-screen">
    <a href="#cameras" class="skip-link">Lewati ke daftar kamera</a>

    <Navbar :active-section="activeSection" @open-search="showCommandPalette = true" />

    <main>
      <HeroSection @select="openCamera" />

      <!-- Camera explorer -->
      <section id="cameras" class="container-page py-12 sm:py-16">
        <SectionHeading
          description="Saring berdasarkan wilayah, kategori, atau nama tempat. Setiap status diukur langsung dari sumbernya, bukan diasumsikan."
        >
          <template #title>
            Pilih titik yang mau <em class="serif-accent">dilihat.</em>
          </template>
          <template #aside>
            <p v-if="checkedCount > 0" class="tabular-nums">
              {{ checkedCount }} kamera sudah diperiksa
            </p>
            <p v-else>Memeriksa kamera…</p>
          </template>
        </SectionHeading>

        <div class="mt-6 space-y-5">
          <CameraSearch :query="searchQuery" @update:query="setSearch" />

          <CameraFilters
            :area="activeArea"
            :active="activeCategory"
            :status="activeStatus"
            :counts="categoryCounts"
            :area-counts="areaCounts"
            @change-area="setArea"
            @change="setCategory"
            @change-status="setStatus"
          />

          <CameraGrid
            :cameras="filteredCameras"
            :total="totalResults"
            :can-load-more="canLoadMore"
            :probing="probing"
            @select="openCamera"
            @load-more="loadMore"
            @clear="clearFilters"
          />
        </div>
      </section>

      <MyMonitoring @select="openCamera" />

      <!-- Map loads on approach; the placeholder reserves the same height -->
      <div id="map" ref="mapSentinel">
        <Suspense v-if="mapApproaching">
          <CameraMap />
          <template #fallback>
            <div class="bg-bg-secondary py-12 sm:py-16" aria-hidden="true">
              <div class="container-page">
                <div class="skeleton h-8 w-64 max-w-full rounded" />
                <div class="skeleton mt-3 h-4 w-96 max-w-full rounded" />
                <div class="skeleton mt-6 h-[68vh] min-h-[440px] max-h-[760px] w-full rounded-xl" />
              </div>
            </div>
          </template>
        </Suspense>
        <div v-else class="bg-bg-secondary py-12 sm:py-16" aria-hidden="true">
          <div class="container-page">
            <div class="skeleton h-8 w-64 max-w-full rounded" />
            <div class="skeleton mt-3 h-4 w-96 max-w-full rounded" />
            <div class="skeleton mt-6 h-[68vh] min-h-[440px] max-h-[760px] w-full rounded-xl" />
          </div>
        </div>
      </div>

      <!-- About & provenance -->
      <section id="tentang" class="border-t border-border">
        <div class="container-page py-14 sm:py-20">
          <div class="reveal">
            <h2 class="text-2xl font-bold tracking-tight sm:text-[2.1rem]">
              Dari mana <em class="serif-accent">datanya.</em>
            </h2>
            <p class="mt-3 max-w-2xl text-sm leading-relaxed text-text-secondary sm:text-[15px]">
              Pantauan Bogor adalah antarmuka publik independen. Kami tidak punya kamera sendiri:
              semua siaran berasal dari Diskominfo Kota Bogor dan ITS CCTV Dishub Kabupaten Bogor,
              lalu ditampilkan ulang apa adanya.
            </p>
          </div>

          <div class="mt-9 grid gap-8 md:grid-cols-3">
            <div v-for="column in ABOUT_COLUMNS" :key="column.heading" class="reveal">
              <h3 class="text-[15px] font-semibold">{{ column.heading }}</h3>
              <p class="mt-2 text-sm leading-relaxed text-text-secondary">{{ column.body }}</p>
            </div>
          </div>
        </div>
      </section>

      <CameraViewer
        :open="viewerOpen"
        :camera="selectedCamera"
        :previous="previousCamera"
        :next="nextCamera"
        @close="closeViewer"
        @step="(dir) => stepCamera(dir, viewerList)"
      />

      <CommandPalette
        :open="showCommandPalette"
        @close="showCommandPalette = false"
        @select="
          (cam: Camera) => {
            showCommandPalette = false
            openCamera(cam)
          }
        "
      />
    </main>

    <Footer />

    <BottomNav v-model:active="activeSection" @open-search="showCommandPalette = true" />

    <div class="h-[calc(3.5rem+env(safe-area-inset-bottom))] md:hidden" />
  </div>
</template>
