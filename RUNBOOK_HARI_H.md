# RUNBOOK HARI H - VIRTUAL PHOTOBOOTH

> **Catatan branch `trial/aprilivia`:** dokumen ini adalah catatan sistem **PRODUKSI** (photobooth.iqbalfauzan.my.id, slug `iqbal-aprilivia`) dan sengaja tidak diubah. Untuk versi trial (aprilivia.iqbalfauzan.my.id/photobooth, slug `aprilivia-iqbal`, urutan nama "Aprilivia & Iqbal", palet sage) lihat `deploy/trial/README.md` dan `docs/THEME_STATIONERY_GOLD.md`.

Dokumen operasional ringkas untuk memastikan sistem berjalan lancar sebelum, selama, dan setelah acara.

## 1. Pra-acara (H-1)
- **Backup Manual DB:** Buka Google Drive, unduh salinan `events_db.json` dan `memories_db.json`.
- **Cek Kesehatan (Healthcheck):** Buka URL `/api/health` di browser. Harus tampil `{"status":"ok","message":"Sistem berjalan normal"}`.
- **Cek Container:** Di server NUC, buka terminal dan jalankan `docker ps`. Pastikan container `virtual-photobooth` berstatus **Up** dan **(healthy)**.
- **Tes End-to-End:** 
  - Kirim 1 foto tes beserta suara dari HP.
  - Cek apakah foto muncul di Galeri dan di Panel Admin (`/admin`).
  - Scan QR Code dari layar Panel Admin menggunakan Android dan iPhone untuk memastikan URL acara benar.
- **Pengaturan Server NUC:**
  - Setel Windows Sleep ke "Never".
  - Pastikan Docker Desktop disetel "Start on Boot".
  - Tunda Windows Update selama acara berlangsung.
  - Hubungkan NUC ke UPS (jika tersedia).

## 2. Saat Hari H (Operasional & Troublehooting)
- **Tugas Admin:** 1 atau 2 orang panitia memegang akses Panel Admin (`/admin`).
- **Cara Login:** Buka `/admin`, masukkan PIN yang telah disepakati (jangan gunakan default "123456").
- **Moderasi Foto:** Jika ada foto tak pantas, klik "Sembunyikan" (menghilangkan dari galeri tapi data tetap aman) atau "Hapus" (menghapus permanen dari database dan Google Drive).
- **Penanganan Masalah (Troubleshooting):**
  - **Server Mati/Error 502:**
    1. Cek container: `docker ps`
    2. Cek log terakhir: `docker logs --tail 100 virtual-photobooth`
    3. Restart container: `docker compose restart`
    4. Cek status Cloudflare Tunnel.
    5. Cek koneksi internet NUC.
  - **Admin Terkunci (Lockout):** Jika salah PIN 5x, IP admin akan terblokir 15 menit. Solusi cepat: Login pakai HP dengan jaringan seluler berbeda, ATAU restart container (`docker compose restart`) untuk mereset memori lockout.
  - **Google Drive Error / Lambat:** Aplikasi punya perlindungan. Jangan matikan server saat Drive melambat. Biarkan fitur retry otomatis berjalan. Tamu mungkin butuh menekan tombol "Kirim" beberapa kali, tetapi DB tidak akan tertimpa/rusak.

## 3. Rollback (Darurat)
Jika deploy terbaru menyebabkan error fatal pada Hari H:
1. Tandai error: `git tag failed-event`
2. Lihat commit/tag sebelumnya: `git log --oneline`
3. Kembalikan ke versi stabil: `git checkout <commit_sebelumnya>`
4. Jalankan ulang: `docker compose up -d --build`
Atau gunakan tag docker lama jika tersedia.

## 4. Pasca-acara (Arsip & Penutupan)
1. **Jalankan Skrip Arsip:** Di laptop lokal, jalankan `node scripts/export_event.mjs --slug iqbal-aprilivia`. (Menyalin semua foto & audio beserta `manifest.csv` ke folder lokal).
2. **Cadangkan Lokal:** Simpan folder hasil ekspor ke harddisk eksternal atau penyimpanan cloud lain.
3. **Nonaktifkan Acara:** Buka `events_db.json` di Drive, ubah `"isActive": true` menjadi `"isActive": false` untuk acara tersebut agar tidak menerima unggahan baru lagi.

## 5. Konfigurasi Cloudflare Cache Rule
Agar server NUC tidak terbebani permintaan foto:
- Buka dashboard Cloudflare > Cache Rules.
- Buat rule untuk URI Path `starts with` `/api/photo/`.
- Atur "Eligible for cache", Edge TTL "Respect origin", Browser TTL "Respect origin".
- *Perhatian:* Jangan pernah cache URL `/admin` atau `/api/admin/*`.

## 6. Pemantauan Uptime (Opsional)
- Gunakan layanan gratis seperti UptimeRobot.
- Daftarkan URL: `https://photobooth.iqbalfauzan.my.id/api/health`
- Pantau notifikasi via email/Telegram jika server down.

## 7. Langkah Satu Kali Setelah Deploy Baru (Revoke Public)
Jika ada foto lama dengan izin *anyone* di Drive, jalankan skrip berikut di NUC:
1. `node scripts/revoke_public.mjs --dry-run` (Untuk melihat daftar file terdampak).
2. Jika aman, jalankan `node scripts/revoke_public.mjs`.
3. Verifikasi dengan membuka link foto lama langsung ke Drive via Incognito browser (harus diblokir Google).
