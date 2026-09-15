<script setup lang="ts">
withDefaults(
  defineProps<{
    eyebrow?: string
    title: string
    description?: string
    /** Renders the title as the page h1 — use once, on the primary section. */
    level?: 'h1' | 'h2'
    align?: 'left' | 'between'
  }>(),
  { level: 'h2', align: 'left' },
)
</script>

<template>
  <div
    v-reveal
    class="flex gap-6"
    :class="align === 'between' ? 'flex-col sm:flex-row sm:items-end sm:justify-between' : 'flex-col'"
  >
    <div class="min-w-0">
      <p v-if="eyebrow" class="eyebrow mb-3 flex items-center gap-2.5">
        <span class="inline-block w-6 h-px" :style="{ background: 'var(--accent)' }" />
        {{ eyebrow }}
      </p>
      <component
        :is="level"
        class="font-semibold tracking-tight text-balance"
        :class="level === 'h1' ? 'text-h1' : 'text-h2'"
      >
        {{ title }}
      </component>
      <p
        v-if="description"
        class="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed"
        :style="{ color: 'var(--text-secondary)' }"
      >
        {{ description }}
      </p>
    </div>
    <div v-if="$slots.aside" class="shrink-0">
      <slot name="aside" />
    </div>
  </div>
</template>
