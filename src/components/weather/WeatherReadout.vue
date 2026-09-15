<script setup lang="ts">
import { computed, watch, type Component } from 'vue'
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

const { weather, loading, error, fetchWeather } = useWeather()

/**
 * Explicit map instead of `import * as` — the wildcard form pulls the whole
 * Lucide icon set into the bundle.
 */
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

watch(
  () => props.camera?.id,
  () => fetchWeather(props.camera?.weatherLocation?.adm4),
  { immediate: true },
)

/**
 * Weather is only ever shown for cameras whose record carries a BMKG adm4
 * code (4 of 85 today). For the rest there is no honest value to display.
 */
const available = computed(() => Boolean(props.camera?.weatherLocation?.adm4))

const IconComponent = computed<Component>(() => {
  if (!weather.value) return CloudSun
  const name = getWeatherIconComponent(
    weather.value.weatherCode,
    isNightTime(weather.value.updatedAt),
  )
  return ICONS[name] ?? Sun
})

const area = computed(() => {
  const w = props.camera?.weatherLocation
  if (!w) return null
  return w.village ? `${w.village}, ${w.district}` : w.district
})

function formatSlot(value: string | undefined): string | null {
  if (!value) return null
  const timePart = value.includes(' ') ? value.split(' ')[1] : null
  if (timePart) return `${timePart.slice(0, 5)} WIB`
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} WIB`
}

const updated = computed(() => formatSlot(weather.value?.updatedAt))
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-2xs">
    <template v-if="!available">
      <span :style="{ color: 'var(--text-muted)' }">
        Prakiraan cuaca tidak tersedia untuk lokasi kamera ini
      </span>
    </template>

    <template v-else-if="loading && !weather">
      <span :style="{ color: 'var(--text-muted)' }">Memuat prakiraan BMKG…</span>
    </template>

    <template v-else-if="error && !weather">
      <span :style="{ color: 'var(--status-error)' }">Prakiraan BMKG gagal dimuat</span>
    </template>

    <template v-else-if="weather">
      <span class="inline-flex items-center gap-1.5">
        <component
          :is="IconComponent"
          :size="13"
          aria-hidden="true"
          :style="{ color: 'var(--accent)' }"
        />
        <span class="font-semibold tabular-nums" :style="{ color: 'var(--text)' }">
          {{ weather.temperature }}°C
        </span>
      </span>
      <span :style="{ color: 'var(--text-secondary)' }">{{ weather.weatherDescription }}</span>
      <span :style="{ color: 'var(--text-muted)' }">Kelembapan {{ weather.humidity }}%</span>
      <span :style="{ color: 'var(--text-muted)' }">Angin {{ weather.windSpeed }} km/j</span>
      <span v-if="area" :style="{ color: 'var(--text-muted)' }">{{ area }}</span>
      <span v-if="updated" :style="{ color: 'var(--text-muted)' }">Slot {{ updated }}</span>
    </template>
  </div>
</template>
