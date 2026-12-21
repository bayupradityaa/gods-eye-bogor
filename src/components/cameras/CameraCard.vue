<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Star, Video } from '@lucide/vue'
import type { Camera } from '@/types/camera'
import { cameraName, formatId, snapshotUrl } from '@/lib/utils'
import { useCameraPreferences } from '@/composables/useCameraPreferences'
import { useCameraStatus } from '@/composables/useCameraStatus'
import StatusPill from '@/components/ui/StatusPill.vue'

const props = defineProps<{ camera: Camera }>()
const emit = defineEmits<{ select: [] }>()

const { isFavorite, toggleFavorite } = useCameraPreferences()
const { statusOf } = useCameraStatus()

const status = computed(() => statusOf(props.camera))
const available = computed(() => status.value === 'online')
const name = computed(() => cameraName(props.camera.name))

const imageLoaded = ref(false)
const imageError = ref(false)
const previewUrl = computed(() => (available.value ? snapshotUrl(props.camera) : ''))
const showImage = computed(() => available.value && Boolean(previewUrl.value) && !imageError.value)
/** Live feed with no usable still frame: say so instead of showing a broken image. */
const showLivePlaceholder = computed(
  () => available.value && (!previewUrl.value || imageError.value),
)

watch(
  () => props.camera.id,
  () => {
    imageLoaded.value = false
    imageError.value = false
  },
)

function toggleFavoriteClick() {
  toggleFavorite(props.camera.id)
}
</script>

<template>
  <article class="card reveal group relative flex h-full flex-col overflow-hidden transition-[border-color,box-shadow] duration-300 hover:border-primary/40 hover:shadow-md">
    <!-- One full-card button carries the open action; the star sits above it. -->
    <button
      type="button"
      class="absolute inset-0 z-10 rounded-[inherit] focus-visible:outline-offset-[-2px]"
      :aria-label="`Buka kamera ${name} (${formatId(camera.id)})`"
      @click="emit('select')"
    />

    <div class="relative aspect-video w-full overflow-hidden bg-frame">
      <img
        v-if="showImage"
        :key="previewUrl"
        :src="previewUrl"
        alt=""
        width="640"
        height="360"
        loading="lazy"
        decoding="async"
        class="size-full object-cover transition-[opacity,transform] duration-500 group-hover:scale-[1.03]"
        :class="imageLoaded ? 'opacity-100' : 'opacity-0'"
        @load="imageLoaded = true"
        @error="imageError = true"
      />

      <div v-if="showImage && !imageLoaded" class="skeleton absolute inset-0" />

      <div
        v-if="showLivePlaceholder"
        class="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-3 text-center"
      >
        <Video :size="20" class="text-white/35" aria-hidden="true" />
        <span class="text-xs text-white/60">Siaran langsung</span>
      </div>

      <div
        v-if="!available"
        class="absolute inset-0 hidden items-center justify-center px-3 text-center text-[13px] text-white/75 sm:flex"
      >
        {{ status === 'unknown' ? 'Belum diperiksa' : 'Kamera tidak mengirim gambar' }}
      </div>

      <div class="absolute left-2 top-2">
        <StatusPill :status="status" on-media />
      </div>

      <button
        type="button"
        class="absolute right-2 top-2 z-20 grid size-9 place-items-center rounded-full bg-frame/60 backdrop-blur-sm transition-colors"
        :class="isFavorite(camera.id) ? 'text-favorite' : 'text-white/80 hover:text-favorite'"
        :aria-label="isFavorite(camera.id) ? `Hapus ${name} dari favorit` : `Simpan ${name} ke favorit`"
        :aria-pressed="isFavorite(camera.id)"
        @click="toggleFavoriteClick"
      >
        <Star
          :size="15"
          :stroke-width="isFavorite(camera.id) ? 2.2 : 1.8"
          :fill="isFavorite(camera.id) ? 'currentColor' : 'none'"
        />
      </button>
    </div>

    <div class="flex flex-1 flex-col p-3 sm:p-3.5">
      <h3 class="line-clamp-2 text-[13px] font-semibold leading-snug text-text sm:text-sm">
        {{ name }}
      </h3>
      <p class="mt-1 truncate text-xs text-text-muted">{{ camera.category }} · {{ camera.area }}</p>
    </div>
  </article>
</template>
