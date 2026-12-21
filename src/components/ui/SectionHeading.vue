<script setup lang="ts">
defineProps<{
  title?: string
  description?: string
}>()
</script>

<template>
  <div class="reveal flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div class="min-w-0">
      <h2 class="text-balance text-2xl font-bold tracking-tight sm:text-[2.1rem] sm:leading-[1.12]">
        <slot name="title">{{ title }}</slot>
      </h2>
      <p
        v-if="description"
        class="mt-2.5 max-w-2xl text-sm leading-relaxed text-text-secondary sm:text-[15px]"
      >
        {{ description }}
      </p>
    </div>
    <div v-if="$slots.aside" class="shrink-0 text-sm text-text-muted">
      <slot name="aside" />
    </div>
  </div>
</template>
