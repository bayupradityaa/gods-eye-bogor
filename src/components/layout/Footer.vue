<script setup lang="ts">
import { useCameraStatus } from '@/composables/useCameraStatus'

const { onlineCount, totalCount, checkedCount } = useCameraStatus()
const year = new Date().getFullYear()

const NAV_LINKS = [
  { href: '#cameras', label: 'Kamera publik' },
  { href: '#map', label: 'Peta sebaran' },
  { href: '#watchlist', label: 'Kamera tersimpan' },
  { href: '#tentang', label: 'Tentang data' },
] as const

const SOURCES = [
  {
    href: 'https://diskominfo.kotabogor.go.id/',
    label: 'Diskominfo Kota Bogor',
    note: 'Siaran kamera CCTV Kota Bogor',
  },
  {
    href: 'https://itscctv-dishub.bogorkab.go.id/',
    label: 'Dishub Kabupaten Bogor',
    note: 'Siaran kamera CCTV (ITS/ATCS)',
  },
  { href: 'https://www.bmkg.go.id/', label: 'BMKG', note: 'Prakiraan cuaca' },
  {
    href: 'https://www.esri.com/',
    label: 'Esri & OpenStreetMap',
    note: 'Ubin peta',
  },
] as const
</script>

<template>
  <footer class="border-t border-border bg-bg-secondary">
    <div class="container-page grid gap-10 py-12 lg:grid-cols-[1.5fr_1fr_1fr]">
      <div>
        <p class="flex items-center gap-2.5 text-[15px] font-bold tracking-tight">
          <img src="/icon.svg" alt="" width="24" height="24" loading="lazy" class="size-6 rounded" />
          Pantauan Bogor
        </p>
        <p class="mt-3 max-w-sm text-sm leading-relaxed text-text-secondary">
          Antarmuka publik untuk memantau kamera CCTV Diskominfo Kota Bogor dan Dinas Perhubungan
          Kabupaten Bogor. Platform ini tidak merekam atau mengubah isi siaran.
        </p>
        <p v-if="checkedCount > 0" class="mt-4 text-sm text-text-secondary">
          Saat ini <span class="font-medium text-text">{{ onlineCount }} dari {{ totalCount }}</span>
          kamera aktif.
        </p>
      </div>

      <nav aria-label="Navigasi footer">
        <h2 class="text-sm font-semibold">Jelajahi</h2>
        <ul class="mt-4 space-y-2.5 text-sm">
          <li v-for="link in NAV_LINKS" :key="link.href">
            <a :href="link.href" class="text-text-secondary transition-colors hover:text-text">
              {{ link.label }}
            </a>
          </li>
        </ul>
      </nav>

      <div>
        <h2 class="text-sm font-semibold">Sumber data</h2>
        <ul class="mt-4 space-y-3 text-sm">
          <li v-for="source in SOURCES" :key="source.href">
            <a
              :href="source.href"
              target="_blank"
              rel="noopener noreferrer"
              class="block text-text-secondary transition-colors hover:text-text"
            >
              <span class="block font-medium text-text">{{ source.label }}</span>
              <span class="text-xs text-text-muted">{{ source.note }}</span>
            </a>
          </li>
        </ul>
      </div>
    </div>

    <div class="border-t border-border">
      <div
        class="container-page flex flex-col gap-1 py-5 text-xs text-text-muted sm:flex-row sm:items-center sm:justify-between"
      >
        <p>© {{ year }} Pantauan Bogor — proyek publik independen</p>
        <p>
          Dibuat oleh <span class="font-medium text-text-secondary">Bayu Praditya</span>
        </p>
      </div>
    </div>
  </footer>
</template>
