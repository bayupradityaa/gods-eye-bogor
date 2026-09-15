<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, defineAsyncComponent } from 'vue'
import { useCameras } from '@/composables/useCameras'
import { useCameraStatus } from '@/composables/useCameraStatus'
import type { Camera } from '@/types/camera'

import Navbar from '@/components/layout/Navbar.vue'
import BottomNav from '@/components/layout/BottomNav.vue'
import Footer from '@/components/layout/Footer.vue'

import HeroSection from '@/components/hero/HeroSection.vue'
import SystemStatus from '@/components/hero/SystemStatus.vue'

import CameraSearch from '@/components/cameras/CameraSearch.vue'
import CameraFilters from '@/components/cameras/CameraFilters.vue'
import CameraGrid from '@/components/cameras/CameraGrid.vue'
import CameraViewer from '@/components/cameras/CameraViewer.vue'

import MyMonitoring from '@/components/monitoring/MyMonitoring.vue'
import CommandPalette from '@/components/ui/CommandPalette.vue'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import EditorialDivider from '@/components/ui/EditorialDivider.vue'

/**
 * The map pulls in Leaflet + Supercluster (~160 KB) and sits below the fold,
 * so its chunk is fetched only when the section is actually approached. The
 * placeholder holds the real section's height so nothing shifts on swap.
 */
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
  activeCategory,
  activeStatus,
  searchQuery,
  categoryCounts,
  selectedCamera,
  viewerOpen,
  setCategory,
  setStatus,
  setSearch,
  clearFilters,
  openCamera,
  closeViewer,
  stepCamera,
} = useCameras()

const { ensureProbed, probing, checkedCount } = useCameraStatus()

/**
 * The about section is prose about provenance and limits, so it lives as data
 * rather than three near-identical blocks of markup.
 */
const ABOUT_COLUMNS = [
  {
    heading: 'Sumber video',
    body: 'Seluruh kamera berasal dari layanan restreamer milik Diskominfo Kota Bogor. Pantauan Bogor tidak menyimpan, merekam, atau mengubah isi siaran.',
  },
  {
    heading: 'Status yang diukur',
    body: 'Label aktif atau tidak aktif dihitung dari apakah sumber kamera benar-benar mengirim gambar saat halaman dibuka. Jika belum diperiksa, statusnya ditampilkan sebagai belum diperiksa — bukan sebagai aktif.',
  },
  {
    heading: 'Cuaca',
    body: 'Prakiraan cuaca berasal dari BMKG pada tingkat kelurahan, dan hanya tersedia untuk kamera yang lokasinya terdaftar. Angka yang ditampilkan adalah prakiraan, bukan pembacaan sensor di lokasi kamera.',
  },
] as const

const showCommandPalette = ref(false)
const activeSection = ref('top')

/* ── Command palette shortcut ─────────────────────────── */
function onGlobalKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    showCommandPalette.value = true
  }
}

/* ── Prev / next inside the viewer, across the current results ── */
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

/* ── Section tracking for the mobile bottom nav ────────── */
let observer: IntersectionObserver | null = null

onMounted(() => {
  document.addEventListener('keydown', onGlobalKeydown)

  // Measure availability once, up front. Filters depending on it stay
  // disabled until this resolves.
  ensureProbed()

  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) activeSection.value = entry.target.id || 'top'
      }
    },
    { rootMargin: '-30% 0px -55% 0px' },
  )

  const targets = ['top', 'cameras', 'map', 'watchlist']
  const attach = () => {
    let found = 0
    for (const id of targets) {
      const el = document.getElementById(id)
      if (el) {
        observer?.observe(el)
        found += 1
      }
    }
    if (found === targets.length) watcher.disconnect()
  }
  const watcher = new MutationObserver(attach)
  watcher.observe(document.body, { childList: true, subtree: true })
  nextTick(attach)

  // Refresh availability when the tab regains focus after a while.
  window.addEventListener('focus', onFocus)

  // Fetch the map chunk a screenful before it is needed.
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
  nextTick(() => {
    if (mapSentinel.value) mapObserver?.observe(mapSentinel.value)
  })
})

function onFocus() {
  ensureProbed()
}

onUnmounted(() => {
  document.removeEventListener('keydown', onGlobalKeydown)
  window.removeEventListener('focus', onFocus)
  observer?.disconnect()
  mapObserver?.disconnect()
})
</script>

<template>
  <div class="min-h-screen" :style="{ background: 'var(--bg)' }">
    <a href="#cameras" class="skip-link">Lewati ke daftar kamera</a>

    <Navbar @open-search="showCommandPalette = true" />

    <main>
      <HeroSection @select="openCamera" />

      <SystemStatus />

      <!-- Camera explorer -->
      <section id="cameras" class="section-pad layout-container">
        <SectionHeading
          eyebrow="Kamera publik"
          title="Jelajahi kamera Kota Bogor"
          description="Cari berdasarkan nama jalan, kategori, atau nomor kamera. Status setiap feed diperiksa langsung dari sumbernya, bukan diasumsikan."
        >
          <template #aside>
            <p
              v-if="checkedCount > 0"
              class="font-mono text-2xs uppercase tracking-widest"
              :style="{ color: 'var(--text-muted)' }"
            >
              {{ checkedCount }} kamera diperiksa
            </p>
            <p v-else class="font-mono text-2xs uppercase tracking-widest" :style="{ color: 'var(--text-muted)' }">
              Memeriksa feed…
            </p>
          </template>
        </SectionHeading>

        <div class="mt-8">
          <CameraSearch
            :query="searchQuery"
            @update:query="setSearch"
            @open-palette="showCommandPalette = true"
          />
          <div class="mt-6">
            <CameraFilters
              :active="activeCategory"
              :status="activeStatus"
              :counts="categoryCounts"
              @change="setCategory"
              @change-status="setStatus"
            />
          </div>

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

      <div class="layout-container">
        <EditorialDivider />
      </div>

      <div class="section-pad">
        <MyMonitoring @select="openCamera" />
      </div>

      <div class="layout-container">
        <EditorialDivider />
      </div>

      <!-- Map loads on approach; the placeholder reserves its height -->
      <div ref="mapSentinel">
        <Suspense v-if="mapApproaching">
          <CameraMap />
          <template #fallback>
            <div class="section-pad" :style="{ background: 'var(--bg-secondary)' }">
              <div class="layout-container">
                <div class="skeleton h-3 rounded-sm w-28 mb-4" />
                <div class="skeleton h-8 rounded-sm w-72 max-w-full mb-3" />
                <div class="skeleton h-4 rounded-sm w-96 max-w-full" />
                <div class="skeleton mt-8 h-[68vh] min-h-[440px] rounded-xl" />
              </div>
            </div>
          </template>
        </Suspense>
        <div v-else class="section-pad" :style="{ background: 'var(--bg-secondary)' }" aria-hidden="true">
          <div class="layout-container">
            <div class="skeleton h-3 rounded-sm w-28 mb-4" />
            <div class="skeleton h-8 rounded-sm w-72 max-w-full mb-3" />
            <div class="skeleton h-4 rounded-sm w-96 max-w-full" />
            <div class="skeleton mt-8 h-[68vh] min-h-[440px] rounded-xl" />
          </div>
        </div>
      </div>

      <!-- About & attribution -->
      <section id="tentang" class="section-pad layout-container">
        <SectionHeading
          eyebrow="Tentang"
          title="Apa yang Anda lihat di sini"
          description="Pantauan Bogor adalah antarmuka publik independen. Platform ini tidak memiliki kamera sendiri: ia menampilkan ulang aliran video yang dipublikasikan Diskominfo Kota Bogor dan prakiraan cuaca BMKG."
        />

        <div class="mt-10 grid gap-8 md:grid-cols-3">
          <div v-for="(column, i) in ABOUT_COLUMNS" :key="column.heading" v-reveal="i * 80">
            <h3 class="eyebrow">{{ column.heading }}</h3>
            <p class="mt-3 text-sm leading-relaxed" :style="{ color: 'var(--text-secondary)' }">
              {{ column.body }}
            </p>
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

    <!-- Space for the fixed bottom nav on mobile -->
    <div class="md:hidden" :style="{ height: 'calc(3.5rem + env(safe-area-inset-bottom))' }" />
  </div>
</template>

<style scoped>
.skip-link {
  position: absolute;
  top: -100px;
  left: 16px;
  z-index: 1100;
  padding: 0.75rem 1rem;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border);
  color: var(--text);
  font-size: var(--fs-sm);
  font-weight: 600;
  transition: top 150ms var(--ease-out);
}
.skip-link:focus {
  top: 16px;
}
</style>
