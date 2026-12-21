import { ref, computed, shallowRef, watch } from 'vue'
import type { Map as LeafletMap } from 'leaflet'
import type { Camera } from '@/types/camera'
import { useCameras } from '@/composables/useCameras'
import { hasCoords } from '@/lib/utils'

export const BOGOR_CENTER: [number, number] = [-6.5971, 106.7932]
export const BOGOR_ZOOM = 13

const selectedMapCamera = ref<Camera | null>(null)
const mapInstance = shallowRef<LeafletMap | null>(null)

const { allFiltered, cameras } = useCameras()

/** Only cameras whose records carry coordinates can be mapped. */
const mapCameras = computed(() => allFiltered.value.filter(hasCoords))

// A filter change must not leave a preview open for a camera no longer on the map.
watch(mapCameras, (list) => {
  if (selectedMapCamera.value && !list.some((c) => c.id === selectedMapCamera.value!.id)) {
    selectedMapCamera.value = null
  }
})

function selectMapCamera(camera: Camera | null) {
  selectedMapCamera.value = camera
  if (camera && hasCoords(camera) && mapInstance.value) {
    mapInstance.value.setView([camera.latitude, camera.longitude], 15, {
      animate: true,
      duration: 0.8,
    })
  }
}

function resetMapBounds() {
  const map = mapInstance.value
  if (!map) return

  const points = cameras.filter(hasCoords)
  if (points.length === 0) {
    map.setView(BOGOR_CENTER, BOGOR_ZOOM, { animate: true })
    return
  }

  const bounds = points.map((c) => [c.latitude, c.longitude] as [number, number])
  map.fitBounds(
    [
      [Math.min(...bounds.map((p) => p[0])), Math.min(...bounds.map((p) => p[1]))],
      [Math.max(...bounds.map((p) => p[0])), Math.max(...bounds.map((p) => p[1]))],
    ],
    { padding: [60, 60], animate: true },
  )
}

export function useCameraMap() {
  return {
    mapInstance,
    selectedMapCamera,
    mapCameras,
    selectMapCamera,
    resetMapBounds,
  }
}
