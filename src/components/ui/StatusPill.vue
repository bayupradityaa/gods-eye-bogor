<script setup lang="ts">
import { computed } from 'vue'
import type { CameraStatus } from '@/types/camera'
import { STATUS_LABEL } from '@/lib/utils'

const props = withDefaults(
  defineProps<{
    status: CameraStatus
    /** `dot` is for dense contexts (cards, markers); `pill` adds the label. */
    variant?: 'dot' | 'pill' | 'inline'
    size?: 'sm' | 'md'
  }>(),
  { variant: 'pill', size: 'md' },
)

const tone = computed(() => {
  switch (props.status) {
    case 'online':
      return { fg: 'var(--status-online)', bg: 'var(--status-online-dim)' }
    case 'offline':
      return { fg: 'var(--status-offline)', bg: 'var(--status-offline-dim)' }
    case 'connecting':
      return { fg: 'var(--status-connecting)', bg: 'var(--status-connecting-dim)' }
    case 'error':
      return { fg: 'var(--status-error)', bg: 'var(--status-error-dim)' }
    default:
      return { fg: 'var(--text-muted)', bg: 'var(--status-offline-dim)' }
  }
})

const label = computed(() => STATUS_LABEL[props.status])

/**
 * `unknown` never animates and never reads as live — an unmeasured camera is
 * not a live camera.
 */
const animated = computed(() => props.status === 'online' || props.status === 'connecting')
</script>

<template>
  <span
    v-if="variant === 'dot'"
    class="inline-block rounded-full shrink-0"
    :class="[size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2', animated && 'animate-pulse-live']"
    :style="{ background: tone.fg }"
    role="img"
    :aria-label="label"
  />

  <span
    v-else-if="variant === 'inline'"
    class="inline-flex items-center gap-2 shrink-0 font-mono uppercase"
    :class="size === 'sm' ? 'text-meta' : 'text-2xs'"
    :style="{ color: tone.fg }"
  >
    <span
      class="rounded-full w-1.5 h-1.5"
      :class="animated && 'animate-pulse-live'"
      :style="{ background: tone.fg }"
    />
    {{ label }}
  </span>

  <span
    v-else
    class="inline-flex items-center gap-1.5 rounded-full border font-mono uppercase tracking-wider shrink-0"
    :class="size === 'sm' ? 'text-meta px-1.5 py-0.5' : 'text-2xs px-2 py-1'"
    :style="{ color: tone.fg, background: tone.bg, borderColor: tone.bg }"
  >
    <span
      class="rounded-full w-1.5 h-1.5"
      :class="animated && 'animate-pulse-live'"
      :style="{ background: tone.fg }"
    />
    {{ label }}
  </span>
</template>
