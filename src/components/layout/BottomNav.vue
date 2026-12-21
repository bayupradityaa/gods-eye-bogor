<script setup lang="ts">
import { computed } from 'vue'
import { Search, Map as MapIcon, LayoutGrid, Star } from '@lucide/vue'
import { useCameras } from '@/composables/useCameras'

const emit = defineEmits<{ openSearch: [] }>()

const { activeCategory, activeStatus, searchQuery } = useCameras()
const activeSection = defineModel<string>('active', { default: 'cameras' })

const tabs = [
  { id: 'cameras', label: 'Kamera', icon: LayoutGrid, href: '#cameras' },
  { id: 'map', label: 'Peta', icon: MapIcon, href: '#map' },
  { id: 'watchlist', label: 'Tersimpan', icon: Star, href: '#watchlist' },
] as const

const filtersActive = computed(
  () => activeCategory.value !== 'all' || activeStatus.value !== 'all' || searchQuery.value !== '',
)
</script>

<template>
  <nav
    class="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur-md md:hidden"
    aria-label="Navigasi utama"
  >
    <div class="grid h-14 grid-cols-4">
      <a
        v-for="tab in tabs"
        :key="tab.id"
        :href="tab.href"
        class="flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors"
        :class="activeSection === tab.id ? 'text-primary' : 'text-text-muted'"
        :aria-current="activeSection === tab.id ? 'true' : undefined"
      >
        <component
          :is="tab.icon"
          :size="20"
          :stroke-width="activeSection === tab.id ? 2.2 : 1.8"
          aria-hidden="true"
        />
        {{ tab.label }}
      </a>

      <button
        type="button"
        class="relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors"
        :class="filtersActive ? 'text-primary' : 'text-text-muted'"
        @click="emit('openSearch')"
      >
        <Search :size="20" :stroke-width="filtersActive ? 2.2 : 1.8" aria-hidden="true" />
        Cari
        <span
          v-if="filtersActive"
          class="absolute right-1/4 top-2 size-1.5 rounded-full bg-primary"
          aria-hidden="true"
        />
      </button>
    </div>
    <div class="h-[env(safe-area-inset-bottom)]" />
  </nav>
</template>
