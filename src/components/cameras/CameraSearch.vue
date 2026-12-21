<script setup lang="ts">
import { ref } from 'vue'
import { Search, X } from '@lucide/vue'

defineProps<{ query: string }>()

const emit = defineEmits<{
  'update:query': [q: string]
}>()

const inputRef = ref<HTMLInputElement | null>(null)
const shortcut = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K'

defineExpose({ focus: () => inputRef.value?.focus() })
</script>

<template>
  <div class="relative w-full lg:max-w-xl">
    <label for="camera-search" class="sr-only">
      Cari kamera berdasarkan nama, kategori, atau nomor
    </label>
    <Search
      :size="17"
      class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
      aria-hidden="true"
    />
    <input
      id="camera-search"
      ref="inputRef"
      :value="query"
      type="search"
      enterkeyhint="search"
      placeholder="Cari nama jalan, kategori, atau nomor kamera…"
      class="field h-11 pl-10 pr-24"
      @input="emit('update:query', ($event.target as HTMLInputElement).value)"
    />
    <div class="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
      <button
        v-if="query"
        type="button"
        class="grid size-7 place-items-center rounded-full bg-surface-muted text-text-secondary transition-colors hover:text-text"
        aria-label="Hapus pencarian"
        @click="emit('update:query', '')"
      >
        <X :size="14" />
      </button>
      <kbd
        class="hidden rounded border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-text-muted sm:inline-block"
      >
        {{ shortcut }}
      </kbd>
    </div>
  </div>
</template>
