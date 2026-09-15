<script setup lang="ts">
withDefaults(defineProps<{ variant?: 'card' | 'text' | 'frame'; count?: number }>(), {
  variant: 'card',
  count: 1,
})
</script>

<template>
  <div
    v-if="variant === 'frame'"
    class="skeleton w-full aspect-video rounded-md"
    aria-hidden="true"
  />

  <div v-else-if="variant === 'text'" class="space-y-2" aria-hidden="true">
    <div class="skeleton h-3 rounded-sm w-3/4" />
    <div class="skeleton h-3 rounded-sm w-1/2" />
  </div>

  <div
    v-else
    class="rounded-lg border overflow-hidden"
    :style="{ background: 'var(--surface)', borderColor: 'var(--border)' }"
    aria-hidden="true"
  >
    <div class="skeleton w-full aspect-video" />
    <div class="p-4 space-y-3">
      <div class="skeleton h-3.5 rounded-sm w-2/3" />
      <div class="skeleton h-2.5 rounded-sm w-1/3" />
    </div>
  </div>
</template>
