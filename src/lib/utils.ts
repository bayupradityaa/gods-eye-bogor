import type { Camera, CameraCategory, CameraStatus } from '@/types/camera'

export function formatId(id: number): string {
  return `CAM ${String(id).padStart(3, '0')}`
}

/**
 * The restreamer exposes a still frame alongside each HLS playlist at the
 * same /memfs/<uuid> path. This is the only per-camera image the platform
 * has — there is no thumbnail field in the data model — so it doubles as the
 * card preview and as the availability probe.
 */
export function snapshotUrl(camera: Camera): string {
  return camera.stream.replace(/\.m3u8($|\?)/, '.jpg$1')
}

export function hasCoords(camera: Camera): camera is Camera & { latitude: number; longitude: number } {
  return typeof camera.latitude === 'number' && typeof camera.longitude === 'number'
}

export interface Coords {
  lat: number
  lng: number
}

/**
 * Coordinates are only shown when the record actually carries them — the
 * previous UI printed one invented string for all 85 cameras.
 */
export function formatCoords(camera: Camera): string | null {
  if (!hasCoords(camera)) return null
  const lat = `${Math.abs(camera.latitude).toFixed(4)}° ${camera.latitude < 0 ? 'S' : 'N'}`
  const lng = `${Math.abs(camera.longitude).toFixed(4)}° ${camera.longitude < 0 ? 'W' : 'E'}`
  return `${lat} ${lng}`
}

export function locationOf(camera: Camera): string | null {
  const w = camera.weatherLocation
  if (!w) return null
  if (w.village && w.district) return `${w.village} · ${w.district}`
  return w.village || w.district || null
}

/** Indonesian labels for measured status. */
export const STATUS_LABEL: Record<CameraStatus, string> = {
  online: 'Online',
  offline: 'Offline',
  connecting: 'Menghubungkan',
  error: 'Gangguan',
  unknown: 'Belum diperiksa',
}

export const CATEGORY_LABEL: Record<CameraCategory, string> = {
  Jalan: 'Jalan',
  Simpang: 'Simpang',
  Taman: 'Taman',
  Pasar: 'Pasar',
  Lapangan: 'Lapangan',
  Gerbang: 'Gerbang',
  Kantor: 'Kantor',
  Lainnya: 'Lainnya',
}

export const CATEGORIES: { label: string; value: CameraCategory | 'all' }[] = [
  { label: 'Semua', value: 'all' },
  { label: 'Jalan', value: 'Jalan' },
  { label: 'Simpang', value: 'Simpang' },
  { label: 'Taman', value: 'Taman' },
  { label: 'Pasar', value: 'Pasar' },
  { label: 'Lapangan', value: 'Lapangan' },
  { label: 'Gerbang', value: 'Gerbang' },
  { label: 'Kantor', value: 'Kantor' },
  { label: 'Lainnya', value: 'Lainnya' },
]
