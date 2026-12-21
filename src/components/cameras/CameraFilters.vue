<script setup lang="ts">
import { computed } from 'vue'
import type { FilterArea, FilterCategory, FilterStatus } from '@/types/camera'
import { AREAS, CATEGORIES } from '@/lib/utils'
import { useCameraStatus } from '@/composables/useCameraStatus'

const props = defineProps<{
  area: FilterArea
  active: FilterCategory
  status: FilterStatus
  counts?: Record<string, number>
  areaCounts?: Record<string, number>
}>()

const emit = defineEmits<{
  changeArea: [area: FilterArea]
  change: [cat: FilterCategory]
  changeStatus: [status: FilterStatus]
}>()

const { onlineCount, offlineCount, checkedCount } = useCameraStatus()

const statusOptions = computed(() => [
  { value: 'all' as const, label: 'Semua', count: props.counts?.all, dot: '' },
  {
    value: 'online' as const,
    label: 'Aktif',
    count: checkedCount.value ? onlineCount.value : undefined,
    dot: 'bg-online',
  },
  {
    value: 'offline' as const,
    label: 'Tidak aktif',
    count: checkedCount.value ? offlineCount.value : undefined,
    dot: 'bg-offline',
  },
])
</script>

<template>
  <div class="flex flex-col gap-4">
    <div>
      <p class="mb-2 text-sm font-medium text-text">Wilayah</p>
      <div class="flex flex-wrap gap-2" role="group" aria-label="Filter wilayah">
        <button
          v-for="opt in AREAS"
          :key="opt.value"
          type="button"
          class="chip"
          :aria-pressed="area === opt.value"
          @click="emit('changeArea', opt.value as FilterArea)"
        >
          {{ opt.label }}
          <span
            v-if="areaCounts && areaCounts[opt.value] !== undefined"
            class="text-xs tabular-nums text-text-muted"
          >
            {{ areaCounts[opt.value] }}
          </span>
        </button>
      </div>
    </div>

    <div>
      <p class="mb-2 text-sm font-medium text-text">Kategori</p>
      <div class="hide-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        <button
          v-for="cat in CATEGORIES"
          :key="cat.value"
          type="button"
          class="chip"
          :aria-pressed="active === cat.value"
          @click="emit('change', cat.value as FilterCategory)"
        >
          {{ cat.label }}
          <span
            v-if="counts && counts[cat.value] !== undefined"
            class="text-xs tabular-nums text-text-muted"
          >
            {{ counts[cat.value] }}
          </span>
        </button>
      </div>
    </div>

    <div>
      <p class="mb-2 flex items-center gap-2 text-sm font-medium text-text">
        Status kamera
        <span v-if="!checkedCount" class="text-xs font-normal text-text-muted">sedang diperiksa…</span>
      </p>
      <div class="flex flex-wrap gap-2" role="group" aria-label="Filter status kamera">
        <button
          v-for="opt in statusOptions"
          :key="opt.value"
          type="button"
          class="chip"
          :aria-pressed="status === opt.value"
          :disabled="opt.value !== 'all' && !checkedCount"
          @click="emit('changeStatus', opt.value)"
        >
          <span v-if="opt.dot" class="size-2 rounded-full" :class="opt.dot" aria-hidden="true" />
          {{ opt.label }}
          <span v-if="opt.count !== undefined" class="text-xs tabular-nums text-text-muted">
            {{ opt.count }}
          </span>
        </button>
      </div>
    </div>
  </div>
</template>
