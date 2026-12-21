<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
  Sun,
  Moon,
  CloudSun,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudFog,
  CloudMoon,
} from '@lucide/vue'
import { useWeather } from '@/composables/useWeather'
import { getWeatherIconComponent, isNightTime, type WeatherIconName } from '@/lib/weather'
import type { Camera } from '@/types/camera'

const props = defineProps<{ camera: Camera | null }>()

const adm4 = computed(() => props.camera?.weatherLocation?.adm4)
const { weather, loading, error } = useWeather(() => adm4.value)

/** Explicit map instead of a wildcard import so Lucide stays tree-shaken. */
const ICONS: Record<WeatherIconName, Component> = {
  Sun,
  Moon,
  CloudSun,
  CloudMoon,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudFog,
}

const IconComponent = computed<Component>(() => {
  if (!weather.value) return CloudSun
  return (
    ICONS[getWeatherIconComponent(weather.value.weatherCode, isNightTime(weather.value.updatedAt))] ??
    Sun
  )
})

function formatSlot(value: string | undefined): string | null {
  if (!value) return null
  const time = value.includes(' ') ? value.split(' ')[1] : null
  if (time) return `${time.slice(0, 5)} WIB`
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')} WIB`
}

const updated = computed(() => formatSlot(weather.value?.updatedAt))
</script>

<template>
  <!-- Weather only exists for cameras whose record carries a BMKG adm4 code. -->
  <div v-if="adm4" class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
    <span v-if="loading && !weather" class="text-text-muted">Memuat cuaca…</span>
    <span v-else-if="error && !weather" class="text-text-muted">Cuaca sedang tidak tersedia</span>
    <template v-else-if="weather">
      <span class="inline-flex items-center gap-1.5">
        <component :is="IconComponent" :size="15" class="text-text-secondary" aria-hidden="true" />
        <span class="font-semibold tabular-nums text-text">{{ weather.temperature }}°C</span>
        <span class="text-text-secondary">{{ weather.weatherDescription }}</span>
      </span>
      <span class="text-text-muted">Kelembapan {{ weather.humidity }}%</span>
      <span class="text-text-muted">Angin {{ weather.windSpeed }} km/j</span>
      <span v-if="updated" class="text-text-muted">{{ updated }}</span>
    </template>
  </div>
</template>
