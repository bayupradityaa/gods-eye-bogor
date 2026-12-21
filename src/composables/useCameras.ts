import { ref, computed, watch } from 'vue'
import { CAMERAS } from '@/data/cameras'
import type { Camera, FilterArea, FilterCategory, FilterStatus } from '@/types/camera'
import { CATEGORIES } from '@/lib/utils'
import { useCameraPreferences } from './useCameraPreferences'
import { useCameraStatus } from './useCameraStatus'

const INITIAL_LIMIT = 24
const VALID_CATEGORIES = new Set<string>(CATEGORIES.map((c) => c.value))
const AREA_PARAM: Record<Camera['area'], string> = {
  'Kota Bogor': 'kota',
  'Kabupaten Bogor': 'kabupaten',
}
const AREA_FROM_PARAM: Record<string, FilterArea> = {
  kota: 'Kota Bogor',
  kabupaten: 'Kabupaten Bogor',
}
let urlSyncReady = false

const activeArea = ref<FilterArea>('all')
const activeCategory = ref<FilterCategory>('all')
const activeStatus = ref<FilterStatus>('all')
const searchQuery = ref('')
const selectedCamera = ref<Camera | null>(null)
const viewerOpen = ref(false)
const displayLimit = ref(INITIAL_LIMIT)

const { statusOf } = useCameraStatus()
const { addRecent } = useCameraPreferences()

/* One set of derived values and watchers for the whole app, not one per
   component that calls useCameras(). */
const allFiltered = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  const status = activeStatus.value

  return CAMERAS.filter((cam) => {
    if (activeArea.value !== 'all' && cam.area !== activeArea.value) return false
    if (activeCategory.value !== 'all' && cam.category !== activeCategory.value) return false
    if (status !== 'all' && statusOf(cam) !== status) return false
    if (!q) return true
    return (
      cam.name.toLowerCase().includes(q) ||
      cam.category.toLowerCase().includes(q) ||
      String(cam.id).includes(q)
    )
  })
})

const filteredCameras = computed(() => allFiltered.value.slice(0, displayLimit.value))
const totalResults = computed(() => allFiltered.value.length)
const canLoadMore = computed(() => displayLimit.value < totalResults.value)

const categoryCounts = computed(() => {
  const counts: Record<string, number> = { all: CAMERAS.length }
  for (const cam of CAMERAS) counts[cam.category] = (counts[cam.category] ?? 0) + 1
  return counts
})

const areaCounts = computed(() => {
  const counts: Record<string, number> = { all: CAMERAS.length }
  for (const cam of CAMERAS) counts[cam.area] = (counts[cam.area] ?? 0) + 1
  return counts
})

const mappedCount = computed(
  () => CAMERAS.filter((c) => c.latitude !== undefined && c.longitude !== undefined).length,
)

function readUrlFilters() {
  const params = new URLSearchParams(window.location.search)
  const q = params.get('q') ?? ''
  const cat = params.get('cat')
  const status = params.get('status')
  const area = params.get('area') ?? ''

  searchQuery.value = q
  activeArea.value = AREA_FROM_PARAM[area] ?? 'all'
  activeCategory.value = cat && VALID_CATEGORIES.has(cat) ? (cat as FilterCategory) : 'all'
  activeStatus.value = status === 'online' || status === 'offline' ? status : 'all'
}

function writeUrl() {
  const url = new URL(window.location.href)

  const set = (key: string, value: string | null) => {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  }
  set('q', searchQuery.value.trim() || null)
  set('area', activeArea.value !== 'all' ? AREA_PARAM[activeArea.value] : null)
  set('cat', activeCategory.value !== 'all' ? activeCategory.value : null)
  set('status', activeStatus.value !== 'all' ? activeStatus.value : null)

  // Keep the existing `cam` parameter managed by openCamera/closeViewer.
  const next = url.toString()
  if (next !== window.location.href) window.history.replaceState(window.history.state, '', next)
}

function setArea(area: FilterArea) {
  activeArea.value = area
}

function setCategory(cat: FilterCategory) {
  activeCategory.value = cat
}

function setStatus(status: FilterStatus) {
  activeStatus.value = status
}

function setSearch(q: string) {
  searchQuery.value = q
}

function clearFilters() {
  searchQuery.value = ''
  activeArea.value = 'all'
  activeCategory.value = 'all'
  activeStatus.value = 'all'
}

function openCamera(camera: Camera, pushState = true) {
  addRecent(camera.id)
  selectedCamera.value = camera
  viewerOpen.value = true

  if (pushState) {
    const url = new URL(window.location.href)
    url.searchParams.set('cam', String(camera.id))
    window.history.pushState({ camId: camera.id }, '', url.toString())
  }
}

function closeViewer(pushState = true) {
  viewerOpen.value = false
  selectedCamera.value = null

  if (pushState) {
    const url = new URL(window.location.href)
    url.searchParams.delete('cam')
    window.history.pushState({ camId: null }, '', url.toString())
  }
}

/** Step through the active result list without closing the viewer. */
function stepCamera(direction: 1 | -1, list: Camera[]) {
  if (!selectedCamera.value || list.length === 0) return
  const index = list.findIndex((c) => c.id === selectedCamera.value!.id)
  if (index === -1) return
  const next = list[(index + direction + list.length) % list.length]
  if (next) openCamera(next)
}

function syncCameraFromUrl() {
  const camId = new URLSearchParams(window.location.search).get('cam')
  const target = camId ? CAMERAS.find((c) => String(c.id) === camId) : undefined
  if (target) openCamera(target, false)
  else closeViewer(false)
}

watch([activeArea, activeCategory, activeStatus, searchQuery], () => {
  displayLimit.value = INITIAL_LIMIT
  if (urlSyncReady) writeUrl()
})

if (typeof window !== 'undefined') {
  urlSyncReady = true
  readUrlFilters()
  syncCameraFromUrl()
  window.addEventListener('popstate', () => {
    readUrlFilters()
    syncCameraFromUrl()
  })
}

function loadMore() {
  displayLimit.value += INITIAL_LIMIT
}

export function useCameras() {
  return {
    cameras: CAMERAS,
    allFiltered,
    filteredCameras,
    totalResults,
    canLoadMore,
    loadMore,
    activeArea,
    activeCategory,
    activeStatus,
    searchQuery,
    categoryCounts,
    areaCounts,
    mappedCount,
    selectedCamera,
    viewerOpen,
    setArea,
    setCategory,
    setStatus,
    setSearch,
    clearFilters,
    openCamera,
    closeViewer,
    stepCamera,
  }
}
