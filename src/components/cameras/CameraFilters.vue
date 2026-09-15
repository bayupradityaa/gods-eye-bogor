<script setup lang="ts">
import { computed } from 'vue'
import type { FilterCategory, FilterStatus } from '@/types/camera'
import { CATEGORIES } from '@/lib/utils'
import { useCameraStatus } from '@/composables/useCameraStatus'

const props = defineProps<{
  active: FilterCategory
  status: FilterStatus
  counts?: Record<string, number>
}>()

const emit = defineEmits<{
  change: [cat: FilterCategory]
  changeStatus: [status: FilterStatus]
}>()

const { onlineCount, offlineCount, checkedCount } = useCameraStatus()

const statusOptions = computed(() => [
  { value: 'all' as const, label: 'Semua', count: props.counts?.all },
  {
    value: 'online' as const,
    label: 'Aktif',
    count: checkedCount.value ? onlineCount.value : undefined,
  },
  {
    value: 'offline' as const,
    label: 'Tidak aktif',
    count: checkedCount.value ? offlineCount.value : undefined,
  },
])
</script>

<template>
  <div class="flex flex-col gap-4 mb-8">
    <!-- Category -->
    <div>
      <p class="eyebrow mb-3">Kategori</p>
      <div class="flex gap-2 overflow-x-auto hide-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
        <button
          v-for="cat in CATEGORIES"
          :key="cat.value"
          type="button"
          class="chip shrink-0"
          :aria-pressed="active === cat.value"
          :class="active === cat.value ? 'chip--on' : 'chip--off'"
          @click="emit('change', cat.value as FilterCategory)"
        >
          {{ cat.label }}
          <span
            v-if="counts && counts[cat.value] !== undefined"
            class="font-mono text-meta tabular-nums"
            :style="{ color: 'var(--text-muted)' }"
          >
            {{ counts[cat.value] }}
          </span>
        </button>
      </div>
    </div>

    <!-- Measured availability -->
    <div>
      <p class="eyebrow mb-3">
        Ketersediaan
        <span v-if="!checkedCount" class="normal-case tracking-normal">· sedang diperiksa</span>
      </p>
      <div class="flex gap-2 flex-wrap" role="group" aria-label="Filter ketersediaan feed">
        <button
          v-for="opt in statusOptions"
          :key="opt.value"
          type="button"
          class="chip shrink-0"
          :aria-pressed="status === opt.value"
          :class="status === opt.value ? 'chip--on' : 'chip--off'"
          :disabled="opt.value !== 'all' && !checkedCount"
          @click="emit('changeStatus', opt.value)"
        >
          <span
            v-if="opt.value !== 'all'"
            class="w-1.5 h-1.5 rounded-full"
            :style="{
              background:
                opt.value === 'online' ? 'var(--status-online)' : 'var(--status-offline)',
            }"
          />
          {{ opt.label }}
          <span
            v-if="opt.count !== undefined"
            class="font-mono text-meta tabular-nums"
            :style="{ color: 'var(--text-muted)' }"
          >
            {{ opt.count }}
          </span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  height: 36px;
  padding-inline: 0.875rem;
  border-radius: 9999px;
  border: 1px solid var(--border);
  font-size: var(--fs-2xs);
  font-weight: 600;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition:
    background-color 180ms var(--ease-out),
    border-color 180ms var(--ease-out),
    color 180ms var(--ease-out);
}
.chip--off {
  background: transparent;
  color: var(--text-secondary);
}
.chip--off:hover {
  border-color: var(--border-hover);
  color: var(--text);
}
.chip--on {
  background: var(--accent-dim);
  border-color: var(--accent-soft);
  color: var(--accent-text);
}
.chip:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
