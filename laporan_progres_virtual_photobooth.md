# Laporan Progres Proyek: Virtual Photobooth

> **Catatan branch `trial/aprilivia`:** dokumen ini adalah catatan sistem **PRODUKSI** (photobooth.iqbalfauzan.my.id, slug `iqbal-aprilivia`) dan sengaja tidak diubah. Untuk versi trial (aprilivia.iqbalfauzan.my.id/photobooth, slug `aprilivia-iqbal`, urutan nama "Aprilivia & Iqbal", palet sage) lihat `deploy/trial/README.md` dan `docs/THEME_STATIONERY_GOLD.md`.

* **URL Produksi:** `https://photobooth.iqbalfauzan.my.id`

* **Repository GitHub:** `https://github.com/iqballfau/virtual-photobooth.git`

* **Infrastruktur:** Next.js 15 (Standalone) + Docker Desktop (NUC Windows 11, Port `3005:3000`) + Cloudflare Tunnel (HTTPS)

* **Status Keseluruhan:** **Live / Siap Uji Coba Akhir (95% Selesai)**

## 1. Pekerjaan yang Sudah Selesai

### A. Pengembangan Fitur Utama

* **Alur Photobooth 8-Langkah:** Pengambilan foto, pemilihan bingkai, perekaman audio, hingga unggah ke Google Drive.

* **Galeri Publik:** Menampilkan kenangan tamu lengkap dengan modal detail dan pemutar audio.

* **Panel Admin & Moderasi (`/admin`):**

  * Proteksi login berbasis PIN dengan sesi *cookie* `http-only` (HMAC).

  * Fitur filter kenangan (Semua / Ditampilkan / Disembunyikan), pemutar audio, serta aksi **Sembunyikan**, **Tampilkan**, dan **Hapus** yang terhubung ke antrean `driveDb.ts`.

### B. Perbaikan Bug Kritis

* **Perbaikan Upload Google Drive:** Memperbarui placeholder `photosFolderId` dan `audiosFolderId` pada `events_db.json` langsung di Google Drive serta memperkuat penanganan pesan error pada klien dan server.

* **Perbaikan Gambar Broken di `/admin` & Galeri:** Membuat endpoint proxy `/api/photo/[id]` dengan *caching* dan `referrerPolicy="no-referrer"` untuk mengatasi pemblokiran *hotlinking* (HTTP 403/429) dari thumbnail Google Drive.

* **Verifikasi Build:** `npm run typecheck` dan `npm run build` lulus tanpa error.

### C. Keamanan, Repositori, & Deployment

* **Google Cloud OAuth:** Status *OAuth Consent Screen* sudah diubah menjadi **In Production** sehingga *Refresh Token* Google Drive bersifat permanen (tidak kedaluwarsa setelah 7 hari).

* **Version Control:** Seluruh kode sumber (termasuk `Dockerfile` dan `docker-compose.yml`) sudah di-push ke GitHub dengan `.env.local` tetap terlindungi.

* **Server & Tunnel:** Container Docker sudah berjalan di NUC Windows 11 dan berhasil terhubung ke domain `https://photobooth.iqbalfauzan.my.id` melalui Cloudflare Tunnel dengan SSL/HTTPS aktif.

## 2. Daftar Pengecekan & Update yang Masih Diperlukan

Secara kode dan infrastruktur **sudah selesai**, namun ada beberapa langkah verifikasi akhir sebelum digunakan pada hari acara:

### A. Wajib Dilakukan Sebelum Acara (Pre-Event Checklist)

* \[ \] **Tes Live di HP Asli (Android Chrome & iPhone Safari):**

  * Buka `https://photobooth.iqbalfauzan.my.id/iqbal-aprilivia` lewat jaringan seluler (bukan WiFi lokal saja).

  * Pastikan ikon gembok **HTTPS** aktif, izin kamera depan muncul, dan rekaman suara bisa diputar kembali (khususnya di **Safari iOS**).

  * Tes tombol **Bagikan Momen** dan pastikan foto langsung muncul di Galeri serta di `/admin`.

* \[ \] **Ganti Aset Desain Final (jika masih dummy):**

  * Ganti `cover-default.jpg` dan 3 file bingkai PNG di folder `public/` dengan desain final acara.

  * Pastikan data acara (`slug`, judul, tanggal) di `events_db.json` pada Google Drive sudah sesuai.

* \[ \] **Pengaturan Daya NUC Windows 11:**

  * Buka **Settings > System > Power & battery > Screen and sleep**, lalu ubah pengaturan **Sleep** ke **Never** agar server tidak mati otomatis saat acara berlangsung.

  * Pastikan Docker Desktop disetel untuk berjalan otomatis saat Windows menyala (*Start Docker Desktop when you sign in to your computer*).

### B. Opsional (Rekomendasi Keamanan)

* \[ \] **Ganti `ADMIN_PIN`:** Saat ini masih menggunakan PIN default (`123456`). Jika ingin lebih aman saat acara publik, ubah nilai `ADMIN_PIN` di file `.env` pada server NUC lalu restart container.

## 3. Panduan Singkat Jika Ada Update Kode / Aset

Jika nanti ada perubahan kode atau penggantian bingkai PNG di folder `public/`:

1. **Di folder proyek utama (push perubahan ke GitHub):**

   ```
   git add .
   git commit -m "Update aset/fitur"
   git push origin main
   
   ```

2. **Di folder deployment NUC (`C:\Users\Win 11 Pro\virtual-photobooth`):**

   ```
   git pull origin main
   docker compose up -d --build
   
   ```

3. **Jika hanya mengubah file `.env` (misalnya ganti `ADMIN_PIN`):**

   ```
   docker compose up -d --force-recreate
   
   ```