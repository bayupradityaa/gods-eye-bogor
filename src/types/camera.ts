export type CameraCategory =
  | 'Jalan'
  | 'Simpang'
  | 'Taman'
  | 'Pasar'
  | 'Lapangan'
  | 'Gerbang'
  | 'Kantor'
  | 'Lainnya'

export type CameraArea = 'Kota Bogor' | 'Kabupaten Bogor'

/**
 * Measured availability of a camera feed.
 *
 * Deliberately never a stored value: it is produced at runtime from a real
 * probe. `unknown` means "we have not measured yet" and is rendered as such —
 * never as online or offline.
 */
export type CameraStatus = 'online' | 'offline' | 'connecting' | 'error' | 'unknown'

export interface Camera {
  id: number
  name: string
  stream: string
  category: CameraCategory
  area: CameraArea
  latitude?: number
  longitude?: number
  /**
   * Explicit still-frame URL for previews. Omitted for Kota Bogor cameras,
   * whose still frame sits next to the HLS playlist; empty when the source
   * publishes no snapshot.
   */
  snapshot?: string
  /** Probe availability from the HLS playlist instead of a still-frame HEAD. */
  probeStream?: boolean
  weatherLocation?: {
    adm4: string
    village: string
    district: string
  }
}

export type FilterArea = 'all' | CameraArea
export type FilterCategory = 'all' | CameraCategory
export type FilterStatus = 'all' | 'online' | 'offline'
