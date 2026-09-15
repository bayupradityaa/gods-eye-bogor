export type CameraCategory =
  | 'Jalan'
  | 'Simpang'
  | 'Taman'
  | 'Pasar'
  | 'Lapangan'
  | 'Gerbang'
  | 'Kantor'
  | 'Lainnya'

/**
 * Measured availability of a camera feed.
 *
 * This is deliberately never a stored/asserted value: it is produced at
 * runtime from a real probe. `unknown` means "we have not measured yet" and
 * is rendered as such — never as online or offline.
 */
export type CameraStatus = 'online' | 'offline' | 'connecting' | 'error' | 'unknown'

export interface Camera {
  id: number
  name: string
  stream: string
  category: CameraCategory
  latitude?: number
  longitude?: number
  weatherLocation?: {
    adm4: string
    village: string
    district: string
  }
}

export type FilterCategory = 'all' | CameraCategory
export type FilterStatus = 'all' | 'online' | 'offline'
