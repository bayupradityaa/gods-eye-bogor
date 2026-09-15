<script setup lang="ts">
withDefaults(defineProps<{ label?: string }>(), { label: '' })
</script>

<template>
  <div class="w-full flex items-stretch" role="presentation" :aria-hidden="!label">
    <span class="shrink-0" :style="{ width: '64px', height: '1px', background: 'var(--accent)' }" />
    <span class="flex-1" :style="{ height: '1px', background: 'var(--border)' }" />
    <span v-if="label" class="eyebrow pl-4 -mt-2 shrink-0">{{ label }}</span>
  </div>
</template>
