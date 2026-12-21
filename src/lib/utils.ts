import type { Camera, CameraCategory, CameraStatus } from '@/types/camera'

export function formatId(id: number): string {
  return `CAM ${String(id).padStart(3, '0')}`
}

/** Abbreviations in the source data that should keep their capitals. */
const NAME_EXCEPTIONS: Record<string, string> = {
  JL: 'Jl.',
  MA: 'MA',
  SMKN: 'SMKN',
  RSUD: 'RSUD',
}

/**
 * Source camera names are stored in capitals. Render them as ordinary place
 * names ("TUGU KUJANG" → "Tugu Kujang") without touching the data file.
 */
export function cameraName(name: string): string {
  return name
    .split(' ')
    .map((token) => {
      const bare = token.replace(/[^A-Za-z]/g, '').toUpperCase()
      if (NAME_EXCEPTIONS[bare]) return token.replace(/[A-Za-z]+/, NAME_EXCEPTIONS[bare])
      return token
        .split('.')
        .map((part) => {
          if (!part) return part
          const lower = part.toLowerCase()
          if (lower.replace(/[^a-z]/g, '').length <= 1) return part.toUpperCase()
          return part.replace(/[A-Za-z]+/, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
        })
        .join('.')
    })
    .join(' ')
}

/**
 * The restreamer exposes a still frame alongside each HLS playlist at the
 * same /memfs/<uuid> path. It doubles as the card preview and the probe URL.
 */
export function snapshotUrl(camera: Camera): string {
  return camera.stream.replace(/\.m3u8($|\?)/, '.jpg$1')
}

export function hasCoords(camera: Camera): camera is Camera & { latitude: number; longitude: number } {
  return typeof camera.latitude === 'number' && typeof camera.longitude === 'number'
}

export function formatCoords(camera: Camera): string | null {
  if (!hasCoords(camera)) return null
  const lat = `${Math.abs(camera.latitude).toFixed(4)}° ${camera.latitude < 0 ? 'S' : 'N'}`
  const lng = `${Math.abs(camera.longitude).toFixed(4)}° ${camera.longitude < 0 ? 'W' : 'E'}`
  return `${lat} ${lng}`
}

export function locationOf(camera: Camera): string | null {
  const w = camera.weatherLocation
  if (!w) return null
  if (w.village && w.district) return `${w.village}, ${w.district}`
  return w.village || w.district || null
}

export const STATUS_LABEL: Record<CameraStatus, string> = {
  online: 'Aktif',
  offline: 'Tidak aktif',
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
