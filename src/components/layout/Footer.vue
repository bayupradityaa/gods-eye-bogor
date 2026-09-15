<script setup lang="ts">
import { useCameraStatus } from '@/composables/useCameraStatus'
import { useCameras } from '@/composables/useCameras'

const { onlineCount, totalCount, checkedCount } = useCameraStatus()
const { mappedCount } = useCameras()

const year = new Date().getFullYear()
</script>

<template>
  <footer class="border-t" :style="{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }">
    <div class="layout-container py-14 sm:py-16">
      <div class="grid gap-12 lg:grid-cols-[1.4fr_1fr_1fr]">
        <!-- Identity -->
        <div>
          <p class="text-lg font-extrabold tracking-tight uppercase">
            Pantauan <span :style="{ color: 'var(--text-secondary)' }">Bogor</span><span
              :style="{ color: 'var(--accent-text)' }"
              >.</span
            >
          </p>
          <p
            class="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight"
            :style="{ color: 'var(--text)' }"
          >
            Bogor Berlari.
          </p>
          <p
            class="mt-4 max-w-sm text-sm leading-relaxed"
            :style="{ color: 'var(--text-secondary)' }"
          >
            Jendela digital menuju Kota Bogor. Platform pemantauan kamera publik yang
            menggabungkan {{ totalCount }} titik CCTV Kota Bogor dengan peta interaktif
            dan prakiraan cuaca BMKG.
          </p>

          <!-- Measured status, not a slogan -->
          <dl class="mt-7 flex flex-wrap gap-x-8 gap-y-3 font-mono text-2xs uppercase tracking-widest">
            <div>
              <dt :style="{ color: 'var(--text-muted)' }">Titik kamera</dt>
              <dd class="mt-1 tabular-nums" :style="{ color: 'var(--text)' }">
                {{ totalCount }}
              </dd>
            </div>
            <div>
              <dt :style="{ color: 'var(--text-muted)' }">Terpetakan</dt>
              <dd class="mt-1 tabular-nums" :style="{ color: 'var(--text)' }">
                {{ mappedCount }}
              </dd>
            </div>
            <div>
              <dt :style="{ color: 'var(--text-muted)' }">Feed aktif</dt>
              <dd
                class="mt-1 tabular-nums"
                :style="{ color: checkedCount ? 'var(--status-online)' : 'var(--text-muted)' }"
              >
                {{ checkedCount ? `${onlineCount}/${totalCount}` : '—' }}
              </dd>
            </div>
          </dl>
        </div>

        <!-- Navigation -->
        <nav aria-label="Navigasi footer">
          <h2 class="eyebrow">Platform</h2>
          <ul class="mt-5 space-y-3 text-sm">
            <li>
              <a class="footer-link" href="#cameras">Kamera publik</a>
            </li>
            <li>
              <a class="footer-link" href="#map">Peta interaktif</a>
            </li>
            <li>
              <a class="footer-link" href="#watchlist">Pantauan saya</a>
            </li>
            <li>
              <a class="footer-link" href="#tentang">Tentang &amp; sumber data</a>
            </li>
          </ul>
        </nav>

        <!-- Sources -->
        <div>
          <h2 class="eyebrow">Sumber data</h2>
          <ul class="mt-5 space-y-4 text-sm">
            <li>
              <a
                class="footer-link inline-flex items-center gap-3"
                href="https://diskominfo.kotabogor.go.id/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span
                  class="flex items-center justify-center w-9 h-9 rounded-md"
                  :style="{ background: 'var(--surface)', border: '1px solid var(--border)' }"
                >
                  <img src="/diskominfo.png" alt="" class="h-5 object-contain" />
                </span>
                <span>
                  Diskominfo Kota Bogor
                  <span class="block text-2xs" :style="{ color: 'var(--text-muted)' }">
                    Video CCTV
                  </span>
                </span>
              </a>
            </li>
            <li>
              <a
                class="footer-link inline-flex items-center gap-3"
                href="https://www.bmkg.go.id/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span
                  class="flex items-center justify-center w-9 h-9 rounded-md"
                  :style="{ background: 'var(--surface)', border: '1px solid var(--border)' }"
                >
                  <img src="/bmkg.png" alt="" class="h-5 object-contain" />
                </span>
                <span>
                  BMKG
                  <span class="block text-2xs" :style="{ color: 'var(--text-muted)' }">
                    Prakiraan cuaca
                  </span>
                </span>
              </a>
            </li>
            <li>
              <span class="inline-flex items-center gap-3" :style="{ color: 'var(--text-secondary)' }">
                <span
                  class="flex items-center justify-center w-9 h-9 rounded-md"
                  :style="{ background: 'var(--surface)', border: '1px solid var(--border)' }"
                >
                  <img src="/jasamarga.png" alt="" class="h-5 object-contain" />
                </span>
                <span>
                  Jasa Marga
                  <span class="block text-2xs" :style="{ color: 'var(--text-muted)' }">
                    Rencana integrasi
                  </span>
                </span>
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div
        class="mt-12 pt-6 border-t flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between"
        :style="{ borderColor: 'var(--border)' }"
      >
        <p class="font-mono text-2xs uppercase tracking-widest" :style="{ color: 'var(--text-muted)' }">
          © {{ year }} Pantauan Bogor — proyek publik independen
        </p>
        <p class="text-2xs" :style="{ color: 'var(--text-muted)' }">
          Dibuat oleh
          <span :style="{ color: 'var(--text-secondary)', fontWeight: 600 }">Bayu Praditya</span>
        </p>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer-link {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  color: var(--text-secondary);
  transition: color 180ms var(--ease-out);
}
.footer-link:hover {
  color: var(--text);
}
</style>
