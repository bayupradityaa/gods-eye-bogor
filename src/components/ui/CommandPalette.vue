<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { CornerDownLeft } from '@lucide/vue'
import type { Camera } from '@/types/camera'
import { CAMERAS } from '@/data/cameras'
import { formatId } from '@/lib/utils'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { lockScroll, unlockScroll } from '@/composables/useSmoothScroll'
import StatusPill from '@/components/ui/StatusPill.vue'

const props = defineProps<{ open: boolean }>()

const emit = defineEmits<{
  close: []
  select: [cam: Camera]
}>()

const { statusOf } = useCameraStatus()

const query = ref('')
const selectedIndex = ref(0)
const inputRef = ref<HTMLInputElement | null>(null)
const dialogRef = ref<HTMLElement | null>(null)
const listId = 'palette-list'
const titleId = 'palette-title'

let lastFocused: HTMLElement | null = null
/** Tracks our own hold on the shared lock, so unmounting never unlocks someone else's. */
let holdsLock = false

const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return CAMERAS.slice(0, 8)
  return CAMERAS.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      String(c.id).includes(q),
  ).slice(0, 12)
})

/** Keep the highlighted row visible during keyboard navigation. */
watch(selectedIndex, async () => {
  await nextTick()
  dialogRef.value
    ?.querySelector<HTMLElement>('[data-active="true"]')
    ?.scrollIntoView({ block: 'nearest' })
})

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      lastFocused = document.activeElement as HTMLElement | null
      query.value = ''
      selectedIndex.value = 0
      // Shared lock: also stops the smooth-scroll loop, which otherwise keeps
      // animating the page behind the dialog.
      lockScroll()
      holdsLock = true
      await nextTick()
      inputRef.value?.focus()
    } else {
      if (holdsLock) {
        holdsLock = false
        unlockScroll()
      }
      lastFocused?.focus()
      lastFocused = null
    }
  },
)

watch(query, () => {
  selectedIndex.value = 0
})

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    selectedIndex.value = Math.min(selectedIndex.value + 1, results.value.length - 1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    selectedIndex.value = Math.max(selectedIndex.value - 1, 0)
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const cam = results.value[selectedIndex.value]
    if (cam) emit('select', cam)
  } else if (e.key === 'Escape') {
    e.preventDefault()
    emit('close')
  } else if (e.key === 'Tab') {
    // Modal dialog: keep focus on the input.
    e.preventDefault()
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-[1000] flex items-start justify-center px-4 pt-[12vh]"
        :style="{ background: 'var(--frame-overlay)', backdropFilter: 'blur(4px)' }"
        @click="emit('close')"
      >
        <div
          ref="dialogRef"
          class="w-full max-w-lg rounded-xl border overflow-hidden"
          :style="{
            background: 'var(--surface-elevated)',
            borderColor: 'var(--border)',
            boxShadow: 'var(--shadow-lg)',
          }"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          @click.stop
        >
          <h2 :id="titleId" class="sr-only">Cari kamera</h2>

          <div class="relative border-b" :style="{ borderColor: 'var(--border)' }">
            <input
              ref="inputRef"
              v-model="query"
              type="text"
              role="combobox"
              aria-expanded="true"
              :aria-controls="listId"
              aria-autocomplete="list"
              :aria-activedescendant="
                results[selectedIndex] ? `palette-opt-${results[selectedIndex].id}` : undefined
              "
              placeholder="Cari kamera, kategori, atau nomor…"
              class="palette-input w-full h-14 pl-4 pr-4 text-sm bg-transparent outline-none"
              :style="{ color: 'var(--text)' }"
              @keydown="onKeydown"
            />
          </div>

          <ul :id="listId" role="listbox" class="max-h-80 overflow-y-auto p-2 m-0 list-none" data-lenis-prevent>
            <li
              v-for="(cam, i) in results"
              :id="`palette-opt-${cam.id}`"
              :key="cam.id"
              role="option"
              :aria-selected="i === selectedIndex"
              :data-active="i === selectedIndex"
              class="flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer"
              :style="{
                background: i === selectedIndex ? 'var(--surface-muted)' : 'transparent',
              }"
              @click="emit('select', cam)"
              @mousemove="selectedIndex = i"
            >
              <span class="min-w-0 flex-1">
                <span
                  class="block text-sm truncate"
                  :style="{ color: i === selectedIndex ? 'var(--text)' : 'var(--text-secondary)' }"
                >
                  {{ cam.name }}
                </span>
                <span
                  class="block mt-0.5 font-mono text-meta uppercase tracking-widest"
                  :style="{ color: 'var(--text-muted)' }"
                >
                  {{ formatId(cam.id) }} · {{ cam.category }}
                </span>
              </span>
              <StatusPill :status="statusOf(cam)" variant="dot" size="sm" />
            </li>

            <li v-if="results.length === 0" class="py-10 text-center list-none">
              <p class="text-sm" :style="{ color: 'var(--text)' }">Tidak ada kamera yang cocok</p>
              <p class="mt-1 text-xs" :style="{ color: 'var(--text-muted)' }">
                Coba kata kunci lain atau periksa ejaannya.
              </p>
            </li>
          </ul>

          <div
            class="px-4 py-2.5 flex items-center gap-4 font-mono text-meta uppercase tracking-widest border-t"
            :style="{ borderColor: 'var(--border)', color: 'var(--text-muted)' }"
          >
            <span>↑↓ pilih</span>
            <span class="inline-flex items-center gap-1">
              <CornerDownLeft :size="11" aria-hidden="true" /> buka
            </span>
            <span>esc tutup</span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.palette-input::placeholder {
  color: var(--text-muted);
}
</style>
