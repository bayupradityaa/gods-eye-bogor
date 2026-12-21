import { ref, computed } from 'vue'
import { CAMERAS } from '@/data/cameras'
import type { Camera } from '@/types/camera'

const FAVORITES_KEY = 'bogor-live-favorites'
const RECENT_KEY = 'bogor-live-recent'
const MAX_RECENT = 5

function loadIds(key: string): number[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((id): id is number => typeof id === 'number') : []
  } catch {
    return []
  }
}

function saveIds(key: string, ids: number[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    // Storage can be blocked or full; the in-memory list still works.
  }
}

const favorites = ref<number[]>(loadIds(FAVORITES_KEY))
const recentIds = ref<number[]>(loadIds(RECENT_KEY))

function camerasFor(ids: number[]): Camera[] {
  return ids
    .map((id) => CAMERAS.find((c) => c.id === id))
    .filter((c): c is Camera => c !== undefined)
}

export function useCameraPreferences() {
  function isFavorite(id: number): boolean {
    return favorites.value.includes(id)
  }

  function toggleFavorite(id: number) {
    favorites.value = isFavorite(id)
      ? favorites.value.filter((fid) => fid !== id)
      : [...favorites.value, id]
    saveIds(FAVORITES_KEY, favorites.value)
  }

  function addRecent(id: number) {
    recentIds.value = [id, ...recentIds.value.filter((rid) => rid !== id)].slice(0, MAX_RECENT)
    saveIds(RECENT_KEY, recentIds.value)
  }

  const favoriteCameraList = computed(() => camerasFor(favorites.value))
  const recentCameraList = computed(() => camerasFor(recentIds.value))
  const hasPreferences = computed(() => favorites.value.length > 0 || recentIds.value.length > 0)

  return {
    isFavorite,
    toggleFavorite,
    addRecent,
    favoriteCameraList,
    recentCameraList,
    hasPreferences,
  }
}
