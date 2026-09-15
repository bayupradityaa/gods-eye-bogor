<script setup lang="ts">
import { ref } from 'vue'
import { Search, X } from '@lucide/vue'

defineProps<{ query: string }>()

const emit = defineEmits<{
  'update:query': [q: string]
  'open-palette': []
}>()

const inputRef = ref<HTMLInputElement | null>(null)

function onKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
    e.preventDefault()
    emit('open-palette')
  }
}
</script>

<template>
  <div class="relative group w-full lg:max-w-2xl">
    <label for="camera-search" class="sr-only">Cari kamera berdasarkan nama, kategori, atau nomor</label>
    <Search
      :size="17"
      class="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
      :style="{ color: 'var(--text-muted)' }"
      aria-hidden="true"
    />
    <input
      id="camera-search"
      ref="inputRef"
      :value="query"
      type="search"
      enterkeyhint="search"
      placeholder="Cari nama jalan, kategori, atau nomor kamera…"
      class="search-input w-full h-13 pl-11 pr-24 rounded-lg text-sm"
      @input="emit('update:query', ($event.target as HTMLInputElement).value)"
      @keydown="onKeydown"
    />
    <div class="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
      <button
        v-if="query"
        type="button"
        class="grid place-items-center w-6 h-6 rounded-full"
        :style="{ background: 'var(--surface-muted)', color: 'var(--text-secondary)' }"
        aria-label="Hapus pencarian"
        @click="emit('update:query', '')"
      >
        <X :size="13" />
      </button>
      <kbd class="search-kbd hidden sm:inline-flex items-center font-mono text-meta">⌘K</kbd>
    </div>
  </div>
</template>

<style scoped>
.search-input {
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text);
  transition:
    border-color 200ms var(--ease-out),
    box-shadow 200ms var(--ease-out);
  appearance: none;
}
.search-input::-webkit-search-cancel-button {
  display: none;
}
.search-input:hover {
  border-color: var(--border-hover);
}
.search-input:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-dim);
}

.search-kbd {
  height: 22px;
  padding-inline: 0.4rem;
  border-radius: var(--radius-sm);
  background: var(--surface-muted);
  border: 1px solid var(--border);
  color: var(--text-muted);
}
</style>
