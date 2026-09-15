<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { X } from '@lucide/vue'
import { useCameraMap } from '@/composables/useCameraMap'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { formatId, snapshotUrl } from '@/lib/utils'
import StatusPill from '@/components/ui/StatusPill.vue'

const { selectedMapCamera, selectMapCamera, viewCameraInModal } = useCameraMap()
const { statusOf } = useCameraStatus()

const open = computed(() => Boolean(selectedMapCamera.value))
const status = computed(() => statusOf(selectedMapCamera.value))
const available = computed(() => status.value === 'online')
const preview = computed(() =>
  selectedMapCamera.value && available.value ? snapshotUrl(selectedMapCamera.value) : '',
)

const imageError = ref(false)
watch(preview, () => {
  imageError.value = false
})

const panelRef = ref<HTMLElement | null>(null)

function close() {
  selectMapCamera(null)
}

function openViewer() {
  if (selectedMapCamera.value) viewCameraInModal(selectedMapCamera.value)
}

/** Escape closes the preview, matching the rest of the overlays. */
watch(open, (isOpen) => {
  if (!isOpen) return
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      close()
      window.removeEventListener('keydown', onKey)
    }
  }
  window.addEventListener('keydown', onKey)
})
</script>

<template>
  <!-- Desktop floating preview -->
  <div
    v-if="open"
    ref="panelRef"
    class="hidden md:flex absolute bottom-4 right-4 w-[280px] rounded-lg border overflow-hidden flex-col z-[800]"
    :style="{
      background: 'var(--surface-elevated)',
      borderColor: 'var(--border)',
      boxShadow: 'var(--shadow-lg)',
    }"
    role="region"
    :aria-label="`Pratinjau ${selectedMapCamera?.name}`"
  >
    <div class="relative aspect-video" :style="{ background: 'var(--frame)' }">
      <img
        v-if="preview && !imageError"
        :src="preview"
        :alt="`Pratinjau kamera ${selectedMapCamera?.name}`"
        width="640"
        height="360"
        decoding="async"
        class="w-full h-full object-cover"
        @error="imageError = true"
      />
      <div
        v-else
        class="absolute inset-0 grid place-items-center px-4 text-center font-mono text-meta uppercase tracking-widest"
        :style="{ color: 'rgba(255,255,255,0.5)' }"
      >
        Tidak ada gambar
      </div>

      <button
        type="button"
        class="absolute top-2 right-2 grid place-items-center w-7 h-7 rounded-full"
        :style="{
          background: 'rgba(5,7,10,0.55)',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.16)',
        }"
        aria-label="Tutup pratinjau"
        @click="close"
      >
        <X :size="13" />
      </button>

      <div class="absolute bottom-2 left-2">
        <StatusPill :status="status" size="sm" />
      </div>
    </div>

    <div class="p-4">
      <h3 class="text-sm font-semibold tracking-tight" :style="{ color: 'var(--text)' }">
        {{ selectedMapCamera?.name }}
      </h3>
      <p
        class="mt-1 font-mono text-meta uppercase tracking-widest"
        :style="{ color: 'var(--text-muted)' }"
      >
        {{ selectedMapCamera ? formatId(selectedMapCamera.id) : '' }} ·
        {{ selectedMapCamera?.category }}
      </p>

      <button
        type="button"
        class="mt-4 w-full inline-flex items-center justify-center gap-2 h-10 rounded-md text-xs font-semibold uppercase tracking-wider text-white"
        :style="{ background: 'var(--primary-solid)' }"
        @click="openViewer"
      >
        Lihat kamera
        <span aria-hidden="true">→</span>
      </button>
    </div>
  </div>

  <!-- Mobile bottom sheet -->
  <div
    v-if="open"
    class="md:hidden fixed inset-0 z-[900]"
    :style="{ background: 'rgba(5,7,10,0.5)' }"
    @click="close"
  />

  <div
    class="md:hidden fixed inset-x-0 bottom-0 z-[900] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
    :class="open ? 'translate-y-0' : 'translate-y-full'"
    :aria-hidden="!open"
  >
    <div
      class="rounded-t-2xl border-t px-5 pt-4"
      :style="{
        background: 'var(--surface-elevated)',
        borderColor: 'var(--border)',
        boxShadow: '0 -12px 32px rgba(0,0,0,0.4)',
        paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
      }"
    >
      <div class="flex items-center justify-between gap-4">
        <div class="min-w-0">
          <h3 class="text-base font-semibold tracking-tight truncate" :style="{ color: 'var(--text)' }">
            {{ selectedMapCamera?.name }}
          </h3>
          <p
            class="mt-1 font-mono text-meta uppercase tracking-widest"
            :style="{ color: 'var(--text-muted)' }"
          >
            {{ selectedMapCamera ? formatId(selectedMapCamera.id) : '' }} ·
            {{ selectedMapCamera?.category }}
          </p>
        </div>
        <StatusPill :status="status" size="sm" />
      </div>

      <button
        type="button"
        class="mt-5 w-full inline-flex items-center justify-center gap-2 h-12 rounded-lg text-sm font-semibold text-white"
        :style="{ background: 'var(--primary-solid)' }"
        @click="openViewer"
      >
        Lihat kamera
        <span aria-hidden="true">→</span>
      </button>
    </div>
  </div>
</template>
