# Master Specification & Flow Mockup: Virtual Photobooth

> **Catatan branch `trial/aprilivia`:** dokumen ini adalah catatan sistem **PRODUKSI** (photobooth.iqbalfauzan.my.id, slug `iqbal-aprilivia`) dan sengaja tidak diubah. Untuk versi trial (aprilivia.iqbalfauzan.my.id/photobooth, slug `aprilivia-iqbal`, urutan nama "Aprilivia & Iqbal", palet sage) lihat `deploy/trial/README.md` dan `docs/THEME_STATIONERY_GOLD.md`.

**Repository GitHub:** `https://github.com/iqbalfau/<nama-repo-photobooth>`

**Domain & Subdomain Target:** `photobooth.iqbalfauzan.my.id`

**Storage & Database Account:** Google Drive (`samata.space@gmail.com`) via Google Drive API (OAuth 2.0)

**UI Styling Stack:** Tailwind CSS (Mobile-First) + HTML5 `<canvas>` + Aset Bingkai PNG dari Figma

## 1. Klarifikasi Peran Platform & Prinsip Anti-Error

* **GitHub (`iqbalfau`):** Menyimpan *source code*, aset statis, serta konfigurasi *build/CI*. Kredensial OAuth2 (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`) dan kredensial/PIN admin **tidak boleh** dimasukkan ke kode atau repo publik; wajib disimpan sebagai *Environment Variables* di *runtime hosting*.

* **Runtime Hosting & Domain `iqbalfauzan.my.id`:** Aplikasi Next.js dijalankan di lingkungan *hosting* yang terhubung ke `photobooth.iqbalfauzan.my.id` dengan HTTPS aktif (`SSL/TLS` valid). HTTPS wajib agar browser mengizinkan akses kamera (`navigator.mediaDevices.getUserMedia`) dan mikrofon (`MediaRecorder`).

* **Google Drive (`samata.space@gmail.com`) sebagai Storage & JSON DB:**

  * File foto (`.jpg`) dan rekaman suara (`.webm` / `.mp4` / `.m4a`) disimpan ke folder khusus di Google Drive `samata.space@gmail.com`.

  * Metadata acara dan kenangan disimpan dalam file JSON (`events_db.json` dan `memories_db.json`) di folder Drive yang sama.

  * **Aturan Moderasi Default:** Foto & audio yang diunggah tamu **langsung tampil** di galeri (`isApproved: true` secara default), namun tetap dapat disembunyikan/dihapus oleh admin melalui endpoint terproteksi.

## 2. Finalisasi Detail Sistem & Strategi Pencegahan Error

### A. Keamanan Akses Admin & Moderasi

* **Proteksi Endpoint Moderasi:** Semua aksi moderasi (`hide`, `unhide`, `delete` pada `memories_db.json`) wajib melalui verifikasi kredensial/token admin di sisi server (menggunakan `ADMIN_SECRET` / PIN di *environment variables* dan *HTTP-only cookie* atau *bearer header*), bukan mengandalkan validasi di *client* saja.

* **Isolasi Akses Tamu:** Tamu publik hanya dapat mengakses endpoint baca galeri (`GET /api/gallery`), pemutar audio (`GET /api/audio/[id]`), dan unggah kenangan baru (`POST /api/upload`). Tamu tidak memiliki hak mengubah status moderasi atau menghapus entri milik orang lain.

### B. Struktur Folder & Konvensi Penamaan File di Google Drive

Agar arsip mudah ditelusuri dan diunduh pasca-acara di akun `samata.space@gmail.com`, gunakan struktur dan format penamaan standar berikut:

```
Google Drive (samata.space@gmail.com)/
└── Photobooth_IqbalFauzan/
    ├── events_db.json
    └── <event-slug>/
        ├── memories_db.json
        ├── photos/
        │   └── 20260701_101502_Iqbal-Fauzan_mem1750000001.jpg
        └── audios/
            └── 20260701_101502_Iqbal-Fauzan_mem1750000001.webm

```

* **Format Nama File:** `<YYYYMMDD>_<HHmmss>_<NamaTamuSanitized>_<ShortId>.<ext>`

  * `<NamaTamuSanitized>` dibersihkan dari karakter aneh/spasi berlebih (maksimal 24 karakter, misalnya `Iqbal Fauzan` -> `Iqbal-Fauzan`).

  * Ekstensi `<ext>` pada file audio disesuaikan dengan hasil `MediaRecorder` (`webm`, `mp4`, atau `m4a`).

### C. Penanganan Error Upload & Retry Tanpa Kehilangan Data

* **State Tetap Tersimpan Saat Gagal Kirim:** Hasil foto gabungan (`Blob` / `File` JPEG) dan rekaman suara (`Blob` audio) tetap disimpan di *state* memori/komponen selama di layar *Review & Upload*. Jika `POST /api/upload` gagal karena jaringan terputus atau *timeout*, sistem menampilkan pesan error yang jelas dan tombol **"Coba Kirim Ulang"** tanpa memaksa tamu mengulang sesi foto dari awal.

* **Validasi Payload & Rate Limit Server:**

  * Batasi ukuran maksimum file foto (misalnya maksimal `2 MB` setelah kompresi *client*) dan audio (misalnya maksimal `5 MB` / durasi maksimal 30 detik).

  * Terapkan *rate limit* per IP/sesi pada `POST /api/upload` untuk mencegah spam unggahan beruntun, ditambah *cooldown* 3 menit di *client* (`localStorage`) pada layar sukses.

### D. Penanganan Error Teknis Lainnya

1. **Race Condition saat Banyak Tamu Upload Bersamaan:**

   * Proses baca-ubah-tulis `memories_db.json` di server dibungkus antrean berurutan (*write lock/queue* per `eventSlug`) sehingga unggahan tamu yang masuk hampir bersamaan tidak saling menimpa.

2. **Error Format Audio Beda Browser (iOS Safari vs Android Chrome):**

   * Deteksi `mimeType` aktif pada `MediaRecorder` (`audio/webm;codecs=opus`, `audio/mp4`, atau `audio/aac`), simpan ekstensi file sesuai tipe aslinya saat *upload* ke Google Drive, dan kembalikan header `Content-Type` yang sesuai pada endpoint `/api/audio/[id]`.

3. **Error Hotlinking / Gagal Muat Gambar dari Google Drive:**

   * Jangan memakai URL `drive.google.com/uc?export=view`. Gunakan endpoint thumbnail resmi:

     * Galeri / Kartu: `https://drive.google.com/thumbnail?id={photoDriveId}&sz=w800`

     * Modal / Layar Penuh: `https://drive.google.com/thumbnail?id={photoDriveId}&sz=w1600`

4. **Error Izin Kamera atau Mikrofon Ditolak:**

   * Tampilkan panduan langkah mengaktifkan izin di *browser* serta tombol coba ulang; untuk audio, sediakan opsi kirim tanpa rekaman suara agar tamu tetap bisa menyelesaikan alur.

## 3. Patokan Layout Bingkai di Figma (Frame Template Spec)

Untuk seluruh **UI aplikasi web**, gunakan **Tailwind CSS** langsung. Untuk **bingkai foto (`public/frames/*.png`)**, rancang di **Figma** menggunakan patokan ukuran dan koordinat berikut agar pemetaan ke HTML5 `<canvas>` presisi tanpa distorsi.

### Aturan Dasar Desain di Figma

* **Satuan:** Pixel (`px`), `0,0` berada di pojok kiri atas *frame*.

* **Area Foto (Slot):** Buat *frame/rectangle* sebagai penanda posisi foto di Figma, catat nilai **`X`, `Y`, `Width`, `Height`** dari panel kanan Figma, lalu **kosongkan/transparankan area foto** tersebut saat mengekspor PNG *overlay* (atau jika ingin bagian tepi foto tertutup ornamen bunga/teks, ekspor *overlay* dengan bagian tengah transparan).

* **Ekspor:** Export sebagai **PNG (`1x` sesuai ukuran kanvas)** agar ukuran file tetap ringan dan *coordinate* piksel di Figma sama persis dengan piksel `<canvas>`.

### Patokan Preset Ukuran & Koordinat Frame

#### Preset A: 2-Photo Strip (`1080 x 1620 px`, Rasio `2:3`)

Cocok untuk *photo strip* dua pose vertikal dengan header & footer ucapan/nama acara.

```
{
  "id": "frame-2strip-1080x1620",
  "name": "Classic 2-Strip",
  "overlayUrl": "/frames/frame-2strip-1080x1620.png",
  "canvasWidth": 1080,
  "canvasHeight": 1620,
  "slots": [
    { "x": 110, "y": 190, "width": 860, "height": 560 },
    { "x": 110, "y": 790, "width": 860, "height": 560 }
  ]
}

```

* **Patokan Area Figma:**

  * Header dekoratif / judul acara: `y: 0` s.d. `170` (`height: 170px`).

  * Slot Foto 1: `X: 110`, `Y: 190`, `W: 860`, `H: 560` (rasio slot `~1.53:1`).

  * Jarak antar foto: `40px` (`y: 750` s.d. `790`).

  * Slot Foto 2: `X: 110`, `Y: 790`, `W: 860`, `H: 560`.

  * Footer nama mempelai / tanggal / ornamen: `y: 1370` s.d. `1620` (`height: 250px`).

#### Preset B: 3-Photo Strip Vertikal (`1080 x 1920 px`, Rasio `9:16`)

Cocok untuk *photo strip* tiga pose ala *photobooth* klasik.

```
{
  "id": "frame-3strip-1080x1920",
  "name": "Editorial 3-Strip",
  "overlayUrl": "/frames/frame-3strip-1080x1920.png",
  "canvasWidth": 1080,
  "canvasHeight": 1920,
  "slots": [
    { "x": 140, "y": 160, "width": 800, "height": 470 },
    { "x": 140, "y": 660, "width": 800, "height": 470 },
    { "x": 140, "y": 1160, "width": 800, "height": 470 }
  ]
}

```

* **Patokan Area Figma:**

  * Header: `y: 0` s.d. `140`.

  * 3 Slot Foto berurutan masing-masing `W: 800`, `H: 470`, `X: 140`, dengan jarak vertikal `30px` antar slot.

  * Footer: `y: 1650` s.d. `1920`.

#### Preset C: Single Portrait (`1080 x 1350 px`, Rasio `4:5`)

Cocok untuk satu foto utama dengan bingkai ornamen di sekelilingnya.

```
{
  "id": "frame-single-1080x1350",
  "name": "Single Portrait",
  "overlayUrl": "/frames/frame-single-1080x1350.png",
  "canvasWidth": 1080,
  "canvasHeight": 1350,
  "slots": [
    { "x": 90, "y": 150, "width": 900, "height": 960 }
  ]
}

```

* **Patokan Area Figma:**

  * Header: `y: 0` s.d. `130`.

  * Slot Foto Utama: `X: 90`, `Y: 150`, `W: 900`, `H: 960`.

  * Footer: `y: 1130` s.d. `1350`.

## 4. Visual Mockup Alur Pengguna & Flow "Jelajahi Kenangan"

### A. Alur Utama (Step 1 – Step 8)

```
+-----------------------+      +-----------------------+      +-----------------------+
|   STEP 1: SPLASH      |      |   STEP 2: COVER       |      |   STEP 3: IDENTITAS   |
|  (Amplop Pembuka)     |      |  (Halaman Sambutan)   |      |  (Input Nama Tamu)    |
+-----------------------+      +-----------------------+      +-----------------------+
|   WEDDING MEMORIES    |      |   WEDDING MEMORIES    |      | <-- WEDDING MEMORIES  |
|   Iqbal & Aprilivia   |      |   Iqbal & Aprilivia   |      |   Iqbal & Aprilivia   |
|     +-----------+     | Tap  |  +-----------------+  | Btn  |      DARI SIAPA       |
|     | \   A   / |     | ===> |  |  [Foto Couple]  |  | ===> |    KENANGAN INI?      |
|     |  \ ( ) /  |     |      |  | 10 JANUARI 2027 |  |      |  [ Nama kamu...    ]  |
|     +-----------+     |      |  +-----------------+  |      |  [    SELANJUTNYA    ] |
|  KETUK UNTUK MEMBUKA  |      | [  TAMBAHKAN MOMEN  ] |      +-----------------------+
+-----------------------+      |   Jelajahi Kenangan   |                  |
                               +-----------------------+                  v
+-----------------------+      +-----------------------+      +-----------------------+
|  STEP 6: VOICE NOTE   |      |   STEP 5: KAMERA      |      |  STEP 4: PILIH FRAME  |
|  (Rekam Ucapan Audio) |      |  (Live Capture & Mix) |      |  (Carousel Template)  |
+-----------------------+      +-----------------------+      +-----------------------+
| <-- WEDDING MEMORIES  |      | <-- WEDDING MEMORIES  |      | <-- WEDDING MEMORIES  |
|    UNTUK MEMPELAI     |      |  +-----------------+  |      |      +---------+      |
| "Sampaikan harapan.." | Done |  |   (Live Cam)    |  | Pick |      | [Slot1] |      |
|  ||l||l|||l||l||l||   | <=== |  |  3 - 2 - 1      |  | <=== |      | [Slot2] |      |
|         00:06         |      |  +-----------------+  |      |      +---------+      |
| [ BAGIKAN MOMEN ... ] |      |  [Thumb1] [Thumb2]    |      | [   PILIH BINGKAI   ] |
+-----------------------+      | [      LANJUT       ] |      +-----------------------+
            |                  +-----------------------+
            v
+-----------------------+      +-----------------------+
| STEP 7: PREVIEW & MIX |      |  STEP 8: SUKSES       |
| (Canvas Render+Audio) |      | (Cooldown & Download) |
+-----------------------+      +-----------------------+
|      +---------+      |      | [Cooldown 02:57]      |
|      | [Foto1] |      | Post |      +---------+      |
|      | [Foto2] |      | ===> |      | [Foto1] |      |
|      +---------+      |      |      | [Foto2] |      |
|  [ |> 00:06 ||l||l| ] |      |      +---------+      |
| [ BAGIKAN MOMEN ... ] |      | [  UNDUH SOFTFILE   ] |
|     Rekam Ulang       |      |   Jelajahi Kenangan   |
+-----------------------+      +-----------------------+

```

### B. Flow Lengkap "Jelajahi Kenangan" (Galeri Tamu)

Dapat diakses dari **Step 2 (Cover)** maupun **Step 8 (Layar Sukses)** melalui tombol **JELAJAHI KENANGAN**:

```
[Klik "JELAJAHI KENANGAN"]
       │
       ▼
1. Request Data Galeri (GET /api/gallery?slug=<event-slug>&page=1&limit=12)
       │  ├─ Cek cache memori server (TTL 15 detik)
       │  └─ Jika cache kosong/kedaluwarsa ➔ baca memories_db.json dari Google Drive
       ▼
2. Render Grid Galeri (Tailwind CSS)
       │  ├─ Filter item dengan isApproved === true
       │  ├─ Tampilkan kartu: foto (thumbnail w800), nama tamu, badge/tombol play audio (jika ada)
       │  └─ Tombol "Muat Lebih Banyak" jika masih ada halaman berikutnya
       ▼
3. Klik Salah Satu Kartu ➔ Buka Modal Detail Kenangan
       │  ├─ Tampilkan foto ukuran besar (w1600) + nama tamu + waktu
       │  ├─ Pemutar Audio Ucapan (/api/audio/[audioDriveId]) jika tamu merekam suara
       │  ├─ Tombol "Unduh Foto" & tombol "Tambah Momenmu" (kembali ke flow foto)
       │  └─ Tombol tutup modal untuk kembali ke grid

```

## 5. Skema Data JSON di Google Drive (`samata.space@gmail.com`)

### A. `events_db.json` (Di Folder Root Drive)

```
[
  {
    "id": "evt-001",
    "slug": "iqbal-aprilivia",
    "title": "Wedding Memories: Iqbal & Aprilivia",
    "eventDate": "10 JANUARI 2027",
    "quote": "Abadikan setiap momen indah dan ciptakan kenangan bersama",
    "theme": {
      "bgPrimary": "#5C161D",
      "bgSurface": "#F6EFE8",
      "accent": "#8F242E",
      "textOnDark": "#F6EFE8",
      "textOnLight": "#2A1215"
    },
    "coverImageUrl": "/images/cover-default.jpg",
    "driveFolderId": "<ID_FOLDER_EVENT_DI_DRIVE>",
    "photosFolderId": "<ID_FOLDER_PHOTOS_DI_DRIVE>",
    "audiosFolderId": "<ID_FOLDER_AUDIOS_DI_DRIVE>",
    "memoriesJsonFileId": "<ID_FILE_MEMORIES_JSON_DI_DRIVE>",
    "isActive": true
  }
]

```

### B. `memories_db.json` (Di Folder Masing-Masing Acara)

```
[
  {
    "id": "mem-1750000001",
    "eventSlug": "iqbal-aprilivia",
    "guestName": "Nama Tamu",
    "frameId": "frame-2strip-1080x1620",
    "photoDriveId": "<FILE_ID_FOTO_DI_DRIVE>",
    "audioDriveId": "<FILE_ID_AUDIO_DI_DRIVE_ATAU_NULL>",
    "audioMimeType": "audio/webm",
    "isApproved": true,
    "createdAt": "2026-07-01T10:15:00.000Z"
  }
]

```

## 6. Struktur Proyek (`github.com/iqbalfau`)

```
virtual-photobooth/
├── public/
│   ├── frames/                         # Ekspor PNG bingkai dari Figma
│   │   ├── frame-2strip-1080x1620.png
│   │   ├── frame-3strip-1080x1920.png
│   │   └── frame-single-1080x1350.png
│   └── images/
│       └── cover-default.jpg
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── upload/route.ts         # Upload foto & audio ke Drive + update memories_db.json
│   │   │   ├── gallery/route.ts        # Ambil data galeri (cached) & pagination
│   │   │   ├── audio/[id]/route.ts     # Stream audio dari Google Drive
│   │   │   └── admin/moderate/route.ts # Hide/unhide item di memories_db.json (terproteksi)
│   │   ├── [slug]/
│   │   │   └── page.tsx                # Controller 8-Step Flow & Galeri "Jelajahi Kenangan"
│   │   └── admin/
│   │       └── page.tsx                # Panel moderasi & info QR acara
│   ├── components/
│   │   ├── steps/
│   │   │   ├── Step1Splash.tsx
│   │   │   ├── Step2Cover.tsx
│   │   │   ├── Step3Name.tsx
│   │   │   ├── Step4Frame.tsx
│   │   │   ├── Step5Camera.tsx
│   │   │   ├── Step6Audio.tsx
│   │   │   ├── Step7Review.tsx
│   │   │   └── Step8Success.tsx
│   │   └── gallery/
│   │       ├── GalleryView.tsx
│   │       └── MemoryDetailModal.tsx
│   ├── lib/
│   │   ├── drive.ts                    # OAuth2 samata.space@gmail.com + helper upload/stream
│   │   ├── driveDb.ts                  # Baca/tulis JSON + mutex antrean + cache TTL
│   │   ├── canvasMerge.ts              # Center-crop ke slot Figma + render overlay PNG
│   │   └── frameConfig.ts              # Definisi ukuran kanvas & koordinat slot Figma
│   └── types/
│       └── booth.ts
├── .env.example
├── .gitignore
└── package.json

```