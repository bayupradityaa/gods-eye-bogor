# Pantauan Bogor — Gods Eye Bogor

**[Live: pantauanbogor.netlify.app](https://pantauanbogor.netlify.app)**

Platform pemantauan kamera CCTV publik Kota Bogor. Satu halaman, 85 titik kamera dari
Diskominfo Kota Bogor, peta interaktif, prakiraan cuaca BMKG, dan status setiap feed yang
**diukur** — bukan diasumsikan.

---

## Prinsip yang dipegang

**Status kamera tidak pernah dikarang.** Tidak ada field status, timestamp, atau endpoint
kesehatan di sumber data. Satu-satunya sinyal nyata adalah apakah restreamer benar-benar
mengirim gambar saat halaman dibuka: setiap playlist HLS punya still frame `.jpg` di path
`/memfs/<uuid>` yang sama. Probe itu yang mengisi label **Aktif / Tidak aktif**, dan sebelum
probe selesai UI menampilkan **"Belum diperiksa"** — bukan "aktif". Jumlah feed aktif
dihitung di klien dan ditampilkan di navbar, hero, filter, dan footer.

**Keterbatasan data ditampilkan, bukan ditutupi.**

| Keterbatasan | Perlakuan di UI |
|---|---|
| Hanya 11 dari 85 kamera punya koordinat | Bagian peta menyebut "11 dari 85 kamera punya koordinat"; sisanya tetap ada di daftar |
| Hanya 4 dari 85 kamera punya kode `adm4` BMKG | Baris cuaca hanya muncul untuk kamera yang kode wilayahnya terdaftar |
| Tidak ada thumbnail per kamera | Pratinjau memakai still frame dari restreamer; saat tidak tersedia, kartu menyatakan kamera tidak mengirim gambar |

---

## Arsitektur

### Status terukur (`useCameraStatus`)
Probe `HEAD` ke still frame setiap kamera, pool 8 permintaan paralel, timeout 8 detik,
di-cache 5 menit dan disegarkan saat tab kembali fokus. Hasilnya menjadi satu sumber
kebenaran untuk kartu, marker peta, sidebar, filter status, dan penghitung di navbar.

### Satu implementasi HLS (`useHls`)
Satu composable dengan timeout yang dapat dikonfigurasi, satu retry senyap untuk kegagalan
jaringan yang dapat dipulihkan, dan pemetaan status yang jujur:
`connecting → online | offline | error`. `hls.js` di-*lazy load* dan hanya diunduh saat feed
pertama dibuka, jadi tidak masuk chunk awal.

### State bersama yang ringan
- `useCameras` memegang satu set state filter, hasil, dan sinkronisasi URL untuk seluruh
  aplikasi — bukan mendaftarkan watcher baru di setiap komponen yang memanggilnya.
- `useWeather` memberi state per komponen dengan cache bersama per `adm4`, ditambah
  deduplikasi request yang sedang berjalan, sehingga hero dan viewer tidak saling menimpa.
  Endpoint publik BMKG: `https://www.bmkg.go.id/publik/cuaca/<adm4>`.
- `useCameraMap` hanya menurunkan daftar kamera berkoordinat dari hasil filter yang sama.

### URL state
`?cam=<id>` untuk deep link kamera (langsung membuka viewer), ditambah `?q=` `?cat=` `?status=`
untuk pencarian dan filter — semuanya lewat History API tanpa router, sehingga sebuah
tampilan bisa dibagikan.

### Peta
Leaflet + Supercluster dengan ubin Esri Gray Canvas yang mengikuti mode gelap/terang. Marker
mengikuti hasil probe; cluster bisa diklik untuk memperbesar; marker bisa dijangkau keyboard
dan punya `title`/`alt` deskriptif. Bagian peta di-*lazy load* saat mendekati viewport.

### Tanpa scroll hijack
Tidak ada Lenis atau animasi entrance per elemen. Smooth scroll memakai perilaku native
(`scroll-behavior: smooth` + `scroll-margin-top`) yang otomatis mati untuk
`prefers-reduced-motion`. Scroll lock modal memakai penghitung referensi kecil di
`lib/scroll.ts`, sehingga dua dialog yang bertumpuk tidak saling membuka kunci.

### Cuaca BMKG
`adm4` per kelurahan, cache 3 jam di memori + `localStorage`, penjaga race-condition dengan
request id. Hanya ditampilkan untuk kamera yang memang punya lokasi.

### Aksesibilitas
`<h1>` nyata, landmark bernama, skip link, `role="dialog"` + `aria-modal` + focus trap pada
viewer, command palette, dan bottom sheet peta, Escape menutup modal, cincin fokus di semua
kontrol, `aria-pressed` pada chip filter dan favorit, target sentuh yang nyaman, kontras
warna memenuhi WCAG AA di kedua tema, dan `prefers-reduced-motion` dihormati.

### PWA
Manifest lengkap (`id`, `scope`, `start_url`, `display: standalone`, `lang: id`) dengan ikon
PNG 192/512 dan ikon maskable 512, `apple-touch-icon`, service worker Workbox yang
mem-precache aset build, serta tombol **Pasang app** saat browser menawarkan instalasi.

### Performa
- `hls.js` dan chunk peta dipisah dari bundle awal.
- Tailwind CSS v4 dengan token warna semantik (`@theme`) — tidak ada inline style warna di
  template.
- Font tunggal (Plus Jakarta Sans), gambar pratinjau `lazy` + `decoding="async"` + dimensi
  eksplisit.

---

## Tech stack

- **Framework:** Vue 3 (Composition API) + TypeScript
- **Build:** Vite 8 (Rolldown)
- **Styling:** Tailwind CSS v4 (token-first, lewat `@theme`)
- **Media:** HLS.js (lazy)
- **Peta:** Leaflet + Supercluster, ubin Esri
- **Ikon:** `@lucide/vue`
- **PWA:** `vite-plugin-pwa` + Workbox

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

Seluruh endpoint (restreamer, BMKG, ubin peta) bersifat publik dan tidak memerlukan variabel
lingkungan.

---

## Struktur

```
src/
├── components/
│   ├── cameras/    CameraCard, CameraGrid, CameraFilters, CameraSearch, CameraViewer
│   ├── hero/       HeroSection
│   ├── layout/     Navbar, BottomNav, Footer
│   ├── map/        CameraMap, MapEngine, MapSidebar, CameraPreview
│   ├── monitoring/ MyMonitoring
│   ├── ui/         StatusPill, SectionHeading, CommandPalette
│   └── weather/    WeatherReadout
├── composables/    useCameras, useCameraMap, useCameraStatus, useHls, useWeather,
│                   useTheme, useCameraPreferences, usePwaInstall
├── data/cameras.ts 85 catatan kamera statis
├── lib/            utils (snapshotUrl, cameraName, formatCoords, label status), weather, scroll
└── views/HomeView.vue
```

---

## Atribusi data

Platform ini hanya agregator antarmuka visual.

- **Video CCTV** — Diskominfo Kota Bogor (`*.kotabogor.go.id`). Pantauan Bogor tidak
  merekam, menyimpan, atau mengubah isi siaran.
- **Prakiraan cuaca** — BMKG (`www.bmkg.go.id`), tingkat kelurahan. Angka yang ditampilkan
  adalah prakiraan, bukan pembacaan sensor di lokasi kamera.
- **Peta** — Ubin © Esri, HERE, Garmin; © OpenStreetMap contributors.

*Dibuat oleh **Bayu Praditya**.*
