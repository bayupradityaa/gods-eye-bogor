import { ref, computed, watch } from 'vue'
import { CAMERAS } from '@/data/cameras'
import type { Camera, FilterCategory, FilterStatus } from '@/types/camera'
import { useCameraPreferences } from './useCameraPreferences'
import { useCameraStatus } from './useCameraStatus'

const activeCategory = ref<FilterCategory>('all')
const activeStatus = ref<FilterStatus>('all')
const searchQuery = ref('')
const selectedCamera = ref<Camera | null>(null)
const viewerOpen = ref(false)

const INITIAL_LIMIT = 24
const displayLimit = ref(INITIAL_LIMIT)
let urlSyncReady = false

function readUrl() {
  if (typeof window === 'undefined') return
  const params = new URLSearchParams(window.location.search)
  const q = params.get('q')
  const cat = params.get('cat')
  const status = params.get('status')
  if (q) searchQuery.value = q
  if (cat) activeCategory.value = cat as FilterCategory
  if (status === 'online' || status === 'offline') activeStatus.value = status
}

/** Mirror the working filters into the URL so a view can be shared. */
function writeUrl(replace = true) {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  const set = (key: string, value: string | null) => {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  }
  set('q', searchQuery.value || null)
  set('cat', activeCategory.value !== 'all' ? activeCategory.value : null)
  set('status', activeStatus.value !== 'all' ? activeStatus.value : null)

  const next = url.toString()
  if (next === window.location.href) return
  if (replace) window.history.replaceState(window.history.state, '', next)
}

export function useCameras() {
  const { addRecent } = useCameraPreferences()
  const { statusOf } = useCameraStatus()

  const allFiltered = computed(() => {
    const q = searchQuery.value.trim().toLowerCase()
    const status = activeStatus.value
    return CAMERAS.filter((cam) => {
      if (activeCategory.value !== 'all' && cam.category !== activeCategory.value) return false

      if (status !== 'all') {
        const s = statusOf(cam)
        if (status === 'online' && s !== 'online') return false
        if (status === 'offline' && s !== 'offline') return false
      }

      if (q) {
        const matchesName = cam.name.toLowerCase().includes(q)
        const matchesCategory = cam.category.toLowerCase().includes(q)
        const matchesId = String(cam.id).includes(q)
        if (!matchesName && !matchesCategory && !matchesId) return false
      }
      return true
    })
  })

  const filteredCameras = computed(() => allFiltered.value.slice(0, displayLimit.value))
  const totalResults = computed(() => allFiltered.value.length)
  const canLoadMore = computed(() => displayLimit.value < totalResults.value)

  function loadMore() {
    displayLimit.value += INITIAL_LIMIT
  }

  watch([activeCategory, activeStatus, searchQuery], () => {
    displayLimit.value = INITIAL_LIMIT
  })

  watch([activeCategory, activeStatus, searchQuery], () => {
    if (urlSyncReady) writeUrl()
  })

  const categoryCounts = computed(() => {
    const counts: Record<string, number> = { all: CAMERAS.length }
    for (const cat of new Set(CAMERAS.map((c) => c.category))) {
      counts[cat] = CAMERAS.filter((c) => c.category === cat).length
    }
    return counts
  })

  const categoriesPresent = computed(
    () => new Set(CAMERAS.map((c) => c.category)).size,
  )

  const mappedCount = computed(
    () => CAMERAS.filter((c) => c.latitude !== undefined && c.longitude !== undefined).length,
  )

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

  /**
   * Step through the currently filtered list from inside the viewer, so
   * browsing twenty cameras does not mean closing and reopening each one.
   */
  function stepCamera(direction: 1 | -1, list: Camera[]) {
    if (!selectedCamera.value || list.length === 0) return
    const index = list.findIndex((c) => c.id === selectedCamera.value!.id)
    if (index === -1) return
    const next = list[(index + direction + list.length) % list.length]
    if (next) openCamera(next)
  }

  function initFromUrl() {
    if (urlSyncReady || typeof window === 'undefined') return
    urlSyncReady = true

    readUrl()

    const camId = new URLSearchParams(window.location.search).get('cam')
    if (camId) {
      const target = CAMERAS.find((c) => String(c.id) === camId)
      if (target) openCamera(target, false)
    }

    window.addEventListener('popstate', () => {
      const currentCamId = new URLSearchParams(window.location.search).get('cam')
      if (currentCamId) {
        const target = CAMERAS.find((c) => String(c.id) === currentCamId)
        if (target) openCamera(target, false)
      } else {
        closeViewer(false)
      }
    })
  }

  initFromUrl()

  return {
    cameras: CAMERAS,
    allFiltered,
    filteredCameras,
    totalResults,
    canLoadMore,
    loadMore,
    activeCategory,
    activeStatus,
    searchQuery,
    categoryCounts,
    categoriesPresent,
    mappedCount,
    selectedCamera,
    viewerOpen,
    setCategory,
    setStatus,
    setSearch,
    clearFilters,
    openCamera,
    closeViewer,
    stepCamera,
  }
}
