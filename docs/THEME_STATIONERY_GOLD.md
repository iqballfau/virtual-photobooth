# Tema undangan (`stationery-gold`), palet TRIAL "Fresh Romantic"

> **Branch `trial/aprilivia`.** Palet Maroon/Cream/Gold produksi diganti palet Sage, Soft Green, Blush, dan Light Brown.
>
> - Id preset tetap `stationery-gold`, dan varian Tailwind tetap `wedding:`, agar data event dan struktur komponen tidak berubah.
> - Palet produksi yang asli ada di branch `main`.

Tema visual untuk acara **Aprilivia Ipara Suryana & Iqbal Fauzan** (slug `aprilivia-iqbal`). Tema hanya aktif untuk acara yang memakai preset ini. Acara lain tampil persis seperti sebelumnya.

---

## 1. Token warna dan aturan kontras

Token didefinisikan sebagai kanal RGB `--color-*` di `src/app/globals.css`, lalu didaftarkan di `tailwind.config.ts` sebagai `wedding-*`. Dengan begitu token mendukung opacity, misalnya `bg-wedding-primary/10`. Nilai hex yang sama ada di `src/lib/themePresets.ts` dan `scripts/generate_event_assets.mjs`.

| CSS variable | Token Tailwind | Hex | Kegunaan |
|---|---|---|---|
| `--color-bg` | `wedding-bg` | `#F8F8F8` | latar utama (White), input, kertas bingkai |
| `--color-surface` | `wedding-surface` | `#C8D8B8` | kartu, kotak ucapan, tile galeri (Soft Green) |
| `--color-primary` | `wedding-primary` | `#6F8F6B` | Sage: ikon, garis luar kartu, ornamen, progress audio |
| `--color-primary-strong` | `wedding-primary-strong` | `#5B7957` | tombol berteks putih, nama pasangan (script), fokus ring |
| `--color-primary-hover` | `wedding-primary-hover` | `#4E6A4A` | hover/active tombol |
| `--color-primary-ink` | `wedding-primary-ink` | `#435A40` | teks sage kecil (judul bagian, tombol outline, tautan) |
| `--color-accent` | `wedding-accent` | `#F6C8CF` | Blush: badge, border tombol, aksen di latar gelap (dekoratif di latar terang) |
| `--color-border` | `wedding-border` | `#C9A27A` | Light Brown: garis dalam, divider, bingkai (dekoratif) |
| `--color-earth` | `wedding-earth` | `#6B4F33` | teks aksen hangat (label "INTIMATE WEDDING", nomor langkah, "&") |
| `--color-text` | `wedding-text` | `#2D362C` | teks utama; latar kamera dan backdrop viewer |
| `--color-on-primary` | `wedding-on-primary` | `#F8F8F8` | teks di atas tombol sage |

**Keputusan kontras (WCAG AA):**

- Teks putih di atas Sage `#6F8F6B` hanya **3,40:1**, dan teks gelap di atasnya juga hanya 3,47:1. Keduanya gagal AA untuk teks biasa.
  - Karena itu tombol berteks putih memakai sage tua `#5B7957` (4,58:1), dengan hover `#4E6A4A` (5,67:1).
  - `#6F8F6B` dipakai untuk ikon, garis, dan dekorasi.
- Teks sage kecil memakai `#435A40` (7,13:1 di putih, 5,03:1 di Soft Green).
- Putih di atas Soft Green hanya 1,42:1, jadi semua teks di kartu memakai warna gelap.
- Blush (1,40:1) dan Light Brown (2,21:1) di latar terang hanya untuk dekorasi, bukan teks.
- Overlay saat mengirim memakai `primary-ink/85`. Teks putih di atasnya tetap ≥ 4,83:1 meski foto di bawahnya putih.
- Placeholder input memakai `text/70` (4,78:1).

Hasil `node scripts/check-contrast.mjs` (semua lulus):

| Pasangan | Rasio | Ambang |
|---|---|---|
| text / bg | 11,80:1 | 4,5 |
| text / surface | 8,34:1 | 4,5 |
| text/80 / surface | 5,11:1 | 4,5 |
| text/70 / bg (placeholder) | 4,78:1 | 4,5 |
| primary-ink / bg | 7,13:1 | 4,5 |
| primary-ink / surface | 5,03:1 | 4,5 |
| on-primary / primary-strong | 4,58:1 | 4,5 |
| on-primary / primary-hover | 5,67:1 | 4,5 |
| earth / bg | 7,08:1 | 4,5 |
| earth / surface | 5,00:1 | 4,5 |
| text / accent (badge) | 8,40:1 | 4,5 |
| on-primary / overlay primary-ink 85% di atas putih | 4,83:1 | 4,5 |
| primary-strong / surface (script 42 px, fokus ring) | 3,24:1 | 3 |

Pemetaan dari token produksi:

| Lama | Baru |
|---|---|
| `maroon` | `primary-strong` (latar tombol), `primary-ink` (teks), `primary` (border), `primary-strong` (fokus ring) |
| `maroon-deep` | `primary-hover` |
| `cream` | `surface` (kartu), `on-primary` (teks di tombol), `bg` (input, tombol kamera) |
| `linen` | `bg` |
| `gold` | `border` |
| `gold-soft` | `accent` |
| `gold-deep` | `earth` |
| `ink` | `text` |

## 2. Tipografi

Dimuat lewat `next/font/google` di `src/app/layout.tsx`. Font hanya mendefinisikan CSS variable di `<html>` dan baru dipakai di dalam scope tema.

| Peran | Font | Bobot | Utility | Preload |
|---|---|---|---|---|
| Nama panggilan, judul besar (>= 32 px) | Great Vibes | 400 | `font-script` | tidak |
| Label kapital, judul step, nama lengkap, tanggal | Cormorant Garamond | 500/600/700 | `font-wedding-serif`; `.font-serif` di dalam scope | tidak |
| Paragraf, tombol, form, galeri | Plus Jakarta Sans | 400/500/600 | `font-wedding-sans`; default di dalam scope | ya |

- `font-serif` dan `font-sans` bawaan Tailwind **tidak diubah**, jadi acara lain tetap memakai font lamanya.
- Di dalam scope tema, serif memakai angka tegak (`lining-nums`), karena angka old-style Cormorant sulit dibaca pada tanggal.
- Font diunduh dari Google saat **build**. Server build (Docker) perlu akses ke `fonts.googleapis.com` dan `fonts.gstatic.com`. Saat runtime, font disajikan dari server sendiri.

## 3. Mengaktifkan preset pada sebuah acara

Aturan di `src/lib/themePresets.ts` (`resolveThemePreset`):

1. Field `themePreset` di data event berisi id valid (`"stationery-gold"`): preset itu aktif.
2. `themePreset` ada tetapi kosong, `"none"`, atau tidak dikenal: **tanpa preset**. Ini cara mematikan tema.
3. `themePreset` tidak ada: fallback per slug. Saat ini hanya `aprilivia-iqbal` yang memakai `stationery-gold`.

**Prioritas warna: preset lebih tinggi dari `event.theme`.** `BoothFlow` membuat salinan event dengan `theme` ditimpa palet preset, lalu meneruskannya ke semua step.

### Mekanisme scoping (jaminan acara lain tidak berubah)

- **Tanpa preset**, `BoothFlow` mengembalikan JSX dan objek `event` yang **sama persis** seperti sebelumnya. Tidak ada wrapper, latar, atau kelas tambahan.
- **Dengan preset**, alur dibungkus `<div data-theme="stationery-gold">` (beserta `color-scheme: light`, agar mode gelap iOS tidak mengubah warna).
  - Wrapper ini diletakkan di luar elemen beranimasi, agar latar `position: fixed` tetap relatif ke viewport.
- Gaya tema ditulis dengan varian Tailwind `wedding:`, yaitu plugin bawaan `tailwindcss/plugin` yang menghasilkan selector `[data-theme="stationery-gold"] &`. Kelas ini tidak pernah berlaku di luar scope.
- Splash, Cover, dan modal galeri punya cabang JSX bertema yang hanya dirender bila preset aktif.
- **Bukti:** screenshot Playwright tujuh layar acara non-preset (Splash, Cover, Nama x2, Bingkai, Kamera, Galeri) dibandingkan dengan kode sebelum tema, dan berbeda **0 piksel**.

## 4. Field opsional baru pada data event

Ditambahkan ke `EventRecord` (`src/types/booth.ts`), semuanya opsional. Acara lama tetap valid.

| Field | Contoh | Fallback bila kosong |
|---|---|---|
| `themePreset` | `"stationery-gold"` | per slug (lihat bagian 3) |
| `coupleShortName` | `"Aprilivia & Iqbal"` | `title` tanpa awalan "Wedding Memories:" |
| `coupleFullNames` | `"Aprilivia Ipara Suryana & Iqbal Fauzan"` | tidak ditampilkan |
| `eventLabel` | `"PERNIKAHAN INTIMATE"` | "Wedding Memories" |
| `location` | `"GARUT"` | tidak ditampilkan |
| `schedule` | `"Akad Nikah: 08.00 - 10.00 WIB"` | tidak ditampilkan |
| `welcomeMessage` | sambutan singkat | tidak ditampilkan |

Field lama `eventDate` dipakai untuk baris tanggal, misalnya `"MINGGU, 10 JANUARI 2027"`.

- Teks UI dibaca dari data event lebih dulu. Untuk slug `aprilivia-iqbal` ada satu objek fallback di `src/lib/eventInfo.ts`, dipakai **hanya** untuk field yang belum diisi di Drive.
- Karena data event diutamakan, nilai lama di Drive (misalnya `eventDate` tanpa "MINGGU,") akan tetap tampil sampai Drive diperbarui.

Contoh data lengkap (tanpa ID asli): [`docs/EVENT_APRILIVIA_IQBAL.trial.json`](./EVENT_APRILIVIA_IQBAL.trial.json).

Untuk memperbarui `events_db.json` di Drive (dry-run dulu, lalu `--apply`):

```bash
node scripts/fix_events_db.mjs
```

```bash
node scripts/fix_events_db.mjs --apply
```

## 5. Komponen

- `src/components/ui/WeddingOrnaments.tsx`:
  - `StationeryCard` (light/dark, double-line border dan sudut notched)
  - `BotanicalDivider`
  - `BotanicalBackdrop`: latar linen tetap; hanya gradien CSS tipis dan siluet daun opacity 0,07; tanpa filter SVG, `background-attachment: fixed`, atau animasi
  - Semua SVG inline 0,5–1,2 KB, `aria-hidden`, garis `vector-effect="non-scaling-stroke"`.
- `src/components/ui/InvitationDetails.tsx`: susunan teks undangan di Splash dan Cover. Semua teksnya dari data event.
- Step5Camera, Step6Audio, Step7Review, dan AudioPreview hanya mendapat **tambahan kelas `wedding:*`**. Bila semua token itu dihapus, file-filenya identik byte demi byte dengan versi sebelum tema.

## 6. Aset statis yang diregenerasi

| File | Ukuran piksel | Catatan |
|---|---|---|
| `public/frames/frame-2strip-1080x1620.png` | 1080x1620 | sekitar 49 KB |
| `public/frames/frame-3strip-1080x1920.png` | 1080x1920 | sekitar 52 KB |
| `public/frames/frame-single-1080x1350.png` | 1080x1350 | sekitar 46 KB |
| `public/images/cover-default.jpg` | 800x1000 | JPEG progresif sage tua, sekitar 54 KB |
| `public/images/og-aprilivia-iqbal.jpg` | 1200x630 | `og:image` / preview WhatsApp, sekitar 55 KB |

Isi bingkai:
- Double border: garis luar sage bersudut notched dan garis dalam light brown.
- Garis light brown tipis 10 px di luar setiap slot.
- "10 Januari 2027 • Garut" (Cormorant SemiBold, kapital sekitar 37 px) di pita atas.
- "Aprilivia & Iqbal" (Great Vibes sage tua, "&" light brown) di pita bawah, di atas kertas putih #F8F8F8.
- Slot transparan penuh pada koordinat persis `src/lib/frameConfig.ts`.

### Menjalankan skrip

```bash
node scripts/generate_event_assets.mjs
```

```bash
node scripts/verify_frames.mjs
```

```bash
node scripts/check-contrast.mjs
```

- `generate_event_assets.mjs` memakai **sharp** (sudah menjadi dependency) untuk SVG dan teks Pango, dengan font OFL yang dibundel di `scripts/fonts/` (Great Vibes, Cormorant Garamond, beserta lisensinya). Tidak ada dependency baru.
  - Folder `scripts/` tidak masuk image Docker produksi, karena tahap runner hanya menyalin `public/`, output standalone, dan `.next/static`.
- `verify_frames.mjs` membaca geometri dari `frameConfig.ts`, lalu memeriksa:
  - ukuran piksel
  - semua piksel di dalam slot ber-alpha 0
  - pita 8 px di luar slot harus kertas polos
  - ukuran file di bawah 400 KB
  - Hasilnya exit 1 bila ada pelanggaran. Terbukti menolak bingkai lama.

## 7. Catatan deploy (PENTING)

1. **Bingkai berlaku global untuk semua acara**, dan teks Aprilivia & Iqbal tertanam di PNG. Bila dideploy saat acara lain masih berjalan, tamu acara itu akan memakai bingkai ini.
   - Foto gabungan lama tersimpan sebagai JPEG di Drive dan **tidak berubah**.
   - **Jangan deploy sebelum acara lain yang masih berjalan selesai.**
2. Build butuh akses ke Google Fonts (lihat bagian 2).
3. Setelah deploy, **purge cache Cloudflare** untuk `/frames/*`, `/images/*`, dan halaman HTML (`/`, `/aprilivia-iqbal`). Bila tidak, tamu bisa masih mendapat bingkai atau cover lama.
4. Cache preview WhatsApp bisa bertahan beberapa waktu. Uji dengan tautan baru atau parameter query.
5. Perbarui `events_db.json` di Drive dengan field opsional di atas. Tidak wajib, karena ada fallback, tetapi dianjurkan.
6. Uji dengan checklist di bawah sebelum membagikan tautan.

## 8. Checklist tes di HP asli

Lakukan di **iPhone Safari** dan **Android Chrome**, memakai **data seluler** (bukan WiFi), di `https://photobooth.iqbalfauzan.my.id/aprilivia-iqbal`.

| No | Uji | iPhone | Android |
|---|---|---|---|
| 1 | Splash dan Cover tampil utuh di layar kecil; tidak ada teks atau tombol terpotong; tanggal satu baris rapi | [ ] | [ ] |
| 2 | Teks terbaca di bawah sinar matahari terang (kontras) | [ ] | [ ] |
| 3 | Font (script, serif, sans) tampil benar tanpa lompatan tata letak yang mengganggu saat dimuat | [ ] | [ ] |
| 4 | Mode gelap HP aktif: warna tetap putih/sage (tidak terbalik) | [ ] | [ ] |
| 5 | Kamera menyala di Step 5 dan **padam** saat kembali atau lanjut ke langkah lain | [ ] | [ ] |
| 6 | Foto gabungan memakai bingkai baru; foto pas di slot dan tidak bergeser (cek ketiga bingkai) | [ ] | [ ] |
| 7 | Rekam pesan suara, putar ulang di pratinjau, tidak ada teks error | [ ] | [ ] |
| 8 | Loading saat mengirim tampil (overlay sage tua, spinner blush); ketukan cepat berulang hanya menghasilkan **satu** kiriman | [ ] | [ ] |
| 9 | Halaman sukses: teks terima kasih, tombol Unduh, Galeri, Kembali berfungsi | [ ] | [ ] |
| 10 | Modal galeri terbuka dan tertutup normal (tombol X, ketuk latar, Escape di keyboard); audio berhenti saat ditutup; halaman tidak ikut scroll saat modal terbuka | [ ] | [ ] |
| 11 | Transisi antar-langkah halus, tidak patah-patah | [ ] | [ ] |
| 12 | Preview tautan di WhatsApp menampilkan judul "Aprilivia & Iqbal — Virtual Photobooth (10 Januari 2027)" dan gambar OG | [ ] | [ ] |
| 13 | Acara lain (mis. `/fatimah-naufal`, bila masih aktif) **tidak berubah tampilannya**, kecuali bingkai PNG yang memang global | [ ] | [ ] |

## 9. Risiko yang diketahui

- **Bug posisi modal galeri (sudah diperbaiki):** pembungkus step beranimasi menyimpan `transform` setelah animasi selesai, sehingga modal `position: fixed` diposisikan relatif ke pembungkus itu, bukan ke layar.
  - Gejalanya: overlay setinggi seluruh galeri, dan halaman melompat sekitar 1.600 px ke tengah galeri saat modal dibuka (posisi tidak kembali setelah ditutup).
  - Perbaikan: `MemoryDetailModal` dirender lewat `createPortal(..., document.body)`. Saat preset aktif, dialog dibungkus `<div data-theme="stationery-gold">`, karena varian `wedding:` butuh leluhur ber-atribut tema.
  - Perilaku lain tidak berubah: Escape, ketuk latar, fokus awal ke tombol tutup, scroll lock, dan audio berhenti saat ditutup.
- **Halaman `not-found` dan `error` bersifat global**, jadi tampilan bertema juga muncul di halaman error acara lain. Kedua halaman ini memang menyebut acara utama.
- **Step 8 (sukses) belum diuji visual secara otomatis**, karena butuh upload sungguhan ke Drive. Kelasnya sudah diterapkan; cek lewat checklist no. 9.
