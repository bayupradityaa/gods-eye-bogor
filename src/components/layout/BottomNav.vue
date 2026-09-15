<script setup lang="ts">
import { computed } from 'vue'
import { Search, Map as MapIcon, LayoutGrid, Star } from '@lucide/vue'
import { useCameras } from '@/composables/useCameras'

const emit = defineEmits<{ openSearch: [] }>()

const { activeCategory, activeStatus, searchQuery } = useCameras()

/** The tab that matches the section currently in view. */
const activeSection = defineModel<string>('active', { default: 'cameras' })

const tabs = [
  { id: 'cameras', label: 'Kamera', icon: LayoutGrid, href: '#cameras' },
  { id: 'map', label: 'Peta', icon: MapIcon, href: '#map' },
  { id: 'watchlist', label: 'Pantauan', icon: Star, href: '#watchlist' },
] as const

const filtersActive = computed(
  () => activeCategory.value !== 'all' || activeStatus.value !== 'all' || searchQuery.value !== '',
)
</script>

<template>
  <nav
    class="bottom-nav md:hidden fixed inset-x-0 bottom-0 z-40 border-t"
    :style="{
      background: 'color-mix(in srgb, var(--surface) 92%, transparent)',
      borderColor: 'var(--border)',
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)',
    }"
    aria-label="Navigasi utama"
  >
    <div class="grid grid-cols-4 h-14">
      <a
        v-for="tab in tabs"
        :key="tab.id"
        :href="tab.href"
        class="flex flex-col items-center justify-center gap-1 text-meta font-semibold uppercase tracking-wider relative"
        :style="{ color: activeSection === tab.id ? 'var(--primary)' : 'var(--text-muted)' }"
        :aria-current="activeSection === tab.id ? 'true' : undefined"
      >
        <component :is="tab.icon" :size="18" :stroke-width="activeSection === tab.id ? 2.4 : 1.8" />
        {{ tab.label }}
        <span
          v-if="activeSection === tab.id"
          class="absolute top-0 inset-x-4 h-0.5 rounded-full"
          :style="{ background: 'var(--primary)' }"
        />
      </a>

      <button
        type="button"
        class="flex flex-col items-center justify-center gap-1 text-meta font-semibold uppercase tracking-wider relative"
        :style="{ color: filtersActive ? 'var(--accent)' : 'var(--text-muted)' }"
        @click="emit('openSearch')"
      >
        <Search :size="18" :stroke-width="filtersActive ? 2.4 : 1.8" />
        Cari
        <span
          v-if="filtersActive"
          class="absolute top-1 right-1/4 w-1.5 h-1.5 rounded-full"
          :style="{ background: 'var(--accent)' }"
        />
      </button>
    </div>
    <div :style="{ height: 'env(safe-area-inset-bottom)' }" />
  </nav>
</template>
