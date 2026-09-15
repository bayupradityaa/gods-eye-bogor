<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { Search } from '@lucide/vue'
import { useCameraMap } from '@/composables/useCameraMap'
import { useCameras } from '@/composables/useCameras'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { formatId, CATEGORIES } from '@/lib/utils'
import type { Camera, FilterCategory } from '@/types/camera'
import StatusPill from '@/components/ui/StatusPill.vue'

const { mapCameras, selectedMapCamera, selectMapCamera } = useCameraMap()
const { activeCategory, searchQuery, setCategory, setSearch, clearFilters } = useCameras()
const { statusOf } = useCameraStatus()

const listRef = ref<HTMLElement | null>(null)

/**
 * The sidebar renders the same filtered list the grid uses. The previous
 * version re-filtered on top of the already-filtered list with different
 * matching rules, so the two searches genuinely disagreed.
 */
const visible = computed(() => mapCameras.value)
const selectedId = computed(() => selectedMapCamera.value?.id ?? null)

function onSelect(cam: Camera) {
  selectMapCamera(cam)
}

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
  <div class="flex flex-col h-full min-h-0">
    <div class="p-4 space-y-3 border-b shrink-0" :style="{ borderColor: 'var(--border)' }">
      <p class="eyebrow">
        {{ visible.length }} kamera pada peta
      </p>

      <div class="relative">
        <Search
          :size="14"
          class="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          :style="{ color: 'var(--text-muted)' }"
          aria-hidden="true"
        />
        <input
          :value="searchQuery"
          type="search"
          placeholder="Cari nama atau nomor…"
          aria-label="Cari kamera pada peta"
          class="side-input w-full h-9 pl-8 pr-3 rounded-md text-xs"
          @input="setSearch(($event.target as HTMLInputElement).value)"
        />
      </div>

      <select
        :value="activeCategory"
        aria-label="Filter kategori kamera"
        class="side-input w-full h-9 px-3 rounded-md text-xs cursor-pointer"
        @change="setCategory(($event.target as HTMLSelectElement).value as FilterCategory)"
      >
        <option v-for="cat in CATEGORIES" :key="cat.value" :value="cat.value">
          {{ cat.value === 'all' ? 'Semua kategori' : cat.label }}
        </option>
      </select>
    </div>

    <div ref="listRef" class="flex-1 min-h-0 overflow-y-auto p-2" data-lenis-prevent>
      <p
        v-if="visible.length === 0"
        class="px-3 py-10 text-center text-xs"
        :style="{ color: 'var(--text-secondary)' }"
      >
        Tidak ada kamera pada peta yang cocok dengan filter ini.
        <button
          type="button"
          class="block mx-auto mt-3 h-8 px-3 rounded-md border text-2xs font-semibold uppercase tracking-wider"
          :style="{ borderColor: 'var(--border)', color: 'var(--text)' }"
          @click="clearFilters"
        >
          Hapus filter
        </button>
      </p>

      <button
        v-for="cam in visible"
        :key="cam.id"
        :data-cam="cam.id"
        type="button"
        class="w-full text-left px-3 py-2.5 rounded-md flex items-center gap-3 transition-colors"
        :style="{
          background: selectedId === cam.id ? 'var(--surface-muted)' : 'transparent',
          boxShadow: selectedId === cam.id ? 'inset 2px 0 0 var(--accent)' : 'none',
        }"
        :aria-current="selectedId === cam.id ? 'true' : undefined"
        @click="onSelect(cam)"
      >
        <span class="min-w-0 flex-1">
          <span
            class="block text-xs font-medium truncate"
            :style="{ color: 'var(--text)' }"
          >
            {{ cam.name }}
          </span>
          <span
            class="block mt-0.5 font-mono text-meta uppercase tracking-widest tabular-nums"
            :style="{ color: 'var(--text-muted)' }"
          >
            {{ formatId(cam.id) }} · {{ cam.category }}
          </span>
        </span>
        <StatusPill :status="statusOf(cam)" variant="dot" size="sm" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.side-input {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  color: var(--text);
  appearance: none;
}
.side-input::-webkit-search-cancel-button {
  display: none;
}
.side-input:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-dim);
}
</style>
