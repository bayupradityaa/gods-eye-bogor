<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import type { Camera } from '@/types/camera'
import { CAMERAS } from '@/data/cameras'
import { cameraName, formatId } from '@/lib/utils'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { lockScroll, unlockScroll } from '@/lib/scroll'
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
let holdsLock = false

const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  const pool = q
    ? CAMERAS.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          String(c.id).includes(q),
      )
    : CAMERAS
  return pool.slice(0, q ? 12 : 8)
})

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
    // Modal combobox: keep focus on the input.
    e.preventDefault()
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-100 ease-in"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-[1000] flex items-start justify-center bg-black/65 px-4 pt-[12vh] backdrop-blur-sm"
        @click="emit('close')"
      >
        <div
          ref="dialogRef"
          class="card w-full max-w-lg overflow-hidden shadow-lg"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          @click.stop
        >
          <h2 :id="titleId" class="sr-only">Cari kamera</h2>

          <div class="border-b border-border">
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
              class="h-14 w-full bg-transparent px-4 text-[15px] text-text outline-none"
              @keydown="onKeydown"
            />
          </div>

          <ul :id="listId" role="listbox" class="m-0 max-h-80 list-none overflow-y-auto p-2">
            <li
              v-for="(cam, i) in results"
              :id="`palette-opt-${cam.id}`"
              :key="cam.id"
              role="option"
              :aria-selected="i === selectedIndex"
              :data-active="i === selectedIndex"
              class="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5"
              :class="i === selectedIndex && 'bg-surface-muted'"
              @click="emit('select', cam)"
              @mousemove="selectedIndex = i"
            >
              <span class="min-w-0 flex-1">
                <span
                  class="block truncate text-sm"
                  :class="i === selectedIndex ? 'text-text' : 'text-text-secondary'"
                >
                  {{ cameraName(cam.name) }}
                </span>
                <span class="mt-0.5 block truncate text-xs text-text-muted">
                  {{ formatId(cam.id) }} · {{ cam.category }} · {{ cam.area }}
                </span>
              </span>
              <StatusPill :status="statusOf(cam)" variant="dot" size="sm" />
            </li>

            <li v-if="results.length === 0" class="list-none py-10 text-center">
              <p class="text-sm text-text">Tidak ada kamera yang cocok</p>
              <p class="mt-1 text-xs text-text-muted">Coba kata kunci lain atau periksa ejaannya.</p>
            </li>
          </ul>

          <div
            class="flex items-center gap-4 border-t border-border px-4 py-2.5 text-xs text-text-muted"
          >
            <span>↑↓ pilih</span>
            <span>Enter buka</span>
            <span>Esc tutup</span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
