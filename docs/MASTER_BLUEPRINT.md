# Master Blueprint — Virtual Photobooth

> **Catatan branch `trial/aprilivia`:** dokumen ini adalah catatan sistem **PRODUKSI** (photobooth.iqbalfauzan.my.id, slug `iqbal-aprilivia`) dan sengaja tidak diubah. Untuk versi trial (aprilivia.iqbalfauzan.my.id/photobooth, slug `aprilivia-iqbal`, urutan nama "Aprilivia & Iqbal", palet sage) lihat `deploy/trial/README.md` dan `docs/THEME_STATIONERY_GOLD.md`.

> Dokumen induk: cara kerja sistem secara menyeluruh, peta komponen, sistem desain, operasional, dan **daftar PR yang harus dikerjakan** sampai hari H.
>
> - Acara aktif: **Intimate Wedding Iqbal Fauzan & Aprilivia Ipara Suryana** (`iqbal-aprilivia`)
> - Tanggal: Minggu, 10 Januari 2027 · Garut · Akad 08.00–10.00 WIB
> - Domain: `https://photobooth.iqbalfauzan.my.id`
> - Status per 13 Desember 2026 (H-28): PR #1 dan PR #2 (tema stationery-gold) sudah di-merge ke `main`.
>
> Dokumen terkait:
> - `docs/THEME_STATIONERY_GOLD.md`: detail tema, kontras, checklist HP
> - `RUNBOOK_HARI_H.md`: operasional hari H
> - `CHANGELOG_PRE_EVENT.md`: riwayat perbaikan
> - `master_specification...md`: spesifikasi awal

---

## Daftar isi

1. [Ringkasan sistem](#1-ringkasan-sistem)
2. [Arsitektur](#2-arsitektur)
3. [Model data (Google Drive sebagai database)](#3-model-data-google-drive-sebagai-database)
4. [Alur tamu (BoothFlow) langkah demi langkah](#4-alur-tamu-boothflow-langkah-demi-langkah)
5. [API server](#5-api-server)
6. [Panel admin](#6-panel-admin)
7. [Pustaka inti (`src/lib`)](#7-pustaka-inti-srclib)
8. [Peta komponen UI](#8-peta-komponen-ui)
9. [Sistem desain](#9-sistem-desain)
10. [Aset statis dan bingkai](#10-aset-statis-dan-bingkai)
11. [Keamanan dan privasi](#11-keamanan-dan-privasi)
12. [Performa dan caching](#12-performa-dan-caching)
13. [Konfigurasi (environment variables)](#13-konfigurasi-environment-variables)
14. [Skrip dan tooling](#14-skrip-dan-tooling)
15. [Deploy dan infrastruktur](#15-deploy-dan-infrastruktur)
16. [Status pengujian](#16-status-pengujian)
17. [Zona terlarang (aturan perubahan)](#17-zona-terlarang-aturan-perubahan)
18. [Risiko dan utang teknis yang diketahui](#18-risiko-dan-utang-teknis-yang-diketahui)
19. [Roadmap PR (detail)](#19-roadmap-pr-detail)
20. [Timeline menuju hari H](#20-timeline-menuju-hari-h)

---

## 1. Ringkasan sistem

Virtual Photobooth adalah web app (tanpa instalasi) yang dibuka tamu lewat QR code. Alurnya:

1. Tamu mengisi nama.
2. Tamu memilih bingkai.
3. Tamu mengambil 1–3 foto dengan kamera HP.
4. Tamu boleh merekam pesan suara hingga 30 detik.
5. Hasilnya digabung jadi satu JPEG berbingkai.
6. JPEG diunggah ke Google Drive milik penyelenggara.

Semua kenangan tampil di galeri publik per acara. Admin dapat menyembunyikan atau menghapus kenangan.

| Aspek | Pilihan |
|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 3.4 + CSS variables, ikon `lucide-react` |
| Pemrosesan gambar server | `sharp` (thumbnail; generator aset) |
| Penyimpanan dan DB | Google Drive API v3 (OAuth refresh token), file JSON |
| Runtime | `output: "standalone"`, Docker (node:22-alpine) |
| Hosting | Mini PC/NUC + Docker Desktop + Cloudflare Tunnel |
| Dependensi runtime | hanya `next`, `react`, `react-dom`, `lucide-react`, `sharp` |

Prinsip desain sistem:

- **Tanpa database server.** Drive menyimpan file sekaligus menjadi DB JSON. Murah, dan data langsung dimiliki penyelenggara.
- **Klien melakukan pekerjaan berat.** Crop, mirror, merge bingkai, kompresi, dan normalisasi audio dikerjakan di HP tamu. Server hanya memvalidasi lalu meneruskan ke Drive.
- **Upload tahan gagal.** Draft tetap di memori. Idempotency key mencegah duplikat. Retry tidak menghapus foto.
- **File Drive tidak pernah publik.** Semua akses lewat proxy `/api/photo` dan `/api/audio` dengan pemeriksaan kepemilikan.

---

## 2. Arsitektur

```mermaid
flowchart LR
  subgraph HP_Tamu["HP tamu (browser)"]
    BF[BoothFlow<br/>Step1..Step8]
    CM[canvasMerge<br/>merge + kompres]
    MU[mediaUtils<br/>kamera + mic + WAV]
    UC[uploadClient<br/>XHR + idempotency]
    GV[GalleryView]
  end

  subgraph Server["Server Next.js (Docker di NUC)"]
    PG["/[slug] page (SSR metadata)"]
    UP["/api/upload"]
    GA["/api/gallery"]
    PH["/api/photo/[id]"]
    AU["/api/audio/[id]"]
    AD["/api/admin/*"]
    HE["/api/health"]
    DB[driveDb<br/>cache + antrean tulis]
    DR[drive<br/>OAuth + REST]
    TC[(.cache/thumbs<br/>disk 500 MB)]
  end

  subgraph Drive["Google Drive"]
    EDB[(events_db.json)]
    MDB[(memories.json per acara)]
    PF[/folder foto/]
    AF[/folder audio/]
    BK[/backup harian x7/]
  end

  CF[Cloudflare Tunnel + CDN]

  HP_Tamu -- HTTPS --> CF --> Server
  BF --> MU --> CM --> UC --> UP
  GV --> GA
  GV --> PH
  GV --> AU
  UP --> DB
  GA --> DB
  PH --> DB
  AU --> DB
  AD --> DB
  DB --> DR --> Drive
  PH --> TC
```

Lapisan:

| Lapisan | Lokasi | Tanggung jawab |
|---|---|---|
| Routing halaman | `src/app/page.tsx`, `src/app/[slug]/page.tsx`, `src/app/admin/page.tsx` | Redirect root, metadata OG/WA, halaman admin |
| UI tamu | `src/components/BoothFlow.tsx`, `steps/*`, `gallery/*`, `ui/*` | Alur 8 langkah dan galeri |
| Logika klien | `src/lib/{canvasMerge,mediaUtils,uploadClient,draftStore,frameConfig}.ts` | Media, merge, upload |
| API | `src/app/api/**` | Validasi, rate limit, proxy file |
| Akses data | `src/lib/{driveDb,drive}.ts` | Cache, antrean tulis, REST Drive |
| Tema | `src/lib/themePresets.ts`, `globals.css`, `tailwind.config.ts` | Preset visual per acara |

---

## 3. Model data (Google Drive sebagai database)

### 3.1 Struktur folder Drive

```
GOOGLE_DRIVE_ROOT_FOLDER_ID/
├── events_db.json                     ← daftar EventRecord (GOOGLE_EVENTS_DB_FILE_ID)
└── <folder acara> (driveFolderId)
    ├── memories.json                  ← MemoryRecord[] (memoriesJsonFileId)
    ├── memories_db.backup-YYYY-MM-DD.json  (maks 7, otomatis)
    ├── photos/   (photosFolderId)     ← 20270110_083012_Nama-Tamu_mem-<ts>-<hex>.jpg
    └── audios/   (audiosFolderId)     ← ...wav | .webm | .m4a | .aac
```

### 3.2 `EventRecord` (`src/types/booth.ts`)

| Field | Wajib | Keterangan |
|---|---|---|
| `id`, `slug`, `title`, `eventDate`, `quote` | ya | `slug` harus cocok dengan `^[a-z0-9-]{1,64}$` |
| `theme` {`bgPrimary`, `bgSurface`, `accent`, `textOnDark`, `textOnLight`} | ya | Warna inline; `bgSurface` juga menjadi latar canvas merge |
| `coverImageUrl` | ya | mis. `/images/cover-default.jpg` |
| `driveFolderId`, `photosFolderId`, `audiosFolderId`, `memoriesJsonFileId` | ya | ID yang diawali `<` dianggap belum dikonfigurasi, sehingga upload ditolak (500, log saja) |
| `isActive` | ya | `false` membuat acara 404 untuk tamu, galeri, dan upload |
| `themePreset` | opsional | mis. `"stationery-gold"`. Tanpa field ini dipakai fallback per slug |
| `coupleShortName`, `coupleFullNames`, `eventLabel`, `location`, `schedule`, `welcomeMessage` | opsional | Teks undangan. Tanpa field ini dipakai `EVENT_TEXT_FALLBACKS` di `eventInfo.ts` |

Contoh lengkap untuk acara ini ada di `docs/EVENT_IQBAL_APRILIVIA.json`.

### 3.3 `MemoryRecord`

| Field | Keterangan |
|---|---|
| `id` | `mem-<epochMs>-<4hex>` |
| `eventSlug`, `guestName` (maks 60), `frameId` | dari form |
| `photoDriveId` | ID file JPEG di Drive |
| `audioDriveId`, `audioMimeType` | `null` bila tanpa suara |
| `isApproved` | default `true` (langsung tampil); admin bisa `hide` |
| `createdAt` | ISO 8601 UTC |

Nama file di Drive memakai zona waktu `Asia/Jakarta`.

### 3.4 Siklus hidup data

```mermaid
stateDiagram-v2
  [*] --> Draft: tamu mulai sesi (draftStore, memori saja)
  Draft --> Uploading: Kirim (idempotency key)
  Uploading --> Draft: gagal (draft tetap utuh, bisa retry)
  Uploading --> Approved: 201, append ke memories.json
  Approved --> Hidden: admin hide
  Hidden --> Approved: admin unhide
  Approved --> Deleted: admin delete (DB + file Drive + cache thumb)
  Hidden --> Deleted: admin delete
```

---

## 4. Alur tamu (BoothFlow) langkah demi langkah

`src/app/[slug]/page.tsx` mengambil event lewat `getEventBySlug`. Bila acara tidak ada, hasilnya `notFound()`. Halaman lalu me-render `<BoothFlow event>`.

`BoothFlow` menyimpan step aktif dan memakai `draftStore`, sebuah external store dengan `useSyncExternalStore`. Blob foto dan audio sengaja tidak disimpan di localStorage.

`BoothFlow` juga memanggil `resolveThemePreset(event)`:

- Bila hasilnya ada preset, BoothFlow membungkus UI dengan `<div data-theme="stationery-gold">` dan `BotanicalBackdrop`.
- Bila tidak ada preset, JSX identik dengan versi lama.

```mermaid
flowchart TD
  S1[Step1 Splash<br/>Buka Undangan] --> S2[Step2 Cover<br/>InvitationDetails + quote]
  S2 --> S3[Step3 Nama<br/>maks 60 karakter]
  S2 -. Lihat galeri .-> G[GalleryView]
  S3 --> S4[Step4 Bingkai<br/>single / 2-strip / 3-strip]
  S4 --> S5[Step5 Kamera<br/>countdown, 1..N foto]
  S5 --> S6[Step6 Suara<br/>opsional, maks 30 dtk]
  S6 --> S7[Step7 Review + Upload]
  S7 -->|201| S8[Step8 Sukses<br/>cooldown]
  S7 -->|gagal| S7
  S8 --> G
  S8 --> S3
```

| Step | File | Detail penting |
|---|---|---|
| 1 Splash | `steps/Step1Splash.tsx` | Nama pasangan dan tombol "Buka Undangan" (tema), animasi masuk |
| 2 Cover | `steps/Step2Cover.tsx` | Tema stationery memakai cover arch, `InvitationDetails` (label, nama script, tanggal, jadwal, sambutan) dan tombol mulai/galeri. Harus muat di 360×640 |
| 3 Nama | `steps/Step3Name.tsx` | Validasi panjang. Nama disanitasi lagi di server |
| 4 Bingkai | `steps/Step4Frame.tsx` | Daftar dari `FRAMES` (`frameConfig.ts`) dengan preview overlay |
| 5 Kamera | `steps/Step5Camera.tsx` | `openCamera(facing)` dengan constraint fallback. `reqIdRef` mencegah race saat ganti kamera atau unmount. Ada countdown, `captureFromVideo` (crop ke rasio slot, mirror kamera depan), dan `stopStream` saat cleanup |
| 6 Suara | `steps/Step6Audio.tsx` + `AudioPreview.tsx` | `pickAudioFormat` memilih webm/opus atau mp4 (iOS). Rekaman tanpa timeslice (iOS), lalu `normalizeToWav` (PCM 16-bit mono). AudioPreview menunda revoke blob URL (fix Safari iOS) |
| 7 Review | `steps/Step7Review.tsx` | `renderComposite`: latar `theme.bgSurface`, lalu foto di tiap slot (clip), lalu overlay PNG. Setelah itu `compressToLimit(2 MB)` dan `uploadMemory`. Guard `isSubmittingRef` dan `idempotencyKeyRef` (satu kunci per sesi review) |
| 8 Sukses | `steps/Step8Success.tsx` | `markUploadDone` memulai cooldown (`NEXT_PUBLIC_UPLOAD_COOLDOWN_SECONDS`). Draft di-reset. Ada tautan galeri |
| Galeri | `gallery/GalleryView.tsx`, `MemoryDetailModal.tsx` | `/api/gallery?slug&page&limit=12` dengan "muat lagi". Thumbnail lewat `/api/photo/<id>?w=400&e=<slug>`. Modal di-portal ke `document.body`; Escape, scroll lock, fokus awal, dan audio berhenti saat ditutup |

Kontrak upload (multipart):

| Bagian | Isi |
|---|---|
| Header | `x-idempotency-key`, `x-device-id` (UUID di localStorage) |
| Body | `eventSlug`, `guestName`, `frameId`, `photo` (JPEG), `audio?`, `audioDurationMs?` |

`uploadClient` memakai XHR (agar ada progress) dengan timeout 60 detik. Kode error yang dipakai: `network | timeout | too_large | rate_limited | server | invalid`, masing-masing dengan flag `retryable`. Untuk respons 5xx, pesan server tidak pernah ditampilkan.

---

## 5. API server

| Endpoint | Metode | Auth | Ringkas |
|---|---|---|---|
| `/api/upload` | POST | publik | Validasi penuh, unggah ke Drive, lalu append ke DB |
| `/api/gallery` | GET | publik | `slug`, `page`, `limit` (1–50, default 12); hanya `isApproved` |
| `/api/photo/[id]` | GET | publik/admin | `w` ∈ {400, 800, 1600}, `e` = petunjuk slug; ETag, 304, cache disk |
| `/api/audio/[id]` | GET | publik/admin | Meneruskan `Range` sehingga 206 didukung (wajib untuk Safari) |
| `/api/health` | GET | publik | Mencoba mengambil access token Drive dan mengembalikan 200 atau 500 (dipakai Docker HEALTHCHECK) |
| `/api/admin/login` | POST | — | PIN, lalu cookie `pb_admin_session` (HMAC) |
| `/api/admin/logout` | POST | — | Hapus cookie |
| `/api/admin/session` | GET | — | `{ authenticated }` |
| `/api/admin/moderate` | GET/POST | admin | GET: daftar acara dan kenangan (semua, termasuk hidden). POST: `hide`, `unhide`, `delete` |

### 5.1 `/api/upload`: urutan pemrosesan

```mermaid
sequenceDiagram
  participant C as Klien
  participant U as /api/upload
  participant D as driveDb
  participant G as Google Drive
  C->>U: POST (x-idempotency-key)
  alt kunci sudah selesai
    U-->>C: 200 {memory} (hasil lama)
  else kunci sedang berjalan
    U-->>C: tunggu promise yang sama, 200
  end
  U->>U: 1. rate limit IP (60/5 mnt) + device (3/5 mnt)
  U->>U: 2. tolak Content-Length > foto+audio+512 KB (413)
  U->>U: 3. parse formData (rusak menjadi 400)
  U->>U: 4. validasi slug, nama, frame, JPEG magic bytes, MIME/WAV audio, durasi
  U->>D: getEventBySlug (aktif?)
  U->>G: upload foto (+ audio)
  U->>D: appendMemory (antrean per slug + backup harian)
  D->>G: tulis memories.json
  U-->>C: 201 {memory}
  Note over U,G: Bila gagal setelah upload, file yatim dihapus (Promise.allSettled)
```

Aturan penting:

- Tidak ada file yang dikirim ke Drive sebelum semua validasi lolos.
- Error tamu memakai `ClientError` (pesannya aman ditampilkan). Error lain menjadi pesan generik lewat `publicError`; detailnya hanya di log.
- Peta idempotensi menyimpan maksimal 500 entri selama 1 jam. Peta rate limit dibersihkan tiap 60 detik.

### 5.2 `/api/photo/[id]` dan `/api/audio/[id]`

1. ID divalidasi dengan `^[A-Za-z0-9_-]{10,80}$`.
2. `checkFileOwnership(id, isAdmin, slugHint)` dipanggil. ID yang tidak ada di DB acara aktif menghasilkan 404. Item hidden hanya bisa diakses admin.
3. Respons privat (admin atau item hidden) memakai `private, no-store`, tanpa ETag dan tanpa cache disk.
4. Respons publik memakai `public, max-age=3600, s-maxage=600`. Foto juga mendapat ETag lemah md5(`id-width`) dan dukungan 304.
5. Thumbnail dibaca dari `.cache/thumbs` dulu. Bila tidak ada, server mengambil dari Drive, `sharp` resize, lalu menulis ke cache (fire-and-forget).

---

## 6. Panel admin

- **Halaman:** `src/app/admin/page.tsx` (client component, sengaja tidak memakai tema wedding).
- **Login:**
  - PIN dibandingkan lewat hash SHA-256 dan `timingSafeEqual`.
  - Salah 5× dalam 15 menit per IP menghasilkan 429. Ada delay 400 ms per kegagalan.
  - Di production, PIN `123456` atau PIN di bawah 6 karakter ditolak (403).
- **Sesi:**
  - Token berbentuk `<expMs>.<HMAC-SHA256 base64url>`.
  - `ADMIN_SESSION_SECRET` minimal 32 karakter. TTL diatur `ADMIN_SESSION_TTL_HOURS` (default 12).
  - Token dibaca dari cookie atau dari `Authorization: Bearer`.
- **Fitur:**
  - Pemilih acara (bila lebih dari satu)
  - Filter all / approved / hidden
  - Aksi hide, unhide, delete (delete minta konfirmasi; menghapus DB dan file Drive)
  - `EventQRCode`: generator QR murni tanpa dependensi (Reed-Solomon sendiri); unduh PNG/SVG dan salin tautan

---

## 7. Pustaka inti (`src/lib`)

| File | Sisi | Isi |
|---|---|---|
| `drive.ts` | server | Cache access token OAuth, `fetchWithRetry` (backoff eksponensial plus jitter, 3×), `readJsonFile`, `updateJsonFile`, `uploadFileToDrive` (multipart), `fetchDriveFileStream`, `deleteDriveFile`, `cleanOldBackups` |
| `driveDb.ts` | server | Lihat rincian di bawah tabel |
| `auth.ts` | server | Token HMAC; `verifyAdminRequest` |
| `imageThumb.ts` | server | Cache disk `.cache/thumbs` (500 MB; dipangkas ke 80%), resize `sharp` |
| `publicError.ts` | server | `ClientError` dan pemetaan error publik |
| `envValidation.ts` | server | Cek keberadaan env (nama saja, tanpa nilai) |
| `frameConfig.ts` | bersama | Definisi bingkai dan slot (**tidak boleh diubah**); `requireFrame` |
| `canvasMerge.ts` | klien | `coverRect`, `captureFromVideo`, `loadOverlay` (cache), `renderComposite`, `compressToLimit` |
| `mediaUtils.ts` | klien | `openCamera` (fallback constraint), `attachStream` (iOS `playsInline` dan `muted`), `startAudioRecording`, `normalizeToWav`, `mapMediaError` |
| `uploadClient.ts` | klien | `LIMITS`, `uploadMemory` (XHR), `newIdempotencyKey`, `getDeviceId`, cooldown, `sanitizeGuestName` |
| `draftStore.ts` | klien | Store draft sesi (memori) |
| `eventInfo.ts` | bersama | `DEFAULT_EVENT_SLUG`, `SITE_TITLE`, `EVENT_TEXT_FALLBACKS`, `getEventDisplay(event)` (data event lebih diutamakan daripada fallback) |
| `themePresets.ts` | klien | `resolveThemePreset`, `applyThemePreset` (preset menimpa `event.theme`) |

Rincian `driveDb.ts`:

- Cache acara dan memori dengan TTL `GALLERY_CACHE_TTL_SECONDS` (default 15 detik), plus dedup permintaan yang sedang berjalan.
- `cacheVersion` mencegah hasil baca lama menimpa data yang baru ditulis.
- Index file → pemilik untuk `checkFileOwnership` (O(1)).
- `enqueueWrite` membuat antrean tulis per slug.
- Fungsi tulis: `appendMemory` (baca → tambah → tulis; error baca dilempar, tidak dianggap `[]`), `updateMemoryApproval`, `deleteMemory`.
- `ensureDailyBackup` membuat satu backup per hari per acara dan menyimpan 7 terakhir.

---

## 8. Peta komponen UI

```
src/app
├── layout.tsx            ← font (Plus Jakarta Sans, Cormorant Garamond, Great Vibes), metadata global/OG
├── page.tsx              ← redirect 307 ke /<DEFAULT_EVENT_SLUG>
├── [slug]/page.tsx       ← generateMetadata (judul, OG 1200×630) + <BoothFlow>
├── [slug]/not-found.tsx  ← halaman acara tidak ditemukan (bertema)
├── error.tsx             ← error boundary (bertema)
├── admin/page.tsx        ← panel moderasi
└── globals.css           ← token tema, scoping [data-theme], lining-nums
src/components
├── BoothFlow.tsx         ← state mesin step + wrapper tema
├── SafeImage.tsx         ← <img> dengan fallback/skeleton
├── AudioPreview.tsx      ← pemutar blob/URL (fix iOS)
├── steps/Step1..Step8    ← lihat §4
├── gallery/GalleryView.tsx, MemoryDetailModal.tsx
├── ui/WeddingOrnaments.tsx  ← StationeryCard, BotanicalDivider, BotanicalBackdrop
├── ui/InvitationDetails.tsx ← blok detail undangan
└── admin/EventQRCode.tsx
```

Komponen ornamen:

| Komponen | Props | Catatan |
|---|---|---|
| `StationeryCard` | `variant: "light" \| "dark"`, `as`, `className`, rest | Border ganda (inset 6 dan 12 px) dan sudut notched SVG. Padding `px-6 py-7 sm:px-8 sm:py-9` |
| `BotanicalDivider` | `width` (default 188) | Ranting daun SVG 200×20 |
| `BotanicalBackdrop` | — | `fixed inset-0 -z-10`, linen plus gradien, dua sprig dengan opacity 0.07, `contain: strict` |
| `InvitationDetails` | `event` | Memakai `getEventDisplay`. Bagian tanggal `nowrap` agar "•" tidak menggantung |

---

## 9. Sistem desain

### 9.1 Dua lapis tema

1. **Tema dasar per acara** (`event.theme`, inline style). Dipakai semua acara lama.
2. **Preset** (`themePreset` atau fallback slug) mengaktifkan `data-theme="stationery-gold"`. Kelas `wedding:*` (varian Tailwind kustom) hanya berlaku di dalam scope ini. Acara lain tetap identik secara piksel (diverifikasi dengan diff 0 px pada 7 layar).

### 9.2 Token "Classic Intimate Wedding Stationery"

| Token | Hex | Peran |
|---|---|---|
| `wedding-maroon` | `#5C161D` | Latar gelap, tombol utama |
| `wedding-maroon-deep` | `#430E14` | Hover, bayangan |
| `wedding-cream` | `#F8F4EE` | Kertas, teks di atas maroon |
| `wedding-linen` | `#EFE9E0` | Latar halaman |
| `wedding-gold` | `#C69C45` | **Dekoratif saja** (2.33:1 di cream) |
| `wedding-gold-soft` | `#E0BE74` | Aksen di atas maroon |
| `wedding-gold-deep` | `#84621D` | Teks aksen (4.65:1 di linen, 5.12:1 di cream) |
| `wedding-ink` | `#2A1215` | Teks utama |

Semua pasangan teks lolos WCAG AA, diverifikasi dengan `node scripts/check-contrast.mjs` (8/8). Overlay upload memakai `maroon/70` (5.00:1). Placeholder memakai `ink/60` (4.52:1).

### 9.3 Tipografi

| Peran | Font | Utilitas |
|---|---|---|
| UI dan isi | Plus Jakarta Sans (preload) | default di scope, `font-wedding-sans` |
| Judul dan angka | Cormorant Garamond 500/600/700 | `font-wedding-serif`; `.font-serif` di dalam scope ikut ke Cormorant dengan lining-nums |
| Nama pasangan | Great Vibes 400 | `font-script` |

Font dimuat lewat `next/font/google` (self-hosted saat build, sehingga **build butuh akses ke Google Fonts**).

### 9.4 Aturan UI

- **Tanpa emoji.** Dicek oleh `scripts/check-emoji.mjs`.
- **Ikon:** hanya `lucide-react` (named import), `strokeWidth` 1.5–1.75, ukuran `w-4` atau `w-5`.
- **Layout dan interaksi:** target sentuh minimal 44×44 px, `min-h-dvh`, safe-area inset, `prefers-reduced-motion`, animasi masuk antar-step enter-only.
- **Bahasa antarmuka:** Indonesia, dengan nada hangat dan intimate.
- **Gaya warna:** bila inline style harus dikalahkan, pakai `!` (important) di kelas `wedding:`.

---

## 10. Aset statis dan bingkai

| File | Ukuran kanvas | Slot (x, y, w, h) | Isi |
|---|---|---|---|
| `public/frames/frame-single-1080x1350.png` | 1080×1350 | (90, 150, 900, 960) | Kertas cream, border maroon dan gold, pita tanggal, nama script |
| `public/frames/frame-2strip-1080x1620.png` | 1080×1620 | (110, 190, 860, 560) dan (110, 790, 860, 560) | sama |
| `public/frames/frame-3strip-1080x1920.png` | 1080×1920 | (140, 160/660/1160, 800, 470) | sama |
| `public/images/cover-default.jpg` | 800×1000 | — | Cover maroon (63 KB) |
| `public/images/og-iqbal-aprilivia.jpg` | 1200×630 | — | Pratinjau WhatsApp (64 KB) |

Semua aset dibuat ulang dengan `node scripts/generate_event_assets.mjs`, yang memakai `sharp`, SVG, dan font OFL di `scripts/fonts/`. Hasilnya diverifikasi dengan `node scripts/verify_frames.mjs`, yang memeriksa:

- ukuran sesuai `frameConfig.ts`
- alpha slot = 0
- pita 8 px di sekitar slot berupa kertas
- ukuran file < 400 KB

> Bingkai saat ini **global** (dipakai semua acara). Lihat PR-08.

---

## 11. Keamanan dan privasi

| Kontrol | Implementasi |
|---|---|
| File tidak publik | Upload tanpa permission publik; akses hanya lewat proxy plus `checkFileOwnership`. `scripts/revoke_public.mjs` mencabut izin publik lama |
| Item hidden | Hanya bisa diakses admin, dengan `private, no-store` |
| Rate limit upload | 60 per 5 menit per IP (`cf-connecting-ip`), 3 per 5 menit per `x-device-id` |
| Batas ukuran | Content-Length dicek sebelum parse; foto 2 MB, audio 5 MB, maks 30 detik |
| Validasi isi | Magic bytes JPEG, header RIFF/WAVE, whitelist MIME audio |
| Admin | PIN hash plus `timingSafeEqual`, lockout, HMAC cookie `httpOnly` `sameSite=lax` (`secure` di production) |
| Error | `publicError` (tidak membocorkan detail server ke tamu) |
| Header | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(self)` |
| Rahasia | `.env*` tidak pernah di-commit; `envValidation` hanya mencetak nama env |

---

## 12. Performa dan caching

- **Klien:**
  - Foto di-crop dan dikompres di HP; ukuran maksimum ~1.5× slot terbesar, lalu `compressToLimit` ke 2 MB.
  - Overlay bingkai di-cache per URL.
- **Server:**
  - Cache acara dan memori 15 detik dengan dedup in-flight.
  - Index kepemilikan O(1).
  - Thumbnail disimpan di disk, dalam volume `nextjs-cache` di Docker.
- **CDN:**
  - Foto dan audio publik memakai `s-maxage=600`.
  - `/frames/*` dan `/images/*` **wajib di-purge** di Cloudflare setelah aset diganti.
- **Bundle:** `/[slug]` berukuran 22.4 kB (route JS). Font serif dan script tidak di-preload.

---

## 13. Konfigurasi (environment variables)

Hanya nama variabel yang dicantumkan di sini; nilai ada di `.env` server dan tidak pernah di-commit. Lihat `.env.example`.

| Grup | Variabel |
|---|---|
| App | `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_DEFAULT_EVENT_SLUG` (= `iqbal-aprilivia`) |
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_OAUTH_REDIRECT_URI`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`, `GOOGLE_EVENTS_DB_FILE_ID` |
| Admin | `ADMIN_PIN` (minimal 6, bukan `123456`), `ADMIN_SESSION_SECRET` (minimal 32), `ADMIN_SESSION_TTL_HOURS` |
| Batas server | `MAX_PHOTO_BYTES`, `MAX_AUDIO_BYTES`, `MAX_AUDIO_SECONDS`, `UPLOAD_RATE_LIMIT_MAX`, `UPLOAD_RATE_LIMIT_WINDOW_SEC`, `GALLERY_CACHE_TTL_SECONDS` |
| Batas klien | `NEXT_PUBLIC_MAX_PHOTO_BYTES`, `NEXT_PUBLIC_MAX_AUDIO_SECONDS`, `NEXT_PUBLIC_UPLOAD_COOLDOWN_SECONDS` |

> Variabel `NEXT_PUBLIC_*` ditanam saat **build**. Mengubahnya berarti harus build ulang image.

---

## 14. Skrip dan tooling

| Perintah | Fungsi | Menulis ke Drive? |
|---|---|---|
| `npm run dev` / `build` / `start` / `typecheck` | standar Next/TS | — |
| `node scripts/check-emoji.mjs` | Gagal bila ada emoji di UI tamu (`src/components`, `src/app`, kecuali `admin` dan `api`) | tidak |
| `node scripts/check-contrast.mjs` | Rasio kontras token wedding (WCAG AA) | tidak |
| `node scripts/verify_frames.mjs` | Validasi PNG bingkai terhadap `frameConfig.ts` | tidak |
| `node scripts/generate_event_assets.mjs` | Membuat bingkai, cover, dan OG | tidak |
| `node scripts/selftest.mjs` | Uji asap terhadap server yang berjalan (`TEST_EVENT_SLUG` default `iqbal-aprilivia`) | **ya** (upload uji) |
| `node scripts/diagnose.mjs` | Diagnosa koneksi dan konfigurasi Drive | baca |
| `node scripts/fix_events_db.mjs` | Perbaiki atau rename entri `events_db.json`; dry-run default, `--apply` untuk menulis | **ya** dengan `--apply` |
| `node scripts/export_event.mjs` | Ekspor foto dan audio satu acara | baca |
| `node scripts/revoke_public.mjs` | Cabut izin publik file lama | **ya** |

---

## 15. Deploy dan infrastruktur

```mermaid
flowchart LR
  Dev[git push main] --> NUC[NUC: git pull]
  NUC --> Build[docker compose build]
  Build --> Run[docker compose up -d<br/>port 3005:3000, volume nextjs-cache]
  Run --> HC[HEALTHCHECK /api/health tiap 30 dtk]
  Run --> Tunnel[cloudflared] --> Domain[photobooth.iqbalfauzan.my.id]
```

Dockerfile multi-stage:

1. Tahap `deps`: `npm ci`.
2. Tahap `builder`: `npm run build` (butuh `NEXT_PUBLIC_*` dan akses Google Fonts).
3. Tahap `runner`: user non-root `nextjs`; hanya `public/`, `.next/standalone`, dan `.next/static` yang disalin; `/app/.cache/thumbs` dibuat.

Langkah deploy rilis:

1. Merge PR ke `main`.
2. Di NUC: `git pull`, `docker compose build --no-cache`, lalu `docker compose up -d`.
3. Buka `/api/health` dan pastikan `ok`. Jalankan `docker ps` dan pastikan statusnya `(healthy)`.
4. Purge Cloudflare untuk `/frames/*`, `/images/*`, dan HTML `/iqbal-aprilivia`.
5. Buka di HP: lakukan uji upload, galeri, dan admin (lihat RUNBOOK).

Operasional hari H, backup, dan troubleshooting ada di `RUNBOOK_HARI_H.md`.

---

## 16. Status pengujian

| Uji | Status terakhir |
|---|---|
| `npm run typecheck` | lolos |
| `npm run build` | lolos |
| `check-emoji` | lolos |
| `check-contrast` | 8/8 lolos |
| `verify_frames` | 3/3 lolos |
| Regresi visual acara non-wedding | 0 px diff pada 7 layar (harness sementara, tidak di-commit) |
| Modal galeri (portal) | terverifikasi: overlay 640 px di y=0, scroll tidak melompat |
| `selftest.mjs` | 2/5. Tes 1–3 butuh kredensial Drive (tidak ada di lingkungan CI/dev ini) |
| Step 8 visual | **belum**, butuh upload nyata |
| HP nyata (iOS Safari, Android Chrome) | **belum**, checklist 13 butir di `docs/THEME_STATIONERY_GOLD.md` |

Belum ada CI otomatis dan belum ada unit test.

---

## 17. Zona terlarang (aturan perubahan)

Aturan ini dipakai di setiap PR kecuali ada izin eksplisit.

1. **Logika tidak boleh diubah** di:
   - `src/app/api/**`
   - `src/lib/drive.ts`, `driveDb.ts`, `uploadClient.ts`, `mediaUtils.ts`, `canvasMerge.ts`
   - `src/lib/frameConfig.ts` (geometri slot)
   - `src/lib/auth.ts`
   - login dan sesi `/admin`
2. `Step5Camera`, `Step6Audio`, `Step7Review`, dan `AudioPreview` hanya boleh diubah pada className dan warna. Jangan menyentuh:
   - state, effect, atau ref
   - siklus `getUserMedia` dan cleanup
   - `reqIdRef`
   - perekaman WAV
   - penundaan revoke blob
   - `isSubmittingRef` dan idempotency
   - struktur di sekitar `<video>`, `<canvas>`, dan `<audio>`
3. Perilaku tidak boleh berubah: animasi enter-only, perilaku modal (Escape, scroll lock, fokus, audio stop), target sentuh 44 px, reduced-motion.
4. Tanpa emoji, ikon hanya lucide, dan tanpa dependensi runtime baru.
5. Jangan pernah commit `.env*`. Jangan menulis ke Drive produksi dari mesin dev.

---

## 18. Risiko dan utang teknis yang diketahui

| # | Risiko | Dampak | Mitigasi/PR |
|---|---|---|---|
| R1 | State rate limit, idempotensi, lockout, dan cache disimpan **di memori proses** | Restart container me-reset limit. Tidak aman bila diskalakan lebih dari 1 instance | Tetap 1 container; terdokumentasi. PR-14 (opsional) |
| R2 | Bingkai global berisi teks "Iqbal & Aprilivia" | Acara lain yang aktif ikut memakai bingkai ini | Jangan aktifkan acara lain sebelum PR-08; deploy setelah acara lama selesai |
| R3 | `memories.json` ditulis ulang penuh tiap upload | Lambat bila ribuan item; konflik bila diedit manual saat acara | Antrean per slug plus backup harian; jangan edit manual di hari H |
| R4 | Kuota atau gangguan Google API | Upload gagal | `fetchWithRetry`; draft tamu aman untuk retry |
| R5 | Build butuh Google Fonts | Build offline di NUC gagal | Build saat online; simpan image hasil build |
| R6 | `/api/gallery` belum memvalidasi regex slug, dan `page` NaN | Input aneh menghasilkan perilaku tak terduga (hanya baca) | PR-11 |
| R7 | Belum ada CI | Regresi lolos ke `main` | PR-03 |
| R8 | `selftest` menulis ke Drive | Data uji tercampur ke galeri acara | Pakai acara uji terpisah atau hapus via admin. PR-12 |
| R9 | Cache Cloudflare untuk aset lama | Tamu melihat bingkai lama | Purge setelah deploy (§15) |
| R10 | `main` lokal di beberapa clone basi | Diff atau rebase salah | Selalu bandingkan dengan `origin/main` |

---

## 19. Roadmap PR (detail)

Prioritas:

- **P0**: wajib sebelum hari H
- **P1**: sangat dianjurkan sebelum hari H
- **P2**: setelah acara atau untuk acara berikutnya

Setiap PR kecil, satu tujuan, berbasis `main` terbaru, dan wajib lolos `typecheck`, `build`, `check-emoji` (plus `check-contrast` dan `verify_frames` bila menyentuh tema atau aset).

### P0: wajib sebelum hari H

#### PR-01 · Review dan merge PR #2 (tema stationery-gold) — SELESAI

- **Tautan:** https://github.com/iqballfau/virtual-photobooth/pull/2 (branch `theme-stationery-gold`)
- **Isi:** fase 1–5 tema, aset bingkai/cover/OG, dan fix modal (portal).
- **Langkah:**
  1. Review diff. Pastikan tidak ada perubahan di zona terlarang dengan `git diff origin/main -- src/app/api src/lib/drive.ts src/lib/driveDb.ts src/lib/frameConfig.ts ...` (hasilnya harus kosong).
  2. Cek pratinjau di HP sebelum merge, bila bisa.
  3. Merge memakai squash atau merge commit.
- **Selesai bila:** CI atau cek manual hijau, merge ke `main`, dan tag `v-wedding-rc1`.

#### PR-02 · Data acara di Drive (`events_db.json`), tanpa perubahan kode

Pekerjaan ini operasional dan dilakukan di server/Drive, tidak di repo.

1. Jalankan `node scripts/fix_events_db.mjs` (dry-run) untuk melihat rencana perubahan.
2. Tambahkan field opsional dari `docs/EVENT_IQBAL_APRILIVIA.json`: `themePreset: "stationery-gold"`, `coupleShortName`, `coupleFullNames`, `eventLabel`, `location`, `schedule`, `welcomeMessage`.
3. Pastikan `isActive: true` dan keempat ID folder/file terisi (bukan `<...>`).
4. Nonaktifkan acara lama yang tidak dipakai (`isActive: false`). Ini terkait R2.
5. Jalankan dengan `--apply`, lalu cek `/iqbal-aprilivia` setelah ±15 detik (TTL cache).

**Selesai bila:** Step 2 menampilkan data dari DB (bukan fallback), dan upload uji tersimpan di folder yang benar.

#### PR-03 · CI GitHub Actions

- **File baru:** `.github/workflows/ci.yml`
- **Trigger:** `pull_request` dan `push` ke `main`.
- **Job:**
  1. `npm ci`
  2. `npm run typecheck`
  3. `npm run build`, dengan env dummy untuk `NEXT_PUBLIC_*`; build tidak menyentuh Drive
  4. `node scripts/check-emoji.mjs`
  5. `node scripts/check-contrast.mjs`
  6. `node scripts/verify_frames.mjs`
- **Tambahan:** script npm `"check": "..."` yang menjalankan semuanya secara lokal.
- **Selesai bila:** badge hijau di PR, dan PR yang menyisipkan emoji gagal.

#### PR-04 · Uji HP nyata dan perbaikan visual kecil

1. Jalankan checklist 13 butir di `docs/THEME_STATIONERY_GOLD.md` pada:
   - iPhone (Safari, iOS ≥ 16)
   - Android low-end (Chrome)
   - in-app browser WhatsApp/Instagram
2. Uji khusus:
   - kamera depan/belakang, izin ditolak, lalu izin diberikan lagi
   - rekam suara 30 detik di iOS
   - putar audio di galeri (Range/206)
   - Step 8 setelah upload nyata
   - layar 360×640
   - mode gelap sistem: harus tetap terang karena `color-scheme: light`
3. Catat temuan di tabel. Perbaikan hanya boleh menyentuh className/warna (zona terlarang berlaku).

**Selesai bila:** semua butir ✔ pada 2 iOS dan 2 Android; screenshot disimpan di `docs/qa/` (opsional).

#### PR-05 · Dry run end-to-end di server produksi (operasional)

1. Deploy `main` ke NUC (§15), lalu purge Cloudflare.
2. Kirim 10–20 upload dari 3–5 HP bersamaan. Pastikan:
   - tidak ada duplikat (idempotency)
   - tidak ada kehilangan (antrean tulis)
   - rate limit device (3 per 5 menit) tidak mengganggu skenario wajar
3. Uji admin: hide, unhide, delete, unduh QR.
4. Uji pemulihan: restart container di tengah upload, lalu pastikan retry tamu berhasil.
5. Ekspor dengan `scripts/export_event.mjs`, lalu hapus data uji lewat admin.

**Selesai bila:** RUNBOOK diperbarui dengan temuan, dan QR final dicetak.

> **Catatan R1:** batas device 3 upload per 5 menit cocok untuk satu tamu. Bila satu HP dipakai bergiliran oleh banyak tamu (HP panitia), pertimbangkan PR-13.

### P1: sangat dianjurkan sebelum hari H

#### PR-06 · README dan indeks dokumentasi

- Tulis ulang `README.md`: tujuan, quick start (`cp .env.example .env.local`, `npm i`, `npm run dev`), daftar skrip, tautan ke dokumen ini, THEME, RUNBOOK, dan CHANGELOG.
- Pindahkan dokumen root ke `docs/` (opsional) dan perbarui tautan.

**Selesai bila:** orang baru bisa menjalankan dev lokal hanya dari README.

#### PR-07 · Pembaruan RUNBOOK hari H untuk tema baru

- Tambahkan langkah purge Cloudflare, cek OG WhatsApp (gunakan link baru atau `?v=2` untuk memaksa refresh pratinjau), dan cek font termuat.
- Tambahkan kontak dan PIC: siapa pemegang PIN, siapa pemegang akses NUC.
- Tambahkan rencana cadangan: bila Drive down, tampilkan pesan dan minta tamu mencoba lagi nanti. Draft hilang bila tab ditutup, jadi beri tahu tamu.

#### PR-11 · Pengerasan kecil `/api/gallery` (butuh izin eksplisit, menyentuh `src/app/api`)

- Validasi `slug` dengan regex yang sama seperti upload.
- `page` dan `limit` yang `NaN` diganti default.
- Tanpa perubahan bentuk respons.

**Selesai bila:** `?page=abc` menghasilkan halaman 1, dan `?slug=../x` menghasilkan 400.

#### PR-12 · Selftest tanpa Drive

- Tambahkan mode `SELFTEST_MOCK=1`: server memakai adapter Drive palsu di memori (lewat injeksi di `drive.ts`, sehingga butuh izin eksplisit). Alternatifnya, selftest hanya memakai jalur validasi (400/413/429) yang tidak menyentuh Drive.
- Masukkan ke CI (PR-03).

**Selesai bila:** CI menjalankan minimal tes validasi upload, gallery 400/404, health, dan login 401/429.

### P2: setelah acara atau untuk acara berikutnya

#### PR-08 · Bingkai per acara

- **Masalah:** `public/frames/*` global, sehingga teks pasangan menempel di semua acara (R2).
- **Desain:**
  - Folder `public/frames/<slug>/...`
  - `frameConfig` tetap sumber geometri. URL overlay di-resolve per acara lewat helper baru, misalnya `getOverlayUrl(frame, event)`, dengan fallback ke bingkai global.
  - Generator menerima argumen `--slug`.
- Geometri slot tidak berubah. Perubahan `canvasMerge`/`frameConfig` butuh izin eksplisit.

**Selesai bila:** dua acara aktif memakai bingkai berbeda, dan `verify_frames` memeriksa per folder.

#### PR-09 · Preset tema sebagai data penuh

- Pindahkan token preset ke registry `themePresets.ts` agar preset baru (mis. "sage-linen") cukup berupa satu entri plus CSS scope.
- Halaman pratinjau tema internal (`/admin/theme-preview`, hanya admin) menggantikan harness sementara.

#### PR-10 · Panel admin v2

- Statistik: jumlah kenangan, jumlah dengan suara, unggahan per jam.
- Tombol "Unduh semua (ZIP)" lewat server (streaming), menggantikan `export_event.mjs` manual.
- Editor field opsional acara (menulis `events_db.json` lewat API admin dengan validasi skema).
- Tema admin tetap netral.

#### PR-13 · Mode kiosk (HP atau tablet panitia)

- Query `?kiosk=1` (atau field event): reset otomatis ke Step 1 setelah sukses, cooldown dimatikan di klien.
- Server memberikan batas device yang lebih longgar untuk `x-device-id` yang terdaftar. Ini menyentuh API, jadi butuh izin.

#### PR-14 · State persisten (opsional, bila multi-instance)

- Pindahkan rate limit, idempotensi, dan lockout ke penyimpanan bersama (file JSON lokal pada volume, atau Redis bila ada).
- Hanya bila skala lebih dari 1 container dibutuhkan.

#### PR-15 · Unit test dan regresi visual otomatis

- Unit test (`node:test`, tanpa dependensi baru) untuk `coverRect`, `sanitizeGuestName`, `publicError`, `getEventDisplay`, `resolveThemePreset`, dan token HMAC.
- Playwright (dev-only) untuk screenshot per step dengan API di-mock, dibandingkan dengan baseline. Ini meresmikan metode harness yang dipakai di PR #2.

#### PR-16 · Arsip pasca-acara

- Ekspor penuh (foto, audio, `memories.json`) dan galeri statis untuk keluarga.
- Set `isActive: false` atau mode "read-only" (galeri tetap bisa dilihat, upload ditutup). Mode read-only adalah field baru plus pengecekan di upload, sehingga butuh izin API.
- Cabut token OAuth bila tidak dipakai lagi.

### Ringkasan prioritas

| PR | Judul | Prioritas | Menyentuh zona terlarang? | Perkiraan |
|---|---|---|---|---|
| PR-01 | Merge tema stationery-gold (#2), **selesai** | P0 | tidak | — |
| PR-02 | Data acara di Drive | P0 | — (ops) | 1 jam |
| PR-03 | CI GitHub Actions | P0 | tidak | 0.5 hari |
| PR-04 | Uji HP nyata | P0 | tidak (className saja) | 1 hari |
| PR-05 | Dry run produksi | P0 | — (ops) | 0.5 hari |
| PR-06 | README | P1 | tidak | 2 jam |
| PR-07 | RUNBOOK tema | P1 | tidak | 1 jam |
| PR-11 | Pengerasan `/api/gallery` | P1 | **ya** (izin) | 1 jam |
| PR-12 | Selftest tanpa Drive | P1 | mungkin (izin) | 0.5 hari |
| PR-08 | Bingkai per acara | P2 | **ya** (izin) | 1 hari |
| PR-09 | Registry preset | P2 | tidak | 0.5 hari |
| PR-10 | Admin v2 | P2 | **ya** (API admin) | 2 hari |
| PR-13 | Mode kiosk | P2 | **ya** | 0.5 hari |
| PR-14 | State persisten | P2 | **ya** | 1 hari |
| PR-15 | Unit dan visual test | P2 | tidak | 1 hari |
| PR-16 | Arsip pasca-acara | P2 | **ya** (kecil) | 0.5 hari |

---

## 20. Timeline menuju hari H

| Waktu | Target |
|---|---|
| H-28 s/d H-21 (13–20 Des 2026) | PR-01 (sudah merge), PR-03 CI, PR-02 data Drive |
| H-21 s/d H-14 (20–27 Des) | PR-04 uji HP nyata dan perbaikan, PR-06/07 dokumentasi |
| H-14 s/d H-7 (27 Des – 3 Jan 2027) | PR-11/12 (bila disetujui), **freeze kode 3 Jan** |
| H-7 (3 Jan) | PR-05 dry run produksi, cetak QR, backup DB |
| H-1 (9 Jan) | RUNBOOK §1: health, `docker ps`, tes E2E, backup manual, NUC tidak tidur, Windows Update ditunda |
| Hari H (10 Jan, 08.00–10.00 WIB) | 1–2 admin memegang `/admin`; pantau `docker logs` |
| H+1 dan seterusnya | Ekspor, PR-16 arsip, lalu PR P2 |

> **Freeze kode:** setelah 3 Januari 2027 hanya perbaikan kritis (P0 bug) yang boleh di-merge, dengan uji ulang di HP.
