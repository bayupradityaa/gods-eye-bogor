<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import Supercluster from 'supercluster'
import { useCameraMap, BOGOR_CENTER, BOGOR_ZOOM } from '@/composables/useCameraMap'
import { useTheme } from '@/composables/useTheme'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { cameraName, formatId, hasCoords, STATUS_LABEL } from '@/lib/utils'
import type { Camera } from '@/types/camera'

const props = defineProps<{ cameras: Camera[] }>()

const mapContainer = ref<HTMLElement | null>(null)
const { mapInstance, selectedMapCamera, selectMapCamera } = useCameraMap()
const { theme } = useTheme()
const { statusOf, results } = useCameraStatus()

const TILE_URLS = {
  light:
    'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
  dark: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
}

const COORD_SPREAD = 0.00032

const ATTRIBUTION =
  'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a> &mdash; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'

let cluster: Supercluster | null = null
const markersLayer = L.layerGroup()
let tileLayer: L.TileLayer | null = null

function markerHtml(cam: Camera, isSelected: boolean) {
  const isOffline = statusOf(cam) !== 'online'
  return `
    <div class="pb-marker${isSelected ? ' is-selected' : ''}${isOffline ? ' is-offline' : ''}">
      <span class="pb-marker__ring"></span>
      <span class="pb-marker__core"></span>
    </div>
  `
}

function updateClusters() {
  const map = mapInstance.value
  if (!map || !cluster) return

  const bounds = map.getBounds()
  const zoom = map.getZoom()
  const bbox: [number, number, number, number] = [
    bounds.getWest(),
    bounds.getSouth(),
    bounds.getEast(),
    bounds.getNorth(),
  ]

  const clusters = cluster.getClusters(bbox, zoom)
  markersLayer.clearLayers()

  for (const feature of clusters) {
    const [lng, lat] = feature.geometry.coordinates
    const isCluster = feature.properties?.cluster

    if (isCluster) {
      const count = feature.properties.point_count
      const icon = L.divIcon({
        html: `<div class="pb-cluster"><span>${count}</span></div>`,
        className: 'pb-icon',
        iconSize: [40, 40],
      })
      const marker = L.marker([lat, lng], {
        icon,
        keyboard: true,
        title: `Kelompok ${count} kamera`,
        alt: `Kelompok ${count} kamera`,
      })
      marker.on('click', () => {
        const expansionZoom = cluster!.getClusterExpansionZoom(feature.properties.cluster_id)
        map.setView([lat, lng], expansionZoom, { animate: true })
      })
      markersLayer.addLayer(marker)
      continue
    }

    const cam = feature.properties as Camera
    const label = `${cameraName(cam.name)} (${formatId(cam.id)}) — ${STATUS_LABEL[statusOf(cam)]}`
    const icon = L.divIcon({
      html: markerHtml(cam, selectedMapCamera.value?.id === cam.id),
      className: 'pb-icon',
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    })

    const marker = L.marker([lat, lng], {
      icon,
      keyboard: true,
      title: label,
      alt: label,
    })
    marker.on('click', () => selectMapCamera(cam))
    markersLayer.addLayer(marker)
  }
}

let clusterRefresh: ReturnType<typeof setTimeout> | null = null
function scheduleClusterRefresh() {
  if (clusterRefresh) return
  clusterRefresh = setTimeout(() => {
    clusterRefresh = null
    updateClusters()
  }, 200)
}

function loadData(cams: Camera[]) {
  if (!cluster || !mapInstance.value) return

  // Several cameras can share one intersection's source coordinates. Spread
  // them slightly for display only so each marker stays clickable; the
  // coordinates stored on the camera (shown in the viewer) stay exact.
  type MappedCamera = Camera & { latitude: number; longitude: number }
  const groups = new Map<string, MappedCamera[]>()
  for (const cam of cams.filter(hasCoords)) {
    const key = `${cam.latitude},${cam.longitude}`
    const group = groups.get(key)
    if (group) group.push(cam)
    else groups.set(key, [cam])
  }

  const points: Parameters<Supercluster['load']>[0] = []
  const latLngs: [number, number][] = []
  for (const group of groups.values()) {
    group.forEach((cam, i) => {
      let latitude = cam.latitude
      let longitude = cam.longitude
      if (group.length > 1) {
        const angle = (2 * Math.PI * i) / group.length
        latitude += Math.sin(angle) * COORD_SPREAD
        longitude += Math.cos(angle) * COORD_SPREAD
      }
      points.push({
        type: 'Feature' as const,
        properties: cam,
        geometry: { type: 'Point' as const, coordinates: [longitude, latitude] },
      })
      latLngs.push([latitude, longitude])
    })
  }

  cluster.load(points)
  if (latLngs.length > 0) {
    // Keep every visible camera in frame when the map loads or filters change.
    mapInstance.value.fitBounds(L.latLngBounds(latLngs), {
      padding: [36, 36],
      maxZoom: 14,
      animate: false,
    })
  }
  updateClusters()
}

function initMap() {
  if (!mapContainer.value) return

  const bogorBounds = L.latLngBounds([-6.78, 106.6], [-6.42, 107.0])

  const map = L.map(mapContainer.value, {
    zoomControl: false,
    attributionControl: true,
    maxBounds: bogorBounds,
    maxBoundsViscosity: 0.8,
    minZoom: 10,
    maxZoom: 18,
    zoomSnap: 0.5,
  }).setView(BOGOR_CENTER, BOGOR_ZOOM)

  tileLayer = L.tileLayer(TILE_URLS[theme.value], {
    maxZoom: 18,
    maxNativeZoom: 16,
    attribution: ATTRIBUTION,
  }).addTo(map)

  markersLayer.addTo(map)
  mapInstance.value = map

  cluster = new Supercluster({ radius: 56, maxZoom: 16 })
  loadData(props.cameras)

  map.on('moveend', updateClusters)
  map.on('zoomend', updateClusters)

  // Leaflet needs a nudge when its container was sized after creation.
  requestAnimationFrame(() => map.invalidateSize())
}

watch(
  () => props.cameras,
  (cams) => loadData(cams),
)

watch(theme, (t) => {
  tileLayer?.setUrl(TILE_URLS[t])
})

watch(selectedMapCamera, () => updateClusters())

// Availability answers arrive one probe at a time; refresh markers in batches.
watch(results, scheduleClusterRefresh)

onMounted(() => {
  initMap()
  window.addEventListener('resize', onResize)
})

let resizeTimer: ReturnType<typeof setTimeout> | null = null
function onResize() {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => mapInstance.value?.invalidateSize(), 180)
}

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  if (resizeTimer) clearTimeout(resizeTimer)
  if (clusterRefresh) clearTimeout(clusterRefresh)
  if (mapInstance.value) {
    mapInstance.value.remove()
    mapInstance.value = null
  }
  markersLayer.clearLayers()
})
</script>

<template>
  <div
    ref="mapContainer"
    class="pantauan-map h-full w-full"
    role="application"
    aria-label="Peta interaktif sebaran kamera CCTV Kota Bogor"
  />
</template>

<!--
  Intentionally unscoped: Leaflet builds its markers and clusters outside
  Vue's render tree. Everything is namespaced under `.pantauan-map`.
-->
<style>
.pantauan-map {
  background: var(--surface-inset);
  font-family: var(--font-sans);
}

.pantauan-map .leaflet-container {
  background: transparent;
  font-family: var(--font-sans);
}

.pantauan-map .leaflet-control-attribution {
  background: color-mix(in srgb, var(--surface) 88%, transparent);
  color: var(--text-muted);
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 6px 0 0 0;
}
.pantauan-map .leaflet-control-attribution a {
  color: var(--text-secondary);
}

.pantauan-map .pb-icon {
  background: transparent;
  border: none;
}

/* ── Camera marker ─────────────────────────── */
.pantauan-map .pb-marker {
  position: relative;
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
}

.pantauan-map .pb-marker__core {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--online);
  box-shadow:
    0 0 0 2px var(--surface),
    0 2px 6px rgba(0, 0, 0, 0.45);
}

.pantauan-map .pb-marker__ring {
  position: absolute;
  inset: -5px;
  border-radius: 50%;
  border: 1.5px solid var(--online);
  opacity: 0;
  transform: scale(0.8);
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}

.pantauan-map .pb-marker:hover .pb-marker__ring {
  opacity: 0.6;
  transform: scale(1);
}

.pantauan-map .pb-marker.is-offline .pb-marker__core {
  background: var(--offline);
  width: 9px;
  height: 9px;
  opacity: 0.85;
}
.pantauan-map .pb-marker.is-offline .pb-marker__ring {
  border-color: var(--offline);
}

.pantauan-map .pb-marker.is-selected .pb-marker__core {
  background: var(--primary);
  width: 13px;
  height: 13px;
}
.pantauan-map .pb-marker.is-selected .pb-marker__ring {
  border-color: var(--primary);
  border-width: 2px;
  opacity: 1;
  transform: scale(1);
}

/* ── Cluster ───────────────────────────────── */
.pantauan-map .pb-cluster {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--surface);
  border: 1.5px solid var(--primary);
  color: var(--primary);
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  box-shadow: var(--shadow-md);
  transition: transform 160ms ease;
}
.pantauan-map .pb-cluster:hover {
  transform: scale(1.08);
}

@media (prefers-reduced-motion: reduce) {
  .pantauan-map .pb-marker__ring,
  .pantauan-map .pb-cluster {
    transition: none;
  }
}
</style>
