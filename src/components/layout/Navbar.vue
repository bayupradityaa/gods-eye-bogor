<script setup lang="ts">
import { computed } from 'vue'
import { Sun, Moon, Search, Download } from '@lucide/vue'
import { useTheme } from '@/composables/useTheme'
import { usePwaInstall } from '@/composables/usePwaInstall'
import { useCameraStatus } from '@/composables/useCameraStatus'

defineProps<{ activeSection?: string }>()
const emit = defineEmits<{ openSearch: [] }>()

const { isDark, toggleTheme } = useTheme()
const { isInstallable, promptInstall } = usePwaInstall()
const { onlineCount, totalCount, checkedCount } = useCameraStatus()

const SECTIONS = [
  { id: 'cameras', label: 'Kamera' },
  { id: 'map', label: 'Peta' },
  { id: 'watchlist', label: 'Tersimpan' },
] as const

const statusSummary = computed(() =>
  checkedCount.value === 0 ? 'Memeriksa kamera…' : `${onlineCount.value} dari ${totalCount} aktif`,
)

const statusDot = computed(() =>
  checkedCount.value === 0
    ? 'bg-text-muted'
    : onlineCount.value > 0
      ? 'bg-online live-dot'
      : 'bg-offline',
)
</script>

<template>
  <header class="sticky top-0 z-50 border-b border-border bg-bg/85 backdrop-blur-md">
    <div class="container-page flex h-14 items-center gap-3">
      <a
        href="#top"
        class="flex shrink-0 items-center gap-2.5 rounded-lg"
        aria-label="Pantauan Bogor — ke atas halaman"
      >
        <img src="/icon.svg" alt="" width="28" height="28" class="size-7 rounded-md" />
        <span class="text-[15px] font-bold tracking-tight">
          Pantauan Bogor<span class="text-accent-text">.</span>
        </span>
      </a>

      <nav class="ml-3 hidden items-center gap-0.5 md:flex" aria-label="Bagian halaman">
        <a
          v-for="section in SECTIONS"
          :key="section.id"
          :href="`#${section.id}`"
          class="nav-link"
          :aria-current="activeSection === section.id ? 'true' : undefined"
        >
          {{ section.label }}
        </a>
      </nav>

      <div class="ml-auto flex items-center gap-1">
        <span
          class="mr-2 hidden items-center gap-2 text-[13px] text-text-secondary lg:inline-flex"
          :title="statusSummary"
        >
          <span class="size-2 rounded-full" :class="statusDot" aria-hidden="true" />
          {{ statusSummary }}
        </span>

        <button
          v-if="isInstallable"
          type="button"
          class="btn btn-secondary btn-sm hidden sm:inline-flex"
          @click="promptInstall"
        >
          <Download :size="15" aria-hidden="true" />
          Pasang app
        </button>
        <button
          v-if="isInstallable"
          type="button"
          class="icon-btn sm:hidden"
          aria-label="Pasang aplikasi"
          @click="promptInstall"
        >
          <Download :size="17" />
        </button>

        <button type="button" class="icon-btn" aria-label="Cari kamera" @click="emit('openSearch')">
          <Search :size="18" />
        </button>

        <button
          type="button"
          class="icon-btn"
          :aria-label="isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'"
          :aria-pressed="isDark"
          @click="toggleTheme"
        >
          <Moon v-if="isDark" :size="17" />
          <Sun v-else :size="17" />
        </button>
      </div>
    </div>

    <span class="scroll-progress" aria-hidden="true" />
  </header>
</template>
