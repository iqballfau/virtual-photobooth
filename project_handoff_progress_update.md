# Project Handoff & Progress Update: Virtual Photobooth

> **Catatan branch `trial/aprilivia`:** dokumen ini adalah catatan sistem **PRODUKSI** (photobooth.iqbalfauzan.my.id, slug `iqbal-aprilivia`) dan sengaja tidak diubah. Untuk versi trial (aprilivia.iqbalfauzan.my.id/photobooth, slug `aprilivia-iqbal`, urutan nama "Aprilivia & Iqbal", palet sage) lihat `deploy/trial/README.md` dan `docs/THEME_STATIONERY_GOLD.md`.

**Terakhir diperbarui:** 11 Desember 2026

**Repository Target:** `https://github.com/iqbalfau/<nama-repo-photobooth>`

**Domain Target:** `photobooth.iqbalfauzan.my.id`

**Storage & DB:** Google Drive (`samata.space@gmail.com`) via Google Drive API v3 (OAuth 2.0)

**Tech Stack:** Next.js 15.5 (App Router, TypeScript), Tailwind CSS v3, HTML5 `<canvas>`, `MediaRecorder`

## 1. Status Progres Saat Ini

### Selesai (Done)

* **Fase 1 (Pondasi & Client Utils):**

  * `src/types/booth.ts` — tipe data lengkap (`FrameConfig`, `EventRecord`, `MemoryRecord`, `GuestDraft`, `UploadResult`, dll.).

  * `src/lib/frameConfig.ts` — 3 preset bingkai sesuai koordinat Figma (`frame-2strip-1080x1620`, `frame-3strip-1080x1920`, `frame-single-1080x1350`).

  * `src/lib/canvasMerge.ts` — `captureFromVideo` (center-crop + mirror kamera depan), `renderComposite`, dan `compressToLimit` (maks 2 MB).

  * `src/lib/mediaUtils.ts` — akses kamera & mikrofon lintas browser (Chrome/Android `webm`, iOS Safari `mp4/m4a`).

  * `src/lib/draftStore.ts` — penyimpanan draft sesi tamu di memori modul agar gagal upload bisa retry tanpa ulang foto.

  * `src/lib/uploadClient.ts` — XHR upload dengan progress, timeout, `idempotencyKey`, dan cooldown `localStorage`.

* **Konfigurasi & Aset Lokal:**

  * `.env.local` sudah terisi (OAuth2 `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`, `GOOGLE_EVENTS_DB_FILE_ID`, `ADMIN_PIN`, `ADMIN_SESSION_SECRET`). *(Jangan pernah commit `.env.local` ke GitHub).*

  * Tailwind CSS v3 (`tailwind.config.ts`, `postcss.config.mjs`, `src/app/globals.css`) sudah berjalan normal.

  * 4 file aset dummy sudah dibuat di `public/images/cover-default.jpg` dan `public/frames/*.png`.

* **Fase 2 (Backend Google Drive & API Routes):**

  * `src/lib/drive.ts` — OAuth2 token refresh cache, `readJsonFile`, `updateJsonFile`, `uploadFileToDrive` (dengan `makePublic` untuk thumbnail), `fetchDriveFileStream`.

  * `src/lib/driveDb.ts` — baca/tulis `events_db.json` & `memories_db.json` dengan cache TTL dan write queue per `eventSlug`.

  * `src/app/api/upload/route.ts` — endpoint `POST /api/upload` (rate limit, idempotency, validasi ukuran, upload foto & audio ke Drive, append ke `memories_db.json`).

  * `src/app/api/gallery/route.ts` — endpoint `GET /api/gallery?slug=...&page=1&limit=12`.

  * `src/app/api/audio/[id]/route.ts` — endpoint stream audio `GET /api/audio/[id]`.

* **Fase 3 (UI 8-Step Flow & Galeri):**

  * `src/app/layout.tsx`, `src/app/page.tsx` (redirect ke slug default), `src/app/[slug]/page.tsx`.

  * `src/components/BoothFlow.tsx` (controller utama 8-step + galeri).

  * `src/components/steps/Step1Splash.tsx` s.d. `Step8Success.tsx`.

  * `src/components/gallery/GalleryView.tsx` & `MemoryDetailModal.tsx`.

  * **Hasil Tes Lokal:** Koneksi Google Drive (`events_db.json`), UI, akses kamera, countdown, dan alur hingga preview sudah berjalan di `http://localhost:3000/iqbal-aprilivia`.

## 2. Masalah Aktif yang Perlu Dicek Pertama Kali

### Gagal saat Upload (`POST /api/upload`)

Endpoint `POST /api/upload` sudah ada, tetapi saat dites user, upload belum berhasil. Checklist debug untuk sesi berikutnya:

1. **Cek log terminal PowerShell** saat klik *Bagikan Momen* — cari baris `[POST /api/upload]` untuk melihat pesan error asli dari Google Drive API.

2. **Cek isi `events_db.json` di Google Drive:** pastikan `driveFolderId`, `photosFolderId`, `audiosFolderId`, dan `memoriesJsonFileId` semuanya sudah diisi **ID asli** (bukan placeholder `<ID_FOLDER_...>`).

3. **Cek isi `memories_db.json` di Google Drive:** pastikan tidak kosong (`0 byte`); isi awal wajib `[]`.

4. **Cek Scope OAuth2:** jika folder/file dibuat manual di Drive, pastikan Refresh Token menggunakan scope `https://www.googleapis.com/auth/drive` (bukan hanya `drive.file`).

## 3. Sisa Pekerjaan (Next Steps)

1. **Perbaiki & Verifikasi End-to-End Upload + Galeri:**

   * Pastikan foto `.jpg` masuk ke `photos/`, audio masuk ke `audios/`, `memories_db.json` ter-update, dan hasil langsung muncul di **Jelajahi Kenangan**.

2. **Fase 4 — Panel Moderasi Admin (`/admin`):**

   * Buat `src/app/api/admin/login/route.ts` & `logout/route.ts` (verifikasi `ADMIN_PIN`, set HTTP-only signed cookie menggunakan `ADMIN_SESSION_SECRET`).

   * Buat `src/app/api/admin/moderate/route.ts` (endpoint terproteksi untuk `hide`, `unhide`, `delete` entri di `memories_db.json`).

   * Buat `src/app/admin/page.tsx` (halaman login PIN, daftar kenangan untuk moderasi, dan info/QR link acara).

3. **Finalisasi Aset Desain:**

   * Ganti `public/frames/*.png` dan `public/images/cover-default.jpg` dengan ekspor final dari Figma (tetap gunakan ukuran kanvas & koordinat slot yang sama dengan `src/lib/frameConfig.ts`).

4. **Persiapan Deploy ke Production (`photobooth.iqbalfauzan.my.id`):**

   * **PENGINGAT PENTING (OAuth 7 Hari):** Selama status OAuth Consent Screen di Google Cloud Console masih **Testing**, `GOOGLE_REFRESH_TOKEN` akan otomatis mati setelah 7 hari. Sebelum deploy, ubah status OAuth Consent Screen menjadi **In production (Publish App)** lalu generate ulang `GOOGLE_REFRESH_TOKEN` permanen lewat OAuth Playground.

   * Pastikan HTTPS aktif (wajib untuk `getUserMedia` & `MediaRecorder` di perangkat tamu).

   * Masukkan seluruh isi `.env.local` sebagai Environment Variables di platform hosting.

## 4. Catatan Teknis Lingkungan Lokal

* **Tailwind CSS:** Menggunakan **Tailwind v3** (`@tailwind base/components/utilities;`), bukan v4.

* **Warning Lockfile:** Terdapat `C:\Users\Win 11 Pro\package-lock.json` di luar folder proyek yang memicu warning `multiple lockfiles` dari Next.js (aman diabaikan atau bisa dihapus jika tidak dipakai).

* **Perintah Utama:**

  * `npm run typecheck` — cek error TypeScript (`tsc --noEmit`).

  * `npm run dev` — jalankan server lokal di `http://localhost:3000`.