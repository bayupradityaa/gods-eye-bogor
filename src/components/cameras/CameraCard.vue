<script setup lang="ts">
import { ref, computed } from 'vue'
import { Star } from '@lucide/vue'
import type { Camera } from '@/types/camera'
import { formatId, formatCoords, snapshotUrl } from '@/lib/utils'
import { useCameraPreferences } from '@/composables/useCameraPreferences'
import { useCameraStatus } from '@/composables/useCameraStatus'
import StatusPill from '@/components/ui/StatusPill.vue'

const props = defineProps<{
  camera: Camera
  size?: 'default' | 'featured'
  showFavorite?: boolean
}>()

const emit = defineEmits<{ select: [] }>()

const { isFavorite, toggleFavorite } = useCameraPreferences()
const { statusOf } = useCameraStatus()

const imageError = ref(false)
const imageLoaded = ref(false)

const status = computed(() => statusOf(props.camera))
const available = computed(() => status.value === 'online')

const preview = computed(() => snapshotUrl(props.camera))

/** Refresh the still frame when it belongs to a feed that is actually live. */
const previewSrc = computed(() => {
  if (!available.value) return ''
  return preview.value
})

const coords = computed(() => formatCoords(props.camera))

function onFavoriteClick(e: Event) {
  e.stopPropagation()
  toggleFavorite(props.camera.id)
}

const isFeatured = computed(() => props.size === 'featured')
</script>

<template>
  <article
    class="camera-card group relative flex flex-col h-full overflow-hidden rounded-lg border cursor-pointer"
    :style="{ background: 'var(--surface)', borderColor: 'var(--border)' }"
    tabindex="0"
    role="button"
    :aria-label="`Buka kamera ${camera.name} (${formatId(camera.id)})`"
    @click="emit('select')"
    @keydown.enter.prevent="emit('select')"
    @keydown.space.prevent="emit('select')"
  >
    <!-- Preview -->
    <div
      class="relative w-full overflow-hidden"
      :class="isFeatured ? 'aspect-[21/9] lg:aspect-[16/7]' : 'aspect-video'"
      :style="{ background: 'var(--frame)' }"
    >
      <img
        v-if="available"
        :key="previewSrc"
        :src="previewSrc"
        :alt="`Pratinjau kamera ${camera.name}`"
        width="640"
        height="360"
        loading="lazy"
        decoding="async"
        class="h-full w-full object-cover transition-[opacity,transform] duration-500"
        :class="imageLoaded ? 'opacity-100' : 'opacity-0'"
        @load="imageLoaded = true"
        @error="imageError = true"
      />

      <!-- Skeleton while the still frame decodes -->
      <div v-if="available && !imageLoaded && !imageError" class="absolute inset-0 skeleton" />

      <!-- Offline / unavailable: a stated fact, never a broken image -->
      <div
        v-if="!available"
        class="absolute inset-0 flex flex-col items-center justify-center gap-1 px-4 text-center"
      >
        <span
          class="font-mono text-meta uppercase tracking-widest"
          :style="{ color: status === 'unknown' ? 'var(--text-muted)' : 'var(--status-error)' }"
        >
          {{ status === 'unknown' ? 'Belum diperiksa' : 'Kamera tidak tersedia' }}
        </span>
        <span class="font-mono text-meta" :style="{ color: 'rgba(255,255,255,0.35)' }">
          {{ formatId(camera.id) }}
        </span>
      </div>

      <!-- Hover affordance -->
      <div
        v-if="available"
        class="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        aria-hidden="true"
      >
        <span
          class="px-3 py-1.5 rounded-md text-meta font-semibold uppercase tracking-widest backdrop-blur-sm"
          :style="{
            background: 'rgba(5,7,10,0.5)',
            color: '#fff',
            border: '1px solid rgba(255,255,255,0.18)',
          }"
        >
          Buka
        </span>
      </div>

      <!-- Status, measured -->
      <div class="absolute top-3 left-3">
        <StatusPill :status="status" size="sm" />
      </div>

      <button
        v-if="showFavorite !== false"
        type="button"
        class="fav absolute top-2.5 right-2.5 z-10 grid place-items-center w-8 h-8 rounded-full backdrop-blur-sm"
        :style="{
          background: 'rgba(5,7,10,0.45)',
          border: '1px solid rgba(255,255,255,0.14)',
          color: isFavorite(camera.id) ? 'var(--accent)' : 'rgba(255,255,255,0.7)',
        }"
        :aria-label="
          isFavorite(camera.id)
            ? `Hapus ${camera.name} dari favorit`
            : `Simpan ${camera.name} ke favorit`
        "
        :aria-pressed="isFavorite(camera.id)"
        @click="onFavoriteClick"
      >
        <Star
          :size="14"
          :stroke-width="isFavorite(camera.id) ? 2.4 : 1.8"
          :fill="isFavorite(camera.id) ? 'currentColor' : 'none'"
        />
      </button>
    </div>

    <!-- Metadata -->
    <div class="flex flex-col flex-1 p-4" :class="isFeatured && 'sm:p-5'">
      <div class="flex items-start justify-between gap-3">
        <h3
          class="font-semibold tracking-tight line-clamp-2"
          :class="isFeatured ? 'text-lg sm:text-xl' : 'text-sm sm:text-base'"
          :style="{ color: 'var(--text)' }"
        >
          {{ camera.name }}
        </h3>
        <span
          class="shrink-0 font-mono text-2xs tabular-nums"
          :style="{ color: 'var(--primary)' }"
        >
          {{ String(camera.id).padStart(3, '0') }}
        </span>
      </div>

      <div class="mt-auto pt-4 flex items-center justify-between gap-3 font-mono text-meta uppercase tracking-widest">
        <span :style="{ color: 'var(--text-muted)' }">{{ camera.category }}</span>
        <span v-if="coords" class="tabular-nums" :style="{ color: 'var(--text-muted)' }">
          {{ coords }}
        </span>
        <span v-else :style="{ color: 'var(--text-muted)' }">Tanpa koordinat</span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.camera-card {
  transition:
    transform 300ms var(--ease-out),
    border-color 300ms var(--ease-out),
    box-shadow 300ms var(--ease-out);
}
.camera-card:hover {
  transform: translateY(-3px);
  border-color: var(--border-hover);
  box-shadow: var(--shadow-md);
}
/* Subtle parallax on the still frame itself, on top of the card lift. */
.camera-card:hover img {
  transform: scale(1.04);
}
.camera-card:active {
  transform: translateY(-1px);
}
.camera-card:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}

.fav {
  transition: transform 200ms var(--ease-out), color 200ms var(--ease-out);
}
.fav:hover {
  transform: scale(1.1);
  color: var(--accent);
}

@media (prefers-reduced-motion: reduce) {
  .camera-card:hover,
  .camera-card:active {
    transform: none;
  }
  /* The image zoom is decorative; at reduced motion the hover overlay alone
     still signals that the card is actionable. */
  .camera-card:hover img {
    transform: none;
  }
}
</style>
