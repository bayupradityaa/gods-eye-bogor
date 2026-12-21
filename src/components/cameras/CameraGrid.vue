<script setup lang="ts">
import { computed } from 'vue'
import type { Camera } from '@/types/camera'
import CameraCard from './CameraCard.vue'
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

const awaitingFirstAnswer = computed(() => checkedCount.value === 0 && props.probing !== false)
const remaining = computed(() => Math.max(0, props.total - props.cameras.length))
</script>

<template>
  <div>
    <div
      v-if="cameras.length > 0"
      class="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-text-secondary"
    >
      <p aria-live="polite">
        Menampilkan <span class="font-medium text-text">{{ cameras.length }}</span> dari
        <span class="font-medium text-text">{{ total }}</span> kamera
      </p>
      <p v-if="awaitingFirstAnswer" class="text-text-muted">Memeriksa ketersediaan kamera…</p>
    </div>

    <!-- Empty -->
    <div v-if="cameras.length === 0" class="py-20 text-center sm:py-24">
      <p class="text-lg font-semibold">Tidak ada kamera yang cocok</p>
      <p class="mt-1.5 text-sm text-text-secondary">
        Coba kata kunci lain, atau longgarkan filter wilayah, kategori, dan status.
      </p>
      <button type="button" class="btn btn-secondary mt-6" @click="emit('clear')">
        Hapus semua filter
      </button>
    </div>

    <!-- Skeletons until the first probe answer arrives -->
    <div
      v-else-if="awaitingFirstAnswer"
      class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4"
      aria-hidden="true"
    >
      <div v-for="n in 8" :key="n" class="card overflow-hidden">
        <div class="skeleton aspect-video w-full" />
        <div class="space-y-2 p-3.5">
          <div class="skeleton h-3.5 w-2/3 rounded" />
          <div class="skeleton h-3 w-1/3 rounded" />
        </div>
      </div>
    </div>

    <template v-else>
      <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        <CameraCard
          v-for="cam in cameras"
          :key="cam.id"
          :camera="cam"
          @select="emit('select', cam)"
        />
      </div>

      <div v-if="canLoadMore" class="mt-10 flex justify-center">
        <button type="button" class="btn btn-secondary" @click="emit('loadMore')">
          Tampilkan {{ Math.min(remaining, 24) }} kamera lagi
        </button>
      </div>
      <p v-else class="mt-10 text-center text-sm text-text-muted">
        Semua kamera pada hasil ini sudah ditampilkan.
      </p>
    </template>
  </div>
</template>
