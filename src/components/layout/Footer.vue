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
  <footer class="footer-stage border-t border-border">
    <div class="container-page pb-14 pt-16 sm:pt-20">
      <div class="reveal">
        <p
          class="max-w-3xl font-display text-[2.4rem] leading-[0.98] tracking-tight text-text sm:text-[3.6rem]"
        >
          Kota ini bergerak tiap menit.<br />
          <span class="italic text-accent-text">Kamera publiknya ada di sini.</span>
        </p>
        <p class="mt-5 max-w-lg text-sm leading-relaxed text-text-secondary sm:text-[15px]">
          Pantauan Bogor menampilkan ulang siaran Diskominfo Kota Bogor dan Dinas Perhubungan
          Kabupaten Bogor. Tidak ada rekaman, tidak ada isi siaran yang diubah.
        </p>
      </div>

      <div class="mt-14 grid gap-10 border-t border-border pt-10 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p class="flex items-center gap-2.5 text-[15px] font-bold tracking-tight">
            <img
              src="/icon.svg"
              alt=""
              width="24"
              height="24"
              loading="lazy"
              class="size-6 rounded"
            />
            <span>Pantauan Bogor<span class="text-accent-text">.</span></span>
          </p>
          <p class="mt-3 max-w-sm text-sm leading-relaxed text-text-secondary">
            Kamera jalan, simpang, dan taman dari Kota dan Kabupaten Bogor dalam satu halaman.
          </p>
          <p
            v-if="checkedCount > 0"
            class="mt-4 inline-flex flex-wrap items-center gap-2 text-sm text-text-secondary"
          >
            <span class="live-dot size-2 rounded-full bg-online" aria-hidden="true" />
            <span>
              <span class="font-semibold tabular-nums text-text">
                {{ onlineCount }} dari {{ totalCount }}
              </span>
              kamera sedang mengirim gambar.
            </span>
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

      <div class="mt-12 flex flex-col gap-1 border-t border-border pt-5 text-xs text-text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>© {{ year }} Pantauan Bogor — proyek publik independen</p>
        <p>Dibuat oleh <span class="font-medium text-text-secondary">Bayu Praditya</span></p>
      </div>
    </div>
  </footer>
</template>
