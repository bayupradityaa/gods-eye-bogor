<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import Supercluster from 'supercluster'
import { useCameraMap, BOGOR_CENTER, BOGOR_ZOOM } from '@/composables/useCameraMap'
import { useTheme } from '@/composables/useTheme'
import { useCameraStatus } from '@/composables/useCameraStatus'
import { formatId, hasCoords } from '@/lib/utils'
import type { Camera } from '@/types/camera'

const props = defineProps<{ cameras: Camera[] }>()

const mapContainer = ref<HTMLElement | null>(null)
const { mapInstance, selectedMapCamera, selectMapCamera } = useCameraMap()
const { theme } = useTheme()
const { statusOf } = useCameraStatus()

const TILE_URLS = {
  light: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
  dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
}

let cluster: Supercluster | null = null
const markersLayer = L.layerGroup()
let tileLayer: L.TileLayer | null = null

function markerHtml(cam: Camera, isSelected: boolean) {
  const status = statusOf(cam)
  const isOffline = status !== 'online'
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
    const isSelected = selectedMapCamera.value?.id === cam.id
    const status = statusOf(cam)
    const label = `${cam.name} (${formatId(cam.id)}) — ${
      status === 'online' ? 'aktif' : status === 'offline' ? 'tidak aktif' : 'belum diperiksa'
    }`

    const icon = L.divIcon({
      html: markerHtml(cam, isSelected),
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

function loadData(cams: Camera[]) {
  if (!cluster || !mapInstance.value) return
  const points = cams.filter(hasCoords).map((c) => ({
    type: 'Feature' as const,
    properties: c,
    geometry: { type: 'Point' as const, coordinates: [c.longitude, c.latitude] },
  }))
  cluster.load(points)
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
    minZoom: 11,
    zoomSnap: 0.5,
  }).setView(BOGOR_CENTER, BOGOR_ZOOM)

  tileLayer = L.tileLayer(TILE_URLS[theme.value], {
    maxZoom: 19,
    attribution: '© OpenStreetMap · © CARTO',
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
  { deep: true },
)

watch(theme, (t) => {
  tileLayer?.setUrl(TILE_URLS[t])
})

watch(selectedMapCamera, () => updateClusters())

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
  if (mapInstance.value) {
    mapInstance.value.remove()
    mapInstance.value = null
  }
})
</script>

<template>
  <div
    ref="mapContainer"
    class="pantauan-map w-full h-full"
    role="application"
    aria-label="Peta interaktif sebaran kamera CCTV Kota Bogor"
  />
</template>

<!--
  Intentionally unscoped: Leaflet builds its markers and clusters outside of
  Vue's render tree, so they cannot receive scoped attributes. Everything is
  namespaced under `.pantauan-map` so nothing leaks into the rest of the app.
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
  background: color-mix(in srgb, var(--surface) 85%, transparent);
  color: var(--text-muted);
  font-size: 10px;
  border-radius: var(--radius-sm) 0 0 0;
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
  width: 14px;
  height: 14px;
  display: grid;
  place-items: center;
  transition: transform 220ms var(--ease-out);
}

.pantauan-map .pb-marker__core {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--status-online);
  box-shadow:
    0 0 0 2px var(--surface),
    0 2px 6px rgba(0, 0, 0, 0.45);
  transition:
    background-color 220ms var(--ease-out),
    width 220ms var(--ease-out),
    height 220ms var(--ease-out);
}

.pantauan-map .pb-marker__ring {
  position: absolute;
  inset: -5px;
  border-radius: 50%;
  border: 1.5px solid var(--status-online);
  opacity: 0;
  transform: scale(0.75);
  transition:
    opacity 220ms var(--ease-out),
    transform 220ms var(--ease-out);
}

.pantauan-map .pb-marker:hover {
  transform: scale(1.2);
}
.pantauan-map .pb-marker:hover .pb-marker__ring {
  opacity: 0.55;
  transform: scale(1);
}

/* Offline cameras stay legible but clearly inactive — no pulsing, no colour. */
.pantauan-map .pb-marker.is-offline .pb-marker__core {
  background: var(--status-offline);
  width: 8px;
  height: 8px;
  opacity: 0.75;
}
.pantauan-map .pb-marker.is-offline .pb-marker__ring {
  border-color: var(--status-offline);
}

.pantauan-map .pb-marker.is-selected {
  transform: scale(1.35);
}
.pantauan-map .pb-marker.is-selected .pb-marker__core {
  background: var(--accent);
  width: 12px;
  height: 12px;
}
.pantauan-map .pb-marker.is-selected .pb-marker__ring {
  border-color: var(--accent);
  border-width: 2px;
  opacity: 1;
  transform: scale(1);
  animation: pb-ring 2s var(--ease-in-out) infinite;
}

@keyframes pb-ring {
  0% {
    transform: scale(1);
    opacity: 0.9;
  }
  100% {
    transform: scale(1.7);
    opacity: 0;
  }
}

/* ── Cluster ───────────────────────────────── */
.pantauan-map .pb-cluster {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--surface);
  border: 1.5px solid var(--primary);
  color: var(--primary);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  box-shadow: var(--shadow-md);
  transition: transform 200ms var(--ease-out);
}
.pantauan-map .pb-cluster:hover {
  transform: scale(1.12);
}

@media (prefers-reduced-motion: reduce) {
  .pantauan-map .pb-marker.is-selected .pb-marker__ring {
    animation: none;
  }
  .pantauan-map .pb-marker,
  .pantauan-map .pb-cluster {
    transition: none;
  }
}
</style>
