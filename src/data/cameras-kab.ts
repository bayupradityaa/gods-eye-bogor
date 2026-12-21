import type { Camera } from '@/types/camera'

/**
 * Public CCTV inventory of Dinas Perhubungan Kabupaten Bogor (ITS / ATCS),
 * taken from the official portal at itscctv-dishub.bogorkab.go.id.
 *
 * Stream IDs use each device's name_proxy_cam; coordinates are the source
 * location coordinates. No still-frame snapshots are published for most of
 * these feeds, so availability is probed from the HLS playlist itself.
 */
export const KAB_CAMERAS: Camera[] = [
  { id: 301, name: "SIMPANG SENTUL 1", stream: "https://itscctv-dishub.bogorkab.go.id/stream/SENTUL1/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.518387, longitude: 106.836096, probeStream: true },
  { id: 302, name: "SIMPANG SENTUL 2", stream: "https://itscctv-dishub.bogorkab.go.id/stream/SENTUL2/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.518387, longitude: 106.836096, probeStream: true },
  { id: 303, name: "SIMPANG SENTUL 3", stream: "https://itscctv-dishub.bogorkab.go.id/stream/SENTUL3/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.518387, longitude: 106.836096, probeStream: true },
  { id: 304, name: "SIMPANG SENTUL 4", stream: "https://itscctv-dishub.bogorkab.go.id/stream/SENTUL4/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.518387, longitude: 106.836096, probeStream: true },
  { id: 305, name: "SIMPANG SENTUL"  , stream: "https://itscctv-dishub.bogorkab.go.id/stream/SENTUL/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.518387, longitude: 106.836096, probeStream: true },
  { id: 306, name: "SIMPANG PEMDA"   , stream: "https://itscctv-dishub.bogorkab.go.id/stream/PEMDA/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.485058, longitude: 106.843667, probeStream: true },
  { id: 307, name: "SIMPANG PEMDA 1" , stream: "https://itscctv-dishub.bogorkab.go.id/stream/PEMDA1/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.485058, longitude: 106.843667, probeStream: true },
  { id: 308, name: "SIMPANG PEMDA 2" , stream: "https://itscctv-dishub.bogorkab.go.id/stream/PEMDA2/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.485058, longitude: 106.843667, probeStream: true },
  { id: 309, name: "SIMPANG PEMDA 3" , stream: "https://itscctv-dishub.bogorkab.go.id/stream/PEMDA3/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.485058, longitude: 106.843667, probeStream: true },
  { id: 310, name: "SIMPANG PDAM"    , stream: "https://itscctv-dishub.bogorkab.go.id/stream/PDAM/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.482619, longitude: 106.817786, probeStream: true },
  { id: 311, name: "SIMPANG PDAM 1"  , stream: "https://itscctv-dishub.bogorkab.go.id/stream/PDAM1/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.482619, longitude: 106.817786, probeStream: true },
  { id: 312, name: "SIMPANG PDAM 2"  , stream: "https://itscctv-dishub.bogorkab.go.id/stream/PDAM2/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.482619, longitude: 106.817786, probeStream: true },
  { id: 313, name: "SIMPANG PDAM 3"  , stream: "https://itscctv-dishub.bogorkab.go.id/stream/PDAM3/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.482619, longitude: 106.817786, probeStream: true },
  { id: 314, name: "SIMPANG PDAM 4"  , stream: "https://itscctv-dishub.bogorkab.go.id/stream/PDAM4/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.482619, longitude: 106.817786, probeStream: true },
  { id: 315, name: "SIMPANG CIBINONG", stream: "https://itscctv-dishub.bogorkab.go.id/stream/CIBINONG/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.465406, longitude: 106.855573, probeStream: true },
  { id: 316, name: "SIMPANG CIKARET" , stream: "https://itscctv-dishub.bogorkab.go.id/stream/CIKARET/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.477931, longitude: 106.84496, probeStream: true },
  { id: 317, name: "SIMPANG CIAWI"   , stream: "https://itscctv-dishub.bogorkab.go.id/stream/CIAWI/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.655799, longitude: 106.847146, probeStream: true },
  { id: 318, name: "SIMPANG CIAWI 1" , stream: "https://itscctv-dishub.bogorkab.go.id/stream/CIAWI1/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.655799, longitude: 106.847146, probeStream: true },
  { id: 319, name: "SIMPANG CIAWI 2" , stream: "https://itscctv-dishub.bogorkab.go.id/stream/CIAWI2/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.655799, longitude: 106.847146, probeStream: true },
  { id: 320, name: "SIMPANG CIAWI 3" , stream: "https://itscctv-dishub.bogorkab.go.id/stream/CIAWI3/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.655799, longitude: 106.847146, probeStream: true },
  { id: 321, name: "SIMPANG GADOG"   , stream: "https://itscctv-dishub.bogorkab.go.id/stream/GADOG/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.655415, longitude: 106.859108, probeStream: true },
  { id: 322, name: "SIMPANG GADOG 1" , stream: "https://itscctv-dishub.bogorkab.go.id/stream/GADOG1/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.655415, longitude: 106.859108, probeStream: true },
  { id: 323, name: "SIMPANG GADOG 2" , stream: "https://itscctv-dishub.bogorkab.go.id/stream/GADOG2/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.655415, longitude: 106.859108, probeStream: true },
  { id: 324, name: "SIMPANG GADOG 3" , stream: "https://itscctv-dishub.bogorkab.go.id/stream/GADOG3/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.655415, longitude: 106.859108, probeStream: true },
  { id: 325, name: "SIMPANG KANTOR DISHUB" , stream: "https://itscctv-dishub.bogorkab.go.id/stream/KANTORDISHUB/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.530293, longitude: 106.82958, probeStream: true },
  { id: 326, name: "TAMAN SAFARI"    , stream: "https://itscctv-dishub.bogorkab.go.id/stream/TAMANSAFARI/index.m3u8", category: "Lainnya", area: "Kabupaten Bogor", latitude: -6.687401, longitude: 106.94012, probeStream: true },
  { id: 327, name: "SIMPANG BAPPENDA", stream: "https://itscctv-dishub.bogorkab.go.id/stream/BAPPENDA/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.484866, longitude: 106.835879, probeStream: true },
  { id: 328, name: "SIMPANG BAPPENDA 1"    , stream: "https://itscctv-dishub.bogorkab.go.id/stream/BAPPENDA1/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.484866, longitude: 106.835879, probeStream: true },
  { id: 329, name: "SIMPANG BAPPENDA 2"    , stream: "https://itscctv-dishub.bogorkab.go.id/stream/BAPPENDA2/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.484866, longitude: 106.835879, probeStream: true },
  { id: 330, name: "SIMPANG BAPPENDA 3"    , stream: "https://itscctv-dishub.bogorkab.go.id/stream/BAPPENDA3/index.m3u8", category: "Simpang", area: "Kabupaten Bogor", latitude: -6.484866, longitude: 106.835879, probeStream: true },
]
