<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { X } from '@lucide/vue'
import { useCameraMap } from '@/composables/useCameraMap'
import { useCameras } from '@/composables/useCameras'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { cameraName, formatId, snapshotUrl } from '@/lib/utils'
import StatusPill from '@/components/ui/StatusPill.vue'

const { selectedMapCamera, selectMapCamera } = useCameraMap()
const { openCamera } = useCameras()
const { statusOf } = useCameraStatus()

const open = computed(() => Boolean(selectedMapCamera.value))
const status = computed(() => statusOf(selectedMapCamera.value))
const available = computed(() => status.value === 'online')
const name = computed(() => (selectedMapCamera.value ? cameraName(selectedMapCamera.value.name) : ''))

const imageError = ref(false)
const previewSrc = computed(() =>
  selectedMapCamera.value && available.value ? snapshotUrl(selectedMapCamera.value) : '',
)

watch(previewSrc, () => {
  imageError.value = false
})

function close() {
  selectMapCamera(null)
}

function openViewer() {
  if (selectedMapCamera.value) openCamera(selectedMapCamera.value)
}

/** Escape closes the preview, with the listener cleaned up on close/unmount. */
watch(open, (isOpen, _, onCleanup) => {
  if (!isOpen) return
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close()
  }
  window.addEventListener('keydown', onKey)
  onCleanup(() => window.removeEventListener('keydown', onKey))
})
</script>

<template>
  <!-- Desktop floating preview -->
  <div
    v-if="open && selectedMapCamera"
    class="absolute bottom-4 right-4 z-[800] hidden w-[280px] flex-col overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-lg md:flex"
    role="region"
    :aria-label="`Pratinjau ${name}`"
  >
    <div class="relative aspect-video bg-frame">
      <img
        v-if="previewSrc && !imageError"
        :src="previewSrc"
        alt=""
        width="640"
        height="360"
        decoding="async"
        class="size-full object-cover"
        @error="imageError = true"
      />
      <div v-else class="absolute inset-0 grid place-items-center text-sm text-white/60">
        Pratinjau tidak tersedia
      </div>

      <button
        type="button"
        class="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75"
        aria-label="Tutup pratinjau"
        @click="close"
      >
        <X :size="14" />
      </button>

      <div class="absolute bottom-2 left-2">
        <StatusPill :status="status" on-media />
      </div>
    </div>

    <div class="p-4">
      <h3 class="truncate text-sm font-semibold">{{ name }}</h3>
      <p class="mt-1 truncate text-xs text-text-muted">
        {{ formatId(selectedMapCamera.id) }} · {{ selectedMapCamera.category }}
      </p>
      <button type="button" class="btn btn-primary mt-4 w-full" @click="openViewer">
        Buka kamera
      </button>
    </div>
  </div>

  <!-- Mobile bottom sheet -->
  <template v-if="open && selectedMapCamera">
    <div class="fixed inset-0 z-[850] bg-black/50 md:hidden" @click="close" />

    <div
      class="fixed inset-x-0 bottom-0 z-[900] rounded-t-2xl border-t border-border bg-surface-elevated px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 shadow-lg md:hidden"
      role="dialog"
      aria-modal="true"
      :aria-label="`Pratinjau ${name}`"
    >
      <div class="relative mb-3 aspect-video overflow-hidden rounded-lg bg-frame">
        <img
          v-if="previewSrc && !imageError"
          :src="previewSrc"
          alt=""
          width="640"
          height="360"
          decoding="async"
          class="size-full object-cover"
          @error="imageError = true"
        />
        <div v-else class="absolute inset-0 grid place-items-center text-sm text-white/60">
          Pratinjau tidak tersedia
        </div>
        <div class="absolute bottom-2 left-2">
          <StatusPill :status="status" on-media />
        </div>
      </div>

      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h3 class="truncate text-base font-semibold">{{ name }}</h3>
          <p class="mt-0.5 truncate text-sm text-text-muted">
            {{ formatId(selectedMapCamera.id) }} · {{ selectedMapCamera.category }}
          </p>
        </div>
        <button
          type="button"
          class="icon-btn icon-btn-bordered"
          aria-label="Tutup pratinjau"
          @click="close"
        >
          <X :size="16" />
        </button>
      </div>

      <button type="button" class="btn btn-primary mt-4 w-full" @click="openViewer">
        Buka kamera
      </button>
    </div>
  </template>
</template>
