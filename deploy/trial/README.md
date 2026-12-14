# Deploy TRIAL: Aprilivia & Iqbal di `/photobooth`

- Branch: `trial/aprilivia`. Tidak di-merge ke `main`.
- URL trial: **https://aprilivia.iqbalfauzan.my.id/photobooth**
- Produksi (tidak disentuh): https://photobooth.iqbalfauzan.my.id/iqbal-aprilivia, dari branch `main`, container `virtual-photobooth`, port 3005.

## Kenapa tidak bisa di Cloudflare Pages murni

Aplikasi ini adalah Next.js dengan **server Node**:

- API upload, galeri, proxy foto/audio, admin
- `sharp` untuk thumbnail
- cache disk `.cache/thumbs`
- akses Google Drive dengan rahasia server

Cloudflare Pages statis tidak bisa menjalankan semua itu. Karena itu, trial dijalankan sebagai **container Docker kedua** di server yang sama dengan produksi, lalu dibuka lewat Cloudflare (Tunnel, plus Worker bila perlu).

| | Produksi | Trial |
|---|---|---|
| Branch | `main` | `trial/aprilivia` |
| Folder di server | folder produksi yang sekarang | folder **terpisah**, mis. `~/aprilivia-photobooth` |
| Compose project / container | `virtual-photobooth` | `aprilivia-photobooth` |
| Port host | 3005 | 3006 |
| Env | `.env` | `.env.trial` |
| Data Google Drive | folder dan `events_db.json` produksi | folder dan `events_db.json` **trial** |
| Slug acara | `iqbal-aprilivia` | `aprilivia-iqbal` |
| Base path | `/` | `/photobooth` (hardcode di `src/lib/basePath.ts`) |

## 1. Siapkan data Drive khusus trial (manual, sekali)

1. Di Google Drive, buat folder baru `aprilivia-photobooth`, **di luar** folder produksi. Di dalamnya buat:
   - folder `aprilivia-iqbal/` berisi subfolder `photos/` dan `audios/`
   - file `aprilivia-iqbal/memories.json` berisi `[]`
2. Buat `aprilivia-photobooth/events_db.json` berisi array satu elemen dari `docs/EVENT_APRILIVIA_IQBAL.trial.json`. Ganti keempat placeholder `<ID_..._TRIAL_...>` dengan ID folder/file trial dari URL Drive.
3. Catat ID folder `aprilivia-photobooth` dan ID file `events_db.json` trial.

## 2. Siapkan folder dan env di server

Jalankan di server (PowerShell atau Git Bash di NUC).

```bash
git clone --branch trial/aprilivia https://github.com/iqballfau/virtual-photobooth.git aprilivia-photobooth
```

```bash
cd aprilivia-photobooth
```

```bash
cp .env.trial.example .env.trial
```

Isi `.env.trial`:

- `GOOGLE_DRIVE_ROOT_FOLDER_ID` dan `GOOGLE_EVENTS_DB_FILE_ID` = ID **trial** dari langkah 1.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` boleh sama dengan produksi bila akun Google-nya sama.
  - Bila scope token hanya `drive.file`, file yang dibuat manual di Drive tidak terbaca. Buat token dengan scope `.../auth/drive`, atau buat folder/file trial lewat aplikasi yang sama.
- `ADMIN_PIN` dan `ADMIN_SESSION_SECRET` **baru**, berbeda dari produksi.

Pastikan **tidak ada** file `.env` atau `.env.local` produksi di folder ini.

## 3. Build dan jalankan container trial

```bash
docker compose build
```

```bash
docker compose up -d
```

Cek container:

```bash
docker ps --filter name=aprilivia-photobooth
```

```bash
curl -s http://localhost:3006/photobooth/api/health
```

`docker compose` di folder ini memakai project `aprilivia-photobooth`, jadi tidak menyentuh container `virtual-photobooth`.

Saat build, server butuh akses ke Google Fonts (`next/font`).

## 4. Hubungkan domain (pilih satu)

### Opsi A: `aprilivia.iqbalfauzan.my.id` belum dipakai project lain

Di Cloudflare Zero Trust:

1. Buka Networks, lalu Tunnels, lalu tunnel yang sekarang melayani produksi, lalu Public Hostnames, lalu Add.
2. Isi:
   - Subdomain: `aprilivia`
   - Domain: `iqbalfauzan.my.id`
   - Path: `photobooth.*`
   - Service: `HTTP` → `localhost:3006` (atau `host.docker.internal:3006` bila `cloudflared` berjalan di dalam Docker)
3. Hostname produksi `photobooth.iqbalfauzan.my.id` **jangan diubah**.

Contoh versi file config ada di `cloudflared-ingress.example.yml`.

### Opsi B: `aprilivia.iqbalfauzan.my.id` sudah dipakai undangan (Cloudflare Pages)

1. Tambahkan public hostname tunnel **baru** `aprilivia-photobooth-origin.iqbalfauzan.my.id` → `localhost:3006`.
2. Deploy Worker proxy dari folder `deploy/trial/cloudflare-worker`. Route-nya `aprilivia.iqbalfauzan.my.id/photobooth*`.

   ```bash
   cd deploy/trial/cloudflare-worker
   ```

   ```bash
   npx wrangler login
   ```

   ```bash
   npx wrangler deploy
   ```

3. Setelah deploy, buka `https://aprilivia.iqbalfauzan.my.id/photobooth` dan pastikan yang tampil photobooth, bukan 404 dari Pages.
   - Bila Pages masih menang, pindahkan proxy ke Pages Function di project undangan: `functions/photobooth/[[path]].js` dengan isi yang sama.

Catatan opsi B:

- **IP tamu:** permintaan dari Worker tiba di server dengan `cf-connecting-ip` milik Worker. Akibatnya semua tamu terlihat sebagai satu IP:
  - batas upload per IP menjadi batas bersama (naikkan `UPLOAD_RATE_LIMIT_MAX` di `.env.trial`, defaultnya sudah 60)
  - salah PIN admin 5× mengunci semua admin selama 15 menit
  - batas per perangkat (`x-device-id`) tetap bekerja
- **Hostname origin bisa diakses langsung.** Bila perlu, lindungi dengan Cloudflare Access.

## 5. Setelah deploy

1. Purge cache Cloudflare untuk `aprilivia.iqbalfauzan.my.id/photobooth*`.
2. Uji:
   - `/photobooth`: Tampilan A, lalu B, lalu galeri, lalu upload
   - `/photobooth/admin`
   - refresh di tiap halaman
   - pratinjau link di WhatsApp
3. Data uji hanya muncul di folder Drive `aprilivia-photobooth`. Cek juga bahwa galeri produksi tidak berubah.

## Rute di bawah `/photobooth`

| URL | Isi |
|---|---|
| `/photobooth` | Halaman utama acara `aprilivia-iqbal` (Tampilan A, lalu B, alur foto, galeri "Lihat Doa & Kenangan") |
| `/photobooth/admin` | Panel moderasi trial |
| `/photobooth/api/*` | API (upload, galeri, foto, audio, health, admin) |
| `/photobooth/iqbal-aprilivia`, `/photobooth/aprilivia-iqbal` | redirect ke `/photobooth` |
| `/` di origin (mis. `localhost:3006/`) | redirect ke `/photobooth` |

Galeri "Lihat Doa & Kenangan" adalah tampilan di dalam halaman yang sama, bukan rute terpisah. Refresh dari galeri kembali ke halaman utama acara; ini sama dengan perilaku produksi. Semua halaman dirender server, jadi tidak perlu SPA fallback atau `_redirects`.
