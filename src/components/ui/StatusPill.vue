<script setup lang="ts">
import { computed } from 'vue'
import type { CameraStatus } from '@/types/camera'
import { STATUS_LABEL } from '@/lib/utils'

const props = withDefaults(
  defineProps<{
    status: CameraStatus
    /** `dot` is for dense contexts (lists, map markers, switchers). */
    variant?: 'pill' | 'dot'
    size?: 'sm' | 'md'
    /** Overlay on a dark video/still frame: fixed light-on-dark colours in both themes. */
    onMedia?: boolean
  }>(),
  { variant: 'pill', size: 'sm', onMedia: false },
)

const TONE: Record<CameraStatus, string> = {
  online: 'text-online',
  offline: 'text-offline',
  connecting: 'text-connecting',
  error: 'text-error',
  unknown: 'text-text-muted',
}

const SOFT_BG: Record<CameraStatus, string> = {
  online: 'bg-online-soft',
  offline: 'bg-offline-soft',
  connecting: 'bg-connecting-soft',
  error: 'bg-error-soft',
  unknown: 'bg-offline-soft',
}

/** Fixed bright dot colours for use over dark media in either theme. */
const MEDIA_DOT: Record<CameraStatus, string> = {
  online: 'bg-[#45d68e]',
  offline: 'bg-[#9aa5b5]',
  connecting: 'bg-[#58b6e0]',
  error: 'bg-[#f06a6e]',
  unknown: 'bg-[#c4cbd6]',
}

const tone = computed(() => TONE[props.status])
const bg = computed(() => SOFT_BG[props.status])
const label = computed(() => STATUS_LABEL[props.status])
</script>

<template>
  <span
    v-if="variant === 'dot'"
    class="inline-block shrink-0 rounded-full bg-current"
    :class="[tone, size === 'sm' ? 'size-2' : 'size-2.5']"
    role="img"
    :aria-label="label"
  />

  <span
    v-else-if="onMedia"
    class="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm"
  >
    <span class="size-1.5 rounded-full" :class="MEDIA_DOT[status]" aria-hidden="true" />
    {{ label }}
  </span>

  <span
    v-else
    class="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium"
    :class="[tone, bg, size === 'md' && 'px-2.5 py-1']"
  >
    <span class="size-1.5 rounded-full bg-current" aria-hidden="true" />
    {{ label }}
  </span>
</template>
