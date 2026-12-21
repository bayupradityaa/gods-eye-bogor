import { ref, watch, type Ref } from 'vue'
import type { WeatherData, BMKGResponse, BMKGCuaca } from '@/types/weather'

const CACHE_TTL_MS = 3 * 60 * 60 * 1000
const cache = new Map<string, { data: WeatherData; timestamp: number }>()
const inflight = new Map<string, Promise<WeatherData>>()

function readCache(adm4: string): WeatherData | null {
  const memory = cache.get(adm4)
  if (memory && Date.now() - memory.timestamp < CACHE_TTL_MS) return memory.data

  try {
    const raw = localStorage.getItem(`weather-cache:${adm4}`)
    if (!raw) return null
    const stored = JSON.parse(raw) as { data: WeatherData; timestamp: number }
    if (Date.now() - stored.timestamp >= CACHE_TTL_MS) {
      localStorage.removeItem(`weather-cache:${adm4}`)
      return null
    }
    cache.set(adm4, stored)
    return stored.data
  } catch {
    return null
  }
}

function writeCache(adm4: string, data: WeatherData) {
  const entry = { data, timestamp: Date.now() }
  cache.set(adm4, entry)
  try {
    localStorage.setItem(`weather-cache:${adm4}`, JSON.stringify(entry))
  } catch {
    // Storage unavailable; the in-memory cache still avoids refetching.
  }
}

/** BMKG returns UTC timestamps as "YYYY-MM-DD HH:mm:ss" without a zone. */
function utcMs(value: string): number {
  return Date.parse(`${value.replace(' ', 'T')}Z`)
}

function normalize(raw: BMKGResponse): WeatherData {
  const first = raw.data?.[0]
  if (!first?.cuaca?.length) throw new Error('Format respons BMKG tidak dikenali')

  const items = first.cuaca.flat()
  if (items.length === 0) throw new Error('Prakiraan BMKG kosong')

  items.sort((a: BMKGCuaca, b: BMKGCuaca) => utcMs(a.utc_datetime) - utcMs(b.utc_datetime))

  // Closest slot that is not more than three hours old.
  const cutoff = Date.now() - 3 * 60 * 60 * 1000
  const current = items.find((item) => utcMs(item.utc_datetime) > cutoff) ?? items[0]

  return {
    temperature: current.t,
    weatherCode: current.weather,
    weatherDescription: current.weather_desc,
    humidity: current.hu,
    windSpeed: current.ws,
    updatedAt: current.local_datetime || current.utc_datetime,
  }
}

async function fetchWeatherData(adm4: string): Promise<WeatherData> {
  const cached = readCache(adm4)
  if (cached) return cached

  const pending = inflight.get(adm4)
  if (pending) return pending

  // BMKG moved the public forecast API; the old api. subdomain now 301s here.
  const request = fetch(`https://www.bmkg.go.id/publik/cuaca/${adm4}`)
    .then(async (res) => {
      if (!res.ok) throw new Error(`BMKG ${res.status}`)
      const data = normalize((await res.json()) as BMKGResponse)
      writeCache(adm4, data)
      return data
    })
    .finally(() => inflight.delete(adm4))

  inflight.set(adm4, request)
  return request
}

/**
 * Per-component forecast state. Two cameras on screen at once (hero and
 * viewer) each keep their own reading, backed by a shared cache by `adm4`.
 */
export function useWeather(getAdm4: () => string | undefined) {
  const weather: Ref<WeatherData | null> = ref(null)
  const loading = ref(false)
  const error = ref(false)
  let requestId = 0

  watch(
    getAdm4,
    async (adm4) => {
      const id = ++requestId
      weather.value = null
      error.value = false

      if (!adm4) {
        loading.value = false
        return
      }

      loading.value = true
      try {
        const data = await fetchWeatherData(adm4)
        if (id === requestId) weather.value = data
      } catch {
        if (id === requestId) error.value = true
      } finally {
        if (id === requestId) loading.value = false
      }
    },
    { immediate: true },
  )

  return { weather, loading, error }
}
