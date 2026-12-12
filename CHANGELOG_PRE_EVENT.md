# Changelog & Panduan Pre-Event (Virtual Photobooth)

Pembaruan ini disiapkan secara khusus untuk menstabilkan aplikasi jelang hari H pernikahan. Seluruh prioritas berfokus pada ketahanan aplikasi terhadap error (resilience), keandalan hasil unggahan, dan keamanan akses moderasi.

## Ringkasan Perubahan per Tugas

* **Tugas A (Voice Note Stabil & Kompatibel):**  
  *Rekaman WebM dan m4a mentah sering kali bermasalah (durasi tidak ada/salah di Android, gagal diputar di iOS Safari).*  
  Solusi: Rekaman mikrofon (`mediaUtils.ts`) sekarang dilakukan secara utuh (tanpa `timeslice`), lalu otomatis di-decode, dicampur menjadi mono, di-_resample_ (16000 Hz), dan di-encode ulang menjadi format **WAV PCM 16-bit** murni langsung dari browser tamu sebelum dikirim. Komponen UI `<AudioPreview>` baru ditambahkan untuk mengganti tag `<audio>` bawaan, memastikan durasi tampil pasti dan memenuhi syarat "User Gesture" di iOS.

* **Tugas B (Ketahanan Database Drive & Backup):**  
  Mencegah bug fatal di mana jika proses baca dari Google Drive (API Timeout / 503) gagal, sistem secara keliru menganggap database kosong `[]` dan menimpanya (menghapus kenangan lama). Kini, bacaan yang gagal akan melempar error keras (menghentikan *upload* / rollback). Ditambahkan `fetchWithRetry` (*exponential backoff*) di `drive.ts`. Fungsi *append* kini secara otomatis membuat satu cadangan harian (rotating max 7 hari) ke Drive sebelum menambahkan data baru.

* **Tugas C (Rate Limit Adil per Perangkat):**  
  Banyak tamu berbagi koneksi WiFi yang sama di venue (1 IP Publik). Aturan *rate limit* global telah dilonggarkan menjadi 60 request / 5 menit, dengan tambahan batasan spesifik per perangkat (*device ID* yang persisten di `localStorage`) maksimal 3 kiriman per 5 menit. Memori yang menampung rate limit dan *idempotency* rutin dibersihkan setiap 60 detik.

* **Tugas D (Optimalisasi Thumbnail Galeri via Sharp):**  
  Tamu yang membuka galeri tidak lagi mengunduh foto asli berukuran 2 MB (yang dapat menghabiskan kuota host). API `/api/photo/[id]` telah mendukung resolusi spesifik (`?w=400`, `800`, `1600`) menggunakan pustaka `sharp` untuk melakukan *resize on-the-fly*. Hasil *resize* dicache di disk NUC (`.cache/thumbs`, ukuran maksimal 500MB). Caching respons dilengkapi dengan header `ETag` dan `Cache-Control`.

* **Tugas E (Sistem Kamera Dinamis):**  
  Tampilan *viewfinder* (layar kamera saat membidik) kini beradaptasi secara dinamis mengikuti *aspect ratio* slot dari bingkai foto yang dipilih (menggunakan panduan border putih transparant). Masalah memory/kamera tetap menyala saat tamu buru-buru membatalkan langkah (unmount) telah diatasi dengan penambahan flag `reqIdRef` saat melakukan negosiasi akses hardware.

* **Tugas F (Streaming Audio iOS Safari & Privasi Akses):**  
  API `/api/audio/[id]` telah diperkuat dengan implementasi header HTTP `Range` (HTTP 206 Partial Content) yang merupakan keharusan agar audio bisa dimainkan secara stabil di iOS Safari. API proxy foto dan audio sekarang wajib memvalidasi kepemilikan file; yaitu hanya *melayani* ID yang tervalidasi ada di database dan memiliki status *isApproved=true* (kecuali diakses oleh Admin). 

* **Tugas G (Keamanan Panel Admin):**  
  Verifikasi login di `/api/admin/login` kini terlindungi dari *Timing Attack* (menggunakan `crypto.timingSafeEqual` setelah mencocokkan hash `sha256`). Terdapat mekanisme blokir *brute-force* (5 gagal per 15 menit), jeda waktu (400ms per percobaan), serta fitur *Fail-Safe* di mana aplikasi menolak login jika `ADMIN_PIN` masih "123456" atau kurang dari 6 digit pada *environment production*.

* **Tugas H (Upload: Validasi, Idempotensi, Rollback):**  
  Server menolak ukuran file yang terlampau besar, memeriksa bytes JPEG *header* (FF D8 FF), dan mem-filter karakter yang merusak JSON pada Nama Tamu. Terdapat pencegahan "klik dobel" melalui *In-Flight Map* atas *idempotencyKey*. Bila penyimpanan database (akhir) gagal, foto yang telanjur masuk ke Drive otomatis langsung dihapus kembali (*Rollback* file yatim). Format ID diubah menjadi lebih terstruktur: `mem-TIMESTAMP_HEX`.

* **Tugas I (Penghapusan File Moderasi):**  
  Ketika Admin menghapus foto yang tak pantas di Panel Admin, API tidak hanya menghapus referensi di JSON, tetapi langsung memanggil `DELETE` API ke Google Drive sehingga Storage Anda tetap bersih. Fitur "Sembunyikan" (hide) beroperasi secara aman lewat filter Server, alih-alih merubah *Permission* Google Drive yang rawan *rate-limited*.

* **Tugas J (UI, Share API, Error Handler & Healthcheck):**  
  Menggunakan `Web Share API` jika didukung oleh HP (*Native Sharing* Instagram/WA). Muncul notifikasi "Salin Link (Buka di Chrome/Safari)" jika tamu mengakses via in-app browser (Instagram/TikTok/Line). Ditambahkan `/api/health` untuk memastikan token Drive hidup. Dockerfile telah di-upgrade ke node:22-alpine dengan fitur HEALTHCHECK.

* **Tugas K (Perbaikan Bug False Positive "Error 4" AudioPreview di iPhone Safari):**  
  *Penyebab Bug:*  
  1. Pada iPhone Safari (WebKit), pembuatan Blob URL di komponen parent (`Step6Audio` & `Step7Review`) serta pencabutan via `URL.revokeObjectURL` yang agresif saat re-render atau unmount (seperti transisi antar langkah atau rekam ulang) memotong akses buffer data audio yang sedang dibaca oleh engine WebKit, memicu `MediaError: code 4` (`MEDIA_ERR_SRC_NOT_SUPPORTED`).  
  2. Safari kerap menembakkan event `error` pasif transien sesaat sebelum metadata/decoding blob selesai diinisialisasi atau saat buffer ditata ulang, meskipun suara sebenarnya dapat dimainkan normal.  
  *Ringkasan Perubahan:*  
  1. **Enkapsulasi Blob URL di AudioPreview (`AudioPreview.tsx`):** Komponen kini menerima prop `blob?: Blob | null` (di samping `src`). Siklus hidup Blob URL dikelola secara mandiri di dalam `AudioPreview` dengan penundaan pencabutan (`revokeObjectURL`) selama 1.000 ms pada saat *unmount* atau pergantian blob agar buffer pembacaan WebKit tidak terputus.  
  2. **Error Pasif Disembunyikan, Hanya Error Pemutaran Nyata yang Tampil:** Event `error` pasif dari elemen `<audio>` tidak pernah lagi menampilkan teks error ke tamu (hanya dicatat via `console.debug`). Pesan error hanya ditampilkan ke tamu bila pemutaran benar-benar gagal setelah aksi tamu (yakni: `audio.play()` menolak promise selain `AbortError`, atau tidak ada event `playing`/`timeupdate` dalam 3 detik disertai `audio.error`). Pesan ramah *"Suara belum bisa diputar. Ketuk lagi untuk mencoba."* disajikan dengan tombol *"Coba lagi"* untuk memuat ulang dan memutar audio dari gesture klik. Detail teknis hanya dimunculkan jika URL mengandung parameter `?debug=1` atau di luar mode produksi.  
  3. **Pembersihan di Parent Components (`Step6Audio.tsx` & `Step7Review.tsx`):** Menghapus seluruh instansiasi `URL.createObjectURL` dan `URL.revokeObjectURL` di parent, serta langsung meneruskan `audio.blob` dan `draft.audio.blob` ke prop `blob` milik `<AudioPreview>`. Seluruh view (Step 6, Step 7, MemoryDetailModal di galeri, dan Admin) menggunakan satu komponen yang seragam tanpa duplikasi.

---

## Konfigurasi Environment Baru
*(Pastikan disesuaikan di `.env` server NUC)*

* `UPLOAD_RATE_LIMIT_MAX=60` (Batas upload dari IP venue)
* `UPLOAD_RATE_LIMIT_WINDOW_SEC=300` (Jendela waktu 5 menit)
* `ADMIN_PIN=********` (Wajib diubah jadi ≥6 digit/huruf rahasia)
* `ADMIN_SESSION_SECRET=********************************` (Wajib diubah jadi acak minimal 32 karakter)

---

## Langkah Deploy di NUC

Karena `NEXT_PUBLIC_*` ikut tertanam saat *build*, perubahan env client-side mewajibkan rebuild. Jalankan berurutan:

```bash
git pull origin main
docker compose up -d --build
```
Aplikasi akan tersedia kembali di port `3005` dalam waktu singkat.

### Verifikasi Izin Volume Cache Docker
Pastikan direktori cache disk thumbnail dapat ditulis oleh user `nextjs` (UID 1001) dan tidak dimiliki oleh `root`:
```bash
# 1. Cek kepemilikan folder di dalam kontainer:
docker exec -it virtual-photobooth ls -ld /app/.cache/thumbs
# Output yang benar: drwxr-xr-x ... nextjs nodejs ... /app/.cache/thumbs

# 2. Uji coba tulis file sebagai user nextjs:
docker exec -u nextjs -it virtual-photobooth touch /app/.cache/thumbs/test.tmp
docker exec -it virtual-photobooth rm /app/.cache/thumbs/test.tmp
```

---

## Prosedur Rollback ⏪

Jika terjadi kendala darurat di server produksi, lakukan langkah rollback berikut:

### 1. Rollback Source Code & Build Ulang
```bash
# Kembali ke commit atau tag stabil sebelumnya (misal commit_hash_lama):
git checkout <commit_hash_lama>

# Rebuild dan jalankan ulang container:
docker compose up -d --build
```

### 2. Rollback Image Docker (Bila ada tag image sebelumnya)
```bash
# Hentikan container berjalan:
docker compose down

# Jalankan image tag sebelumnya:
docker run -d --name virtual-photobooth --restart unless-stopped -p 3005:3000 --env-file .env -v nextjs-cache:/app/.cache virtual-photobooth:<tag_sebelumnya>
```

---

## Konfigurasi Cache Rule Cloudflare ☁️

Untuk mengoptimalkan bandwidth hosting NUC dan memastikan foto galeri di-cache di CDN Cloudflare:
1. Buka Dashboard Cloudflare -> Pilih Domain -> **Caching** -> **Cache Rules** -> **Create Rule**.
2. Beri nama: `Cache Photobooth Photos`.
3. Atur ekspresi:
   - Field: `URI Path`
   - Operator: `starts with`
   - Value: `/api/photo/`
4. Atur Cache settings:
   - **Cache Eligibility:** `Eligible for cache`
   - **Edge TTL:** `Respect origin` (Origin mengirim `s-maxage=600`, sehingga Cloudflare otomatis menyimpan cache selama maksimal 10 menit).
   - **Browser TTL:** `Respect origin` (Browser menyimpan cache 1 jam).
5. **Keamanan Privasi:** Respons dari sesi Admin atau foto hidden secara otomatis mengirim `Cache-Control: private, no-store`, sehingga Cloudflare TIDAK AKAN pernah menyimpan atau mengekspos foto admin/hidden ke publik.

---

## Checklist Tes Manual (HP Asli) 📱

Sebelum acara berjalan, pastikan menjalankan skenario ini secara langsung menggunakan **Smartphone Asli** (bukan sekadar Chrome DevTools).

**1. Android (Browser Google Chrome - via Paket Data/Seluler):**
- [ ] Buka aplikasi, izinkan akses Kamera & Mikrofon.
- [ ] Masuk ke mode bidik foto: pastikan rasio viewfinder mirip dengan ukuran kotak pose foto.
- [ ] Di langkah pesan suara: rekam suara ± 4 detik lalu Stop. Pastikan durasi total tercatat akurat (~0:04).
- [ ] Kirim rekaman.
- [ ] Buka Galeri ("Jelajahi Kenangan") dan dengarkan suara sendiri, pastikan suara bisa diputar hingga habis.
- [ ] Putuskan koneksi Internet sesaat, tekan tombol Kirim berulang kali. Saat koneksi kembali, tidak ada 2 kiriman duplikat yang sama.

**2. iPhone (Browser Safari iOS - via Paket Data/Seluler):**
- [ ] **Rekam VN:** Rekam pesan suara di Step 6; pastikan AudioPreview muncul dan **TIDAK ada teks Error 4** atau "Gagal memuat rekaman suara".
- [ ] **Cek di Step 7 (Preview):** Tekan "Lanjut ke Preview"; pastikan AudioPreview di Step 7 tetap tampil bersih tanpa teks Error.
- [ ] **Play Berulang:** Tekan tombol Play ▶ dan Jeda ⏸ beberapa kali di Step 6 dan Step 7; pastikan progress bar berjalan mulus dan suara terdengar jernih tanpa error.
- [ ] **Rekam Ulang:** Di Step 6, coba rekam ulang VN baru; pastikan audio me-reset durasi dan tidak memicu Error 4 saat blob baru terbentuk.
- [ ] **Pindah Kembali/Maju:** Di Step 7 tekan "← Kembali" ke Step 6, lalu tekan "Lanjut ke Preview" kembali ke Step 7; pastikan audio tidak rusak atau memunculkan error setelah unmount/remount.
- [ ] **Putar di Galeri:** Kirim kenangan, buka di Galeri ("Jelajahi Kenangan"), klik kenangan tersebut, dan putar rekaman suara via endpoint `/api/audio/[id]`.
- [ ] **Web Share:** Di halaman sukses (Step 8), tekan tombol "Bagikan" / "Unduh". Layar *Native Share* iOS harus muncul agar foto bisa langsung di-*Save to Photos* atau dibagikan ke WhatsApp.
- [ ] **Cross-Device:** Dengarkan rekaman milik perangkat Android di iOS, dan dengarkan rekaman iOS di Android.

**3. Panel Admin (via Laptop / NUC):**
- [ ] Login menggunakan `ADMIN_PIN`. (Cobalah salah memasukkan PIN 5 kali, pastikan akun terkunci selama 15 menit).
- [ ] Temukan salah satu hasil percobaan, klik "Sembunyikan". Refresh Galeri publik tamu; foto wajib tak terlihat.
- [ ] Di Galeri publik, catat ID salah satu foto orang lain (klik Kanan Foto -> Open Image in New Tab -> lihat ID-nya di URL). Lalu di Admin hapus (Delete) foto tersebut dari sistem. Akses ulang URL ID tersebut dan pastikan tampil error `404 Not Found`.

**4. Limitasi Traffic Wi-Fi Venue (Dua HP):**
- [ ] Hubungkan 2 perangkat ke 1 koneksi WiFi (misal *tethering*). Lakukan upload berurutan. Keduanya harus sukses tanpa terkena error rate limit IP (berkat pelonggaran ke 60/5-menit).

---

## Checklist Tes HP Asli — Poles UI & UX Minimalis

Jalankan pengujian ini di **iPhone Safari (iOS 16+)** dan **Android Chrome** menggunakan jaringan data seluler dan Wi-Fi venue:

**1. Navigasi Penuh & Kamera (Step 1 s/d Step 8):**
- [ ] Alur penuh Step 1 - 8 terasa halus tanpa kedip (animasi masuk ~280ms berjalan lancar di HP kelas menengah).
- [ ] Kamera menyala saat masuk Step 5 dan **langsung padam** saat berpindah langkah (indikator lampu hijau/oranye kamera di poni iPhone atau status bar Android padam seketika setelah meninggalkan Step 5).
- [ ] Tidak ada remount berulang pada viewfinder kamera saat pose diambil.
- [ ] Voice Note di Step 6 direkam, diputar melalui `<AudioPreview>` tanpa teks error apa pun, dan rekam ulang berfungsi bersih.

**2. Alur Pengiriman Kenangan (Step 7 Review):**
- [ ] **Ketuk Cepat (Double-Submit):** Ketuk tombol "Bagikan Momen" berkali-kali dengan cepat. Pastikan tombol langsung nonaktif (disabled) pada ketukan pertama melalui guard sinkron (`isSubmittingRef`) dan hanya ada tepat 1 kiriman yang terkirim ke server.
- [ ] **Indikator Progres Bertahap:** Spinner `Loader2` berputar, dan teks progres berubah berbasis waktu nyata (0-3s "Memproses foto...", 3-10s "Mengunggah kenangan...", >10s "Hampir selesai...", >25s "Koneksi sedang lambat...").
- [ ] **Overlay Pelindung:** Kartu pratinjau tertutup overlay semi-transparan dengan status jelas; tombol "Kembali" dan kontrol audio tidak dapat ditekan saat pengiriman berlangsung.
- [ ] **Proteksi Tab:** Saat pengiriman berjalan, coba tutup tab browser; dialog peringatan browser (`beforeunload`) harus muncul.
- [ ] **Simulasi Jaringan Terputus / Mode Pesawat:** Aktifkan mode pesawat saat mengirim. Sistem harus menampilkan pesan error yang ramah dengan ikon `AlertCircle`, tombol berganti menjadi "Coba Kirim Ulang", draft kenangan (nama, foto, audio) tetap utuh, dan tombol "Kembali" aktif kembali. Kirim ulang setelah koneksi pulih tidak menghasilkan file duplikat (menggunakan `idempotencyKey` yang sama).

**3. Galeri & Modal Kenangan:**
- [ ] Modal kenangan terbuka dengan animasi halus (`overlay-in` dan `modal-in`).
- [ ] Saat modal terbuka, scroll body halaman belakang terkunci rapat (tidak bisa scroll halaman di balik modal).
- [ ] Menekan tombol silang (✕), mengetuk overlay luar hitam, atau menekan tombol `Escape` pada keyboard menutup modal secara instan.
- [ ] Audio yang sedang berputar di dalam modal otomatis berhenti ketika modal ditutup.

**4. Mode Hemat Daya & Preferensi Aksesibilitas:**
- [ ] Aktifkan mode "Kurangi Gerakan" (*Reduce Motion*) pada pengaturan HP (iOS: Settings > Accessibility > Motion > Reduce Motion; Android: Settings > Accessibility > Remove animations). Pastikan seluruh animasi CSS otomatis ditiadakan/beralih ke transisi instan tanpa efek translateY/scale.
- [ ] Semua tombol dan target interaktif memiliki area sentuh minimal 44x44 px dan `focus-visible` ring yang jelas.
- [ ] Tidak ada emoji atau simbol keyboard karakter mentah yang tersisa di seluruh antarmuka tamu (diverifikasi bersih via `scripts/check-emoji.mjs`).

