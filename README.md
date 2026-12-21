# Pantauan Bogor — Gods Eye Bogor

**[Live: pantauanbogor.netlify.app](https://pantauanbogor.netlify.app)**

Platform pemantauan kamera CCTV publik wilayah Bogor: **85 kamera Kota Bogor** (Diskominfo Kota
Bogor) dan **30 kamera Kabupaten Bogor** (Dinas Perhubungan Kabupaten Bogor, ITS/ATCS) dalam
satu halaman. Peta interaktif, prakiraan cuaca BMKG, dan status setiap feed yang **diukur** —
bukan diasumsikan.

---

## Prinsip yang dipegang

**Status kamera tidak pernah dikarang.** Tidak ada field status, timestamp, atau endpoint
kesehatan di sumber data. Satu-satunya sinyal nyata adalah apakah sumber benar-benar mengirim
gambar saat halaman dibuka:

- **Kota Bogor** — setiap playlist HLS restreamer Diskominfo punya still frame `.jpg` di path
  `/memfs/<uuid>` yang sama. Probe memakai `HEAD` ke still frame tersebut; `200` berarti aktif.
- **Kabupaten Bogor** — portal ITS Dishub hanya mempublikasikan playlist HLS (`index.m3u8`)
  tanpa still frame. Probe memakai `GET` ke playlist dan mensyaratkan respons `200` bertipe
  `mpegurl`; jumlah kamera yang aktif mengikuti kondisi sumber saat ini.

Sebelum probe selesai, UI menampilkan **"Belum diperiksa"** — bukan "aktif". Jumlah feed aktif
dihitung di klien dan ditampilkan di navbar, hero, filter, dan footer.

**Keterbatasan data ditampilkan, bukan ditutupi.**

| Keterbatasan | Perlakuan di UI |
|---|---|
| Hanya 41 dari 115 kamera punya koordinat (11 Kota + 30 Kabupaten) | Bagian peta menyebut angka pastinya; kamera tanpa koordinat tetap ada di daftar |
| Hanya 4 dari 115 kamera punya kode `adm4` BMKG | Baris cuaca hanya muncul untuk kamera yang kode wilayahnya terdaftar |
| Kamera Kabupaten tidak punya still frame | Kartu menampilkan penanda **"Siaran langsung"** (tanpa gambar) saat aktif, dan membuka viewer akan memutar HLS-nya |
| Sebagian kamera tidak aktif | Tetap ditampilkan dengan status terukur **"Tidak aktif"** |

Tidak ada angka, lokasi, koordinat, atau status yang dibuat-buat.

---

## Arsitektur

### Status terukur (`useCameraStatus`)
Probe per kamera dalam pool 8 permintaan paralel, timeout 8 detik, di-cache 5 menit dan
disegarkan saat tab kembali fokus. Hasilnya menjadi satu sumber kebenaran untuk kartu, marker
peta, sidebar, filter status, dan penghitung di navbar.

### Satu implementasi HLS (`useHls`)
Satu composable dengan timeout yang dapat dikonfigurasi, satu retry senyap untuk kegagalan
jaringan yang dapat dipulihkan, dan pemetaan status yang jujur:
`connecting → online | offline | error`. `hls.js` di-*lazy load* dan hanya diunduh saat feed
pertama dibuka, jadi tidak masuk chunk awal.

### Data dua wilayah
- `src/data/cameras.ts` — 85 kamera Diskominfo Kota Bogor dengan area `"Kota Bogor"`.
- `src/data/cameras-kab.ts` — 30 kamera Dinas Perhubungan Kabupaten Bogor di 10 simpang/lokasi
  (Sentul, Pemda, PDAM, Cibinong, Cikaret, Ciawi, Gadog, Kantor Dishub, Taman Safari,
  Bappenda) dengan area `"Kabupaten Bogor"`. Stream memakai ID perangkat resmi
  (`https://itscctv-dishub.bogorkab.go.id/stream/<ID>/index.m3u8`) dan koordinat lokasi dari
  portal ITS.
- Filter **Wilayah** (Semua / Kota Bogor / Kabupaten Bogor) tersedia di UI dan URL
  (`?area=kota|kabupaten`).

### State bersama yang ringan
- `useCameras` memegang satu set state filter (wilayah, kategori, status, pencarian), hasil,
  dan sinkronisasi URL untuk seluruh aplikasi — bukan mendaftarkan watcher baru di setiap
  komponen yang memanggilnya.
- `useWeather` memberi state per komponen dengan cache bersama per `adm4`, ditambah
  deduplikasi request yang sedang berjalan, sehingga hero dan viewer tidak saling menimpa.
  Endpoint publik BMKG: `https://www.bmkg.go.id/publik/cuaca/<adm4>`.
- `useCameraMap` hanya menurunkan daftar kamera berkoordinat dari hasil filter yang sama.

### URL state
`?cam=<id>` untuk deep link kamera (langsung membuka viewer), ditambah `?area=` `?q=` `?cat=`
`?status=` untuk filter — semuanya lewat History API tanpa router, sehingga sebuah tampilan
bisa dibagikan.

### Peta
Leaflet + Supercluster dengan ubin Esri Gray Canvas yang mengikuti mode gelap/terang. Kamera
yang berbagi koordinat sumber yang sama (beberapa kamera di satu simpang) disebar sedikit
**hanya pada tampilan marker** agar masing-masing bisa diklik; koordinat di data dan viewer
tetap persis dari sumber. Marker mengikuti hasil probe dan disegarkan saat jawaban probe masuk.
Bagian peta di-*lazy load* saat mendekati viewport.

### Tampilan dan gerak
- Palet "hujan tropis": tinta hijau-kebiruan, aqua untuk interaksi, amber sebagai aksen sinyal;
  ground berubah di batas bagian (hero, peta, footer).
- Tipografi: Plus Jakarta Sans untuk UI, Instrument Serif italic untuk kata aksen di judul dan
  pernyataan penutup.
- Motion: entrance hero (line mask + monitor) dan reveal lembut saat scroll memakai CSS
  *scroll-driven animation*; bilah progres baca di navbar memakai `scroll()` timeline. Tanpa
  JavaScript tambahan, tanpa scroll hijack, dan semuanya mati untuk `prefers-reduced-motion`
  (konten tetap terlihat di browser tanpa dukungan timeline).
- Scroll lock modal memakai penghitung referensi kecil di `lib/scroll.ts`.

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
- Dua keluarga font (Plus Jakarta Sans + Instrument Serif italic), gambar pratinjau `lazy` +
  `decoding="async"` + dimensi eksplisit.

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

Seluruh endpoint (restreamer, ITS Dishub Kabupaten Bogor, BMKG, ubin peta) bersifat publik dan
tidak memerlukan variabel lingkungan.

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
├── data/           cameras.ts (85 Kota Bogor), cameras-kab.ts (30 Kabupaten Bogor)
├── lib/            utils (snapshotUrl, cameraName, formatCoords, label status), weather, scroll
└── views/HomeView.vue
```

---

## Atribusi data

Platform ini hanya agregator antarmuka visual.

- **Video CCTV Kota Bogor** — Diskominfo Kota Bogor (`*.kotabogor.go.id`). Pantauan Bogor
  tidak merekam, menyimpan, atau mengubah isi siaran.
- **Video CCTV Kabupaten Bogor** — Dinas Perhubungan Kabupaten Bogor melalui portal ITS CCTV
  (`itscctv-dishub.bogorkab.go.id`). Nama kamera, koordinat lokasi, dan ID stream berasal dari
  inventaris publik portal tersebut; video diputar langsung dari host resminya.
- **Prakiraan cuaca** — BMKG (`www.bmkg.go.id`), tingkat kelurahan. Angka yang ditampilkan
  adalah prakiraan, bukan pembacaan sensor di lokasi kamera.
- **Peta** — Ubin © Esri, HERE, Garmin; © OpenStreetMap contributors.

*Dibuat oleh **Bayu Praditya**.*
