<script setup lang="ts">
import { computed } from 'vue'
import { CAMERAS } from '@/data/cameras'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { useCameras } from '@/composables/useCameras'

const { onlineCount, offlineCount, totalCount, checkedCount, probing } = useCameraStatus()
const { categoriesPresent, mappedCount } = useCameras()

/**
 * Every number here is derived from the data or from a probe. Nothing is an
 * animation target — the previous version counted up to hardcoded 85 / 8 / 6.
 */
const metrics = computed(() => [
  {
    key: 'online',
    label: 'Feed aktif',
    value: checkedCount.value ? `${onlineCount.value}` : '—',
    suffix: `/ ${totalCount}`,
    tone: checkedCount.value ? 'var(--status-online)' : 'var(--text-muted)',
    note: checkedCount.value
      ? offlineCount.value > 0
        ? `${offlineCount.value} kamera tidak mengirim gambar`
        : 'Semua kamera mengirim gambar'
      : 'Sedang memeriksa…',
    pulse: checkedCount.value > 0 && onlineCount.value > 0,
  },
  {
    key: 'total',
    label: 'Titik kamera',
    value: String(CAMERAS.length),
    suffix: '',
    tone: 'var(--primary)',
    note: 'Terdaftar pada sumber data',
    pulse: false,
  },
  {
    key: 'mapped',
    label: 'Terpetakan',
    value: String(mappedCount.value),
    suffix: `/ ${CAMERAS.length}`,
    tone: 'var(--accent-text)',
    note: 'Memiliki koordinat di peta',
    pulse: false,
  },
  {
    key: 'categories',
    label: 'Kategori',
    value: String(categoriesPresent.value).padStart(2, '0'),
    suffix: '',
    tone: 'var(--text)',
    note: 'Jalan, simpang, taman, dan lainnya',
    pulse: false,
  },
])
</script>

<template>
  <section class="layout-container py-10 sm:py-14" aria-labelledby="status-heading">
    <h2 id="status-heading" class="sr-only">Status sistem</h2>

    <div
      class="grid grid-cols-2 lg:grid-cols-4 border-t border-l"
      :style="{ borderColor: 'var(--border)' }"
    >
      <div
        v-for="(metric, i) in metrics"
        :key="metric.key"
        v-reveal="Math.min(i * 60, 180)"
        class="p-5 sm:p-7 border-b border-r"
        :style="{ borderColor: 'var(--border)' }"
      >
        <p class="flex items-center gap-2 eyebrow">
          <span
            class="w-1.5 h-1.5 rounded-full"
            :class="metric.pulse ? 'animate-pulse-live' : ''"
            :style="{ background: metric.tone }"
          />
          {{ metric.label }}
        </p>
        <p class="mt-4 flex items-baseline gap-2">
          <span
            class="text-4xl sm:text-5xl font-semibold tracking-tighter tabular-nums"
            :style="{ color: metric.tone }"
            :class="probing && metric.key === 'online' ? 'opacity-60' : ''"
          >
            {{ metric.value }}
          </span>
          <span
            v-if="metric.suffix"
            class="font-mono text-2xs"
            :style="{ color: 'var(--text-muted)' }"
          >
            {{ metric.suffix }}
          </span>
        </p>
        <p class="mt-3 text-2xs leading-relaxed" :style="{ color: 'var(--text-secondary)' }">
          {{ metric.note }}
        </p>
      </div>
    </div>
  </section>
</template>
