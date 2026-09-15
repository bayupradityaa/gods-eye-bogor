# Pantauan Bogor — Gods Eye Bogor

**[Live: pantauanbogor.netlify.app](https://pantauanbogor.netlify.app)**

> Jendela digital menuju Kota Bogor.

Platform pemantauan kamera CCTV publik Kota Bogor. Satu halaman, 85 titik kamera dari
Diskominfo Kota Bogor, peta interaktif, prakiraan cuaca BMKG, dan status setiap feed yang
**diukur** — bukan diasumsikan.

---

## Prinsip yang dipegang

**Status kamera tidak pernah dikarang.** Tidak ada field status, timestamp, atau endpoint
kesehatan di sumber data. Satu-satunya sinyal nyata adalah apakah restreamer benar-benar
mengirim gambar saat halaman dibuka: setiap playlist HLS punya still frame `.jpg` di path
`/memfs/<uuid>` yang sama. Probe itu yang mengisi label **Aktif / Tidak aktif**, dan sebelum
probe selesai UI menampilkan **"Belum diperiksa"** — bukan "aktif".

Konsekuensinya terlihat apa adanya: saat audit terakhir, **65 dari 85** kamera mengirim
gambar dan **20 tidak** (18 di antaranya berada di host `restreamer6`, 2 di `restreamer4`).
Angka itu ditampilkan di navbar, hero, status sistem, filter, dan footer. Jika sumber
memperbaiki host tersebut, angkanya naik sendiri tanpa perubahan kode.

**Keterbatasan data ditampilkan, bukan ditutupi.**

| Keterbatasan | Perlakuan di UI |
|---|---|
| Hanya 11 dari 85 kamera punya koordinat | Peta menyebut "11 dari 85 kamera punya koordinat" dan menjelaskan sisanya hanya ada di daftar |
| Hanya 4 dari 85 kamera punya kode `adm4` BMKG | Baris cuaca menyatakan "Prakiraan cuaca tidak tersedia untuk lokasi kamera ini" untuk 81 kamera lainnya |
| Tidak ada thumbnail per kamera | Pratinjau memakai still frame dari restreamer; saat tidak tersedia, kartu menyatakan "Kamera tidak tersedia" |

Tidak ada angka, lokasi, koordinat, atau status yang dibuat-buat.

---

## Highlight teknis

### Status terukur (`useCameraStatus`)
Probe `HEAD` ke still frame setiap kamera, pool 8 permintaan paralel, timeout 8 detik,
di-cache 5 menit dan disegarkan saat tab kembali fokus. Hasilnya menjadi satu sumber
kebenaran untuk kartu, marker peta, sidebar, filter ketersediaan, dan penghitung di navbar.

### Satu implementasi HLS (`useHls`)
Sebelumnya ada tiga salinan logika HLS yang hampir identik (hero, viewer, dan composable
mati). Sekarang satu composable dengan timeout yang dapat dikonfigurasi, satu retry senyap
untuk kegagalan jaringan yang dapat dipulihkan, dan pemetaan status yang jujur:
`connecting → online | offline | error`. `hls.js` (~200 KB) di-*lazy load* dan hanya diunduh
saat feed pertama dibuka, jadi tidak masuk chunk awal.

### URL state
`?cam=<id>` untuk deep link kamera, ditambah `?q=` `?cat=` `?status=` untuk pencarian dan
filter — semuanya lewat History API tanpa router, sehingga sebuah tampilan bisa dibagikan.

### Peta
Leaflet + Supercluster. Marker hijau/abu-abu mengikuti hasil probe. Warna marker memakai
token tema, jadi mode gelap benar-benar berlaku. Tombol reset kini berfungsi
(sebelumnya membaca `window.L` yang tidak pernah diisi). Marker bisa dijangkau keyboard dan
punya `title` + `alt` deskriptif.

### Cuaca BMKG
`adm4` per kelurahan, cache 3 jam di `localStorage`, penjaga race-condition dengan request id.
Hanya ditampilkan untuk kamera yang memang punya lokasi.

### Aksesibilitas
`<h1>` nyata, landmark bernama, skip link, `role="dialog"` + `aria-modal` + focus trap pada
viewer dan command palette, Escape menutup kedua modal, kartu kamera adalah elemen fokusabel
dengan `Enter`/`Space`, cincin fokus di semua kontrol, `aria-expanded`/`aria-controls` pada
menu, target sentuh ≥ 36 px, dan `prefers-reduced-motion` dihormati — termasuk Lenis, yang
sekarang tidak aktif untuk pengguna reduced-motion dan perangkat sentuh.

### Performa
`hls.js` dipisah dari chunk awal. GSAP + ScrollTrigger + Lenis dimuat dinamis. Tidak ada lagi
`transition` universal di `*` yang membebani setiap elemen. Gambar kartu punya
`width`/`height`/`decoding="async"` + skeleton, pratinjau peta pakai `loading="lazy"`.

---

## Tech stack

- **Framework:** Vue 3 (Composition API) + TypeScript
- **Build:** Vite 8
- **Styling:** Tailwind CSS v4 (token-first, lewat `@theme`)
- **Media:** HLS.js (lazy)
- **Peta:** Leaflet + Supercluster
- **Animasi:** GSAP + Lenis (lazy, sadar reduced-motion)
- **Ikon:** `@lucide/vue`
- **PWA:** `vite-plugin-pwa`

---

## Menjalankan

```bash
npm install
npm run dev        # server pengembangan
npm run typecheck  # vue-tsc
npm run build      # build produksi ke dist/
npm run preview    # pratinjau hasil build
```

Deploy: Netlify, `npm run build` → publish `dist`.

### Variabel lingkungan

Aplikasi ini tidak memakai variabel lingkungan saat ini — seluruh endpoint (BMKG, restreamer,
tile peta) bersifat publik dan di-*hardcode*. Berkas `.env.*` lama berisi
`VITE_WS_BACKEND_URL` yang **tidak dirujuk di mana pun** dan kini masuk `.gitignore`.

---

## Struktur

```
src/
├── components/
│   ├── cameras/    CameraCard, CameraGrid, CameraFilters, CameraSearch, CameraViewer
│   ├── hero/       HeroSection, SystemStatus
│   ├── layout/     Navbar, BottomNav, Footer
│   ├── map/        CameraMap, MapEngine, MapSidebar, CameraPreview
│   ├── monitoring/ MyMonitoring
│   ├── ui/         StatusPill, SectionHeading, EditorialDivider, SkeletonBlock, CommandPalette
│   └── weather/    WeatherReadout
├── composables/    useCameras, useCameraMap, useCameraStatus, useHls, useWeather,
│                   useTheme, useCameraPreferences, usePwaInstall, useMediaQuery
├── data/cameras.ts 85 catatan kamera statis
├── lib/            utils (snapshotUrl, formatCoords, status labels), weather
└── views/HomeView.vue
```

---

## Atribusi data

Platform ini hanya agregator antarmuka visual.

- **Video CCTV** — Diskominfo Kota Bogor (`*.kotabogor.go.id`). Pantauan Bogor tidak
  merekam, menyimpan, atau mengubah isi siaran.
- **Prakiraan cuaca** — BMKG (`api.bmkg.go.id`), tingkat kelurahan. Angka yang ditampilkan
  adalah prakiraan, bukan pembacaan sensor di lokasi kamera.
- **Peta** — © OpenStreetMap, © CARTO.

Logo Jasa Marga ditampilkan sebagai rencana integrasi; belum ada feed Jasa Marga di data.

*Dibuat oleh **Bayu Praditya**.*
