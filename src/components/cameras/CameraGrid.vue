<script setup lang="ts">
import { computed } from 'vue'
import type { Camera } from '@/types/camera'
import CameraCard from './CameraCard.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import { useCameraStatus } from '@/composables/useCameraStatus'

const props = defineProps<{
  cameras: Camera[]
  total: number
  canLoadMore: boolean
  /** True while the availability probe has not produced any answer yet. */
  probing?: boolean
}>()

const emit = defineEmits<{
  select: [cam: Camera]
  loadMore: []
  clear: []
}>()

const { checkedCount } = useCameraStatus()

/**
 * The first result gets a wider tile. Entrances are handled by `v-reveal`,
 * which replaces the three duplicated GSAP clip-path batches this file,
 * MyMonitoring and the hero each used to run for themselves.
 */
const showFeatured = computed(() => props.cameras.length >= 5)
const featured = computed(() => (showFeatured.value ? props.cameras[0] : null))
const rest = computed(() => (showFeatured.value ? props.cameras.slice(1) : props.cameras))

const awaitingFirstAnswer = computed(() => checkedCount.value === 0 && props.probing !== false)

/** A short cascade across the grid, capped so a long list never crawls in. */
function stagger(i: number) {
  return Math.min(i * 28, 224)
}
</script>

<template>
  <div>
    <!-- Results header -->
    <div
      v-if="cameras.length > 0"
      class="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b"
      :style="{ borderColor: 'var(--border)' }"
    >
      <p class="font-mono text-2xs uppercase tracking-widest" :style="{ color: 'var(--text-muted)' }" aria-live="polite">
        Menampilkan <span :style="{ color: 'var(--text)' }">{{ cameras.length }}</span> dari
        <span :style="{ color: 'var(--text)' }">{{ total }}</span> kamera
      </p>
      <p v-if="awaitingFirstAnswer" class="font-mono text-2xs uppercase tracking-widest" :style="{ color: 'var(--text-muted)' }">
        Memeriksa ketersediaan feed…
      </p>
    </div>

    <!-- Empty -->
    <div v-if="cameras.length === 0" class="py-20 sm:py-28 text-center">
      <p class="text-h3 font-semibold tracking-tight" :style="{ color: 'var(--text)' }">
        Tidak ada kamera yang cocok
      </p>
      <p class="mt-2 text-sm" :style="{ color: 'var(--text-secondary)' }">
        Coba kata kunci lain, atau longgarkan filter kategori dan status.
      </p>
      <button
        type="button"
        class="mt-6 inline-flex items-center h-11 px-5 rounded-md border text-sm font-semibold"
        :style="{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text)' }"
        @click="emit('clear')"
      >
        Hapus semua filter
      </button>
    </div>

    <!-- Skeletons, shown only until the first probe answer arrives -->
    <div
      v-else-if="awaitingFirstAnswer"
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
      aria-hidden="true"
    >
      <SkeletonBlock v-for="n in 6" :key="n" />
    </div>

    <template v-else>
      <!-- Featured -->
      <div v-if="featured" class="mb-5">
        <CameraCard v-reveal :camera="featured" size="featured" @select="emit('select', featured!)" />
      </div>

      <!-- Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <CameraCard
          v-for="(cam, i) in rest"
          :key="cam.id"
          v-reveal="stagger(i)"
          :camera="cam"
          @select="emit('select', cam)"
        />
      </div>
    </template>

    <!-- Load more -->
    <div
      v-if="cameras.length > 0 && !awaitingFirstAnswer"
      class="mt-14 pt-8 flex flex-col items-center gap-4 border-t"
      :style="{ borderColor: 'var(--border)' }"
    >
      <button
        v-if="canLoadMore"
        type="button"
        class="inline-flex items-center gap-2 h-11 px-6 rounded-full border text-sm font-semibold group"
        :style="{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text)' }"
        @click="emit('loadMore')"
      >
        Muat lebih banyak
        <span aria-hidden="true" class="transition-transform group-hover:translate-x-1">→</span>
      </button>
      <p v-else class="font-mono text-meta uppercase tracking-widest" :style="{ color: 'var(--text-muted)' }">
        Semua hasil ditampilkan
      </p>
    </div>
  </div>
</template>
