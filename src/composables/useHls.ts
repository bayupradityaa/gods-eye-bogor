import { ref, shallowRef } from 'vue'
import type HlsType from 'hls.js'
import type { CameraStatus } from '@/types/camera'

export interface UseHlsOptions {
  /** How long to wait for the first frame before declaring the feed offline. */
  timeoutMs?: number
  autoplay?: boolean
  muted?: boolean
}

/** hls.js is ~200 KB and only needed once a feed is opened, so it loads on demand. */
let hlsModule: Promise<typeof import('hls.js')> | null = null
function loadHlsModule() {
  hlsModule ??= import('hls.js')
  return hlsModule
}

/**
 * Single source of truth for HLS playback. Status comes only from real
 * playback events — nothing is asserted about a feed we have not observed.
 */
export function useHls(options: UseHlsOptions = {}) {
  const { timeoutMs = 12000, autoplay = true, muted = true } = options

  const status = ref<CameraStatus>('unknown')
  const isPlaying = ref(false)
  const isMuted = ref(muted)

  const hls = shallowRef<HlsType | null>(null)
  let video: HTMLVideoElement | null = null
  let timer: ReturnType<typeof setTimeout> | null = null
  let nativeHandler: (() => void) | null = null
  let retries = 0
  let currentSrc = ''
  /** Guards against a stale async load finishing after teardown. */
  let token = 0

  function clearTimer() {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }

  function startTimeout() {
    clearTimer()
    timer = setTimeout(() => {
      status.value = 'offline'
      isPlaying.value = false
    }, timeoutMs)
  }

  function teardown() {
    clearTimer()
    if (nativeHandler && video) {
      video.removeEventListener('loadedmetadata', nativeHandler)
      nativeHandler = null
    }
    if (hls.value) {
      hls.value.destroy()
      hls.value = null
    }
  }

  function destroy() {
    token += 1
    teardown()
    currentSrc = ''
    if (video) {
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
    isPlaying.value = false
  }

  async function start(streamUrl: string) {
    if (!video) return
    const el = video
    const myToken = ++token

    status.value = 'connecting'
    isPlaying.value = false
    startTimeout()

    let Hls: typeof import('hls.js').default
    try {
      Hls = (await loadHlsModule()).default
    } catch {
      clearTimer()
      status.value = 'error'
      return
    }

    // A camera switch or close happened while the module was loading.
    if (myToken !== token || !video) return

    if (Hls.isSupported()) {
      const instance = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
        manifestLoadingTimeOut: timeoutMs,
        manifestLoadingMaxRetry: 1,
        levelLoadingTimeOut: timeoutMs,
        fragLoadingTimeOut: timeoutMs,
      })
      hls.value = instance

      instance.loadSource(streamUrl)
      instance.attachMedia(el)

      instance.on(Hls.Events.MANIFEST_PARSED, () => {
        if (myToken !== token) return
        if (autoplay) el.play().catch(() => { isPlaying.value = false })
      })

      instance.on(Hls.Events.ERROR, (_, data) => {
        if (myToken !== token || !data.fatal) return
        clearTimer()

        // One silent retry for a recoverable network failure.
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR && retries < 1) {
          retries += 1
          status.value = 'connecting'
          instance.startLoad()
          startTimeout()
          return
        }

        status.value = data.type === Hls.ErrorTypes.MEDIA_ERROR ? 'error' : 'offline'
        isPlaying.value = false
      })
    } else if (el.canPlayType('application/vnd.apple.mpegurl')) {
      nativeHandler = () => {
        if (myToken !== token) return
        if (autoplay) el.play().catch(() => { isPlaying.value = false })
      }
      el.addEventListener('loadedmetadata', nativeHandler, { once: true })
      el.src = streamUrl
    } else {
      clearTimer()
      status.value = 'error'
    }
  }

  function load(streamUrl: string, el: HTMLVideoElement) {
    destroy()
    video = el
    currentSrc = streamUrl
    retries = 0
    void start(streamUrl)
  }

  function reload() {
    if (video && currentSrc) load(currentSrc, video)
  }

  function onPlaying() {
    clearTimer()
    status.value = 'online'
    isPlaying.value = true
  }

  function onPause() {
    isPlaying.value = false
  }

  function onWaiting() {
    // A stall after playback started is a buffering blip, not an outage.
    if (status.value === 'online') return
    status.value = 'connecting'
  }

  function onError() {
    // Clearing `src` during teardown can surface as a media error.
    if (!currentSrc) return
    clearTimer()
    status.value = 'error'
    isPlaying.value = false
  }

  function toggleMute() {
    if (!video) return
    video.muted = !video.muted
    isMuted.value = video.muted
  }

  function togglePlay() {
    if (!video) return
    if (video.paused) video.play().catch(() => { isPlaying.value = false })
    else video.pause()
  }

  return {
    status,
    isPlaying,
    isMuted,
    load,
    reload,
    destroy,
    toggleMute,
    togglePlay,
    onPlaying,
    onPause,
    onWaiting,
    onError,
  }
}
