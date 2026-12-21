<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div class="min-w-0">
      <h2 class="text-2xl font-bold tracking-tight sm:text-3xl">{{ title }}</h2>
      <p v-if="description" class="mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary sm:text-[15px]">
        {{ description }}
      </p>
    </div>
    <div v-if="$slots.aside" class="shrink-0 text-sm text-text-muted">
      <slot name="aside" />
    </div>
  </div>
</template>
