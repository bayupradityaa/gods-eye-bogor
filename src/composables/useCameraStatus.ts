import { ref, computed } from 'vue'
import type { Camera, CameraStatus } from '@/types/camera'
import { CAMERAS } from '@/data/cameras'
import { snapshotUrl } from '@/lib/utils'

export interface ProbeResult {
  status: Extract<CameraStatus, 'online' | 'offline'>
  /** Server-reported capture time of the still frame, when exposed. */
  frameAt: number | null
  checkedAt: number
}

const CONCURRENCY = 8
const PROBE_TIMEOUT_MS = 8000
const REFRESH_AFTER_MS = 5 * 60 * 1000

/**
 * Availability is measured, never asserted.
 *
 * Kota Bogor: the Diskominfo restreamer serves a still frame next to every
 * HLS playlist — HEAD 200 means it is producing video right now.
 * Kabupaten Bogor: the Dishub ITS server publishes only the HLS playlist, so
 * those cameras are probed from it (GET must return a 200 mpegurl playlist).
 * Where there is no answer yet the UI says "Belum diperiksa", never "aktif".
 */
const results = ref<Record<number, ProbeResult>>({})
const probing = ref(false)
let startedAt = 0
let inflight: Promise<void> | null = null

async function probeOne(camera: Camera): Promise<ProbeResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS)
  try {
    if (camera.probeStream) {
      const res = await fetch(camera.stream, {
        method: 'GET',
        signal: controller.signal,
        cache: 'no-store',
      })
      void res.body?.cancel()
      const isPlaylist = (res.headers.get('content-type') ?? '').includes('mpegurl')
      return {
        status: res.ok && isPlaylist ? 'online' : 'offline',
        frameAt: null,
        checkedAt: Date.now(),
      }
    }

    const res = await fetch(snapshotUrl(camera), {
      method: 'HEAD',
      signal: controller.signal,
      cache: 'no-store',
    })
    const lastModified = res.headers.get('last-modified')
    const parsed = lastModified ? Date.parse(lastModified) : NaN
    return {
      status: res.ok ? 'online' : 'offline',
      frameAt: Number.isFinite(parsed) ? parsed : null,
      checkedAt: Date.now(),
    }
  } catch {
    // Aborted or network-level failure: the feed did not answer, which for
    // this deployment means it is not serving right now.
    return { status: 'offline', frameAt: null, checkedAt: Date.now() }
  } finally {
    clearTimeout(timer)
  }
}

/** Runs the probes with a bounded pool so we never stampede six nginx hosts. */
async function runProbe() {
  const queue = [...CAMERAS]
  let cursor = 0

  async function worker() {
    while (cursor < queue.length) {
      const camera = queue[cursor++]
      const result = await probeOne(camera)
      results.value = { ...results.value, [camera.id]: result }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker))
}

export function useCameraStatus() {
  /** Probe everything once, then refresh on focus if the data has aged out. */
  function ensureProbed(force = false) {
    if (inflight) return inflight
    const age = Date.now() - startedAt
    if (!force && startedAt !== 0 && age < REFRESH_AFTER_MS) return Promise.resolve()

    probing.value = true
    startedAt = Date.now()
    inflight = runProbe().finally(() => {
      probing.value = false
      inflight = null
    })
    return inflight
  }

  function statusOf(camera: Camera | null | undefined): CameraStatus {
    if (!camera) return 'unknown'
    return results.value[camera.id]?.status ?? 'unknown'
  }

  function frameAtOf(camera: Camera | null | undefined): number | null {
    if (!camera) return null
    return results.value[camera.id]?.frameAt ?? null
  }

  const measured = computed(() => Object.values(results.value))
  const onlineCount = computed(() => measured.value.filter((r) => r.status === 'online').length)
  const offlineCount = computed(() => measured.value.filter((r) => r.status === 'offline').length)
  const checkedCount = computed(() => measured.value.length)

  return {
    results,
    probing,
    ensureProbed,
    statusOf,
    frameAtOf,
    onlineCount,
    offlineCount,
    checkedCount,
    totalCount: CAMERAS.length,
  }
}
