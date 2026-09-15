import { ref, computed, shallowRef } from 'vue'
import type { Map as LeafletMap } from 'leaflet'
import type { Camera } from '@/types/camera'
import { useCameras } from '@/composables/useCameras'
import { hasCoords } from '@/lib/utils'

export const BOGOR_CENTER: [number, number] = [-6.5971, 106.7932]
export const BOGOR_ZOOM = 13

const selectedMapCamera = ref<Camera | null>(null)
const mapInstance = shallowRef<LeafletMap | null>(null)

export function useCameraMap() {
  const { allFiltered, openCamera } = useCameras()

  /** Only cameras whose records actually carry coordinates can be mapped. */
  const mapCameras = computed(() => allFiltered.value.filter(hasCoords))

  const mappedTotal = computed(() => {
    return useCameras().cameras.filter(hasCoords).length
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

  function viewCameraInModal(camera: Camera) {
    openCamera(camera)
  }

  /**
   * Fits the map to every mappable camera. The previous implementation
   * dereferenced `window.L`, which is never assigned anywhere, so the button
   * silently did nothing.
   */
  function resetMapBounds() {
    const map = mapInstance.value
    if (!map) return

    const points = useCameras().cameras.filter(hasCoords)
    if (points.length === 0) {
      map.setView(BOGOR_CENTER, BOGOR_ZOOM, { animate: true })
      return
    }

    const latLngs = points.map((c) => [c.latitude, c.longitude] as [number, number])
    const south = Math.min(...latLngs.map((p) => p[0]))
    const north = Math.max(...latLngs.map((p) => p[0]))
    const west = Math.min(...latLngs.map((p) => p[1]))
    const east = Math.max(...latLngs.map((p) => p[1]))

    map.fitBounds(
      [
        [south, west],
        [north, east],
      ],
      { padding: [60, 60], animate: true },
    )
  }

  return {
    mapInstance,
    selectedMapCamera,
    mapCameras,
    mappedTotal,
    selectMapCamera,
    viewCameraInModal,
    resetMapBounds,
  }
}
