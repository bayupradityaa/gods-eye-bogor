<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { Search } from '@lucide/vue'
import { useCameraMap } from '@/composables/useCameraMap'
import { useCameras } from '@/composables/useCameras'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { cameraName, formatId, CATEGORIES } from '@/lib/utils'
import type { Camera, FilterCategory } from '@/types/camera'
import StatusPill from '@/components/ui/StatusPill.vue'

const { mapCameras, selectedMapCamera, selectMapCamera } = useCameraMap()
const { activeCategory, searchQuery, setCategory, setSearch, clearFilters } = useCameras()
const { statusOf } = useCameraStatus()

const listRef = ref<HTMLElement | null>(null)

const visible = computed(() => mapCameras.value)
const selectedId = computed(() => selectedMapCamera.value?.id ?? null)

// Keep the selected camera in view when it was chosen from the map itself.
watch(selectedId, async (id) => {
  if (!id || !listRef.value) return
  await nextTick()
  listRef.value.querySelector<HTMLElement>(`[data-cam="${id}"]`)?.scrollIntoView({
    block: 'nearest',
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  })
})
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div class="shrink-0 space-y-3 border-b border-border p-4">
      <p class="text-sm text-text-secondary">{{ visible.length }} kamera di peta</p>

      <div class="relative">
        <Search
          :size="15"
          class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
          aria-hidden="true"
        />
        <input
          :value="searchQuery"
          type="search"
          placeholder="Cari nama atau nomor…"
          aria-label="Cari kamera pada peta"
          class="field h-9 pl-8 text-[13px]"
          @input="setSearch(($event.target as HTMLInputElement).value)"
        />
      </div>

      <select
        :value="activeCategory"
        aria-label="Filter kategori kamera"
        class="field h-9 cursor-pointer text-[13px]"
        @change="setCategory(($event.target as HTMLSelectElement).value as FilterCategory)"
      >
        <option v-for="cat in CATEGORIES" :key="cat.value" :value="cat.value">
          {{ cat.value === 'all' ? 'Semua kategori' : cat.label }}
        </option>
      </select>
    </div>

    <div ref="listRef" class="min-h-0 flex-1 overflow-y-auto p-2">
      <p v-if="visible.length === 0" class="px-3 py-10 text-center text-sm text-text-secondary">
        Tidak ada kamera di peta yang cocok dengan filter ini.
        <button type="button" class="btn btn-secondary btn-sm mt-3" @click="clearFilters">
          Hapus filter
        </button>
      </p>

      <button
        v-for="cam in visible"
        :key="cam.id"
        :data-cam="cam.id"
        type="button"
        class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors"
        :class="selectedId === cam.id ? 'bg-surface-muted' : 'hover:bg-surface-muted'"
        :aria-current="selectedId === cam.id ? 'true' : undefined"
        @click="selectMapCamera(cam)"
      >
        <span class="min-w-0 flex-1">
          <span class="block truncate text-[13px] font-medium text-text">
            {{ cameraName(cam.name) }}
          </span>
          <span class="mt-0.5 block truncate text-xs text-text-muted">
            {{ formatId(cam.id) }} · {{ cam.category }} · {{ cam.area }}
          </span>
        </span>
        <StatusPill :status="statusOf(cam)" variant="dot" size="sm" />
      </button>
    </div>
  </div>
</template>
