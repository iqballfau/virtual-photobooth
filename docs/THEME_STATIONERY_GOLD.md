# Tema "Classic Intimate Wedding Stationery" (`stationery-gold`)

Tema visual Maroon, Warm Cream, dan Antique Gold untuk acara **Aprilivia Ipara Suryana & Iqbal Fauzan** (slug `aprilivia-iqbal`). Tema hanya aktif untuk acara yang memakai preset ini. Acara lain tampil persis seperti sebelumnya.

---

## 1. Token warna dan aturan kontras

Didefinisikan sebagai kanal RGB di `src/app/globals.css` (`--wedding-*`) dan didaftarkan di `tailwind.config.ts` sebagai `wedding-*`, sehingga mendukung opacity (`bg-wedding-maroon/70`). Nilai hex yang sama ada di `src/lib/themePresets.ts`.

| Token | Hex | Kegunaan |
|---|---|---|
| `maroon` | `#5C161D` | warna utama, kartu gelap, CTA utama |
| `maroon-deep` | `#430E14` | hover/active CTA |
| `cream` | `#F8F4EE` | permukaan kartu terang |
| `linen` | `#EFE9E0` | latar halaman bernuansa kertas |
| `gold` | `#C69C45` | **dekoratif saja**: garis, ornamen, "&" besar di bingkai |
| `gold-soft` | `#E0BE74` | aksen teks/border di atas maroon |
| `gold-deep` | `#84621D` | teks, ikon, dan batas fungsional emas di atas krem/linen |
| `ink` | `#2A1215` | teks utama di atas krem/linen |

> `gold-deep` digelapkan dari usulan awal `#8F6A1F` ke `#84621D`. Warna awal hanya 4,10:1 di atas linen, gagal ambang 4,5:1 untuk teks biasa.

**Aturan:**
- `gold` (#C69C45) di atas krem/linen hanya sekitar 2,3:1, jadi **tidak boleh** dipakai untuk teks, ikon fungsional, tepi input, atau fokus ring.
- Teks emas di latar terang memakai `gold-deep`. Teks emas di latar maroon memakai `gold-soft`.
- Fokus ring: `maroon` di latar terang, `gold-soft` di latar gelap (kamera, overlay).
- Overlay saat mengirim memakai `maroon/70`, bukan /60. Dengan /60, teks krem di atas foto terang hanya 3,71:1. Dengan /70 menjadi 5,0:1.
- Placeholder input memakai `ink/60` (4,52:1).

Hasil `node scripts/check-contrast.mjs`:

| Pasangan | Rasio | Ambang |
|---|---|---|
| ink / cream | 16,03:1 | 4,5 |
| ink / linen | 14,55:1 | 4,5 |
| maroon / cream | 12,07:1 | 4,5 |
| cream / maroon | 12,07:1 | 4,5 |
| cream / maroon-deep | 14,61:1 | 4,5 |
| gold-soft / maroon | 7,42:1 | 4,5 |
| gold-deep / cream | 5,12:1 | 4,5 |
| gold-deep / linen | 4,65:1 | 4,5 |
| gold / cream | 2,33:1 | dekoratif saja, tidak dinilai |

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
| `public/images/cover-default.jpg` | 800x1000 | JPEG progresif, sekitar 63 KB |
| `public/images/og-aprilivia-iqbal.jpg` | 1200x630 | baru; `og:image` / preview WhatsApp, sekitar 64 KB |

Isi bingkai:
- Double border: garis luar maroon bersudut notched dan garis dalam emas.
- Garis emas tipis 10 px di luar setiap slot.
- "10 Januari 2027 • Garut" (Cormorant SemiBold, kapital sekitar 37 px) di pita atas.
- "Aprilivia & Iqbal" (Great Vibes, "&" emas) di pita bawah.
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
| 4 | Mode gelap HP aktif: warna tetap krem/maroon (tidak terbalik) | [ ] | [ ] |
| 5 | Kamera menyala di Step 5 dan **padam** saat kembali atau lanjut ke langkah lain | [ ] | [ ] |
| 6 | Foto gabungan memakai bingkai baru; foto pas di slot dan tidak bergeser (cek ketiga bingkai) | [ ] | [ ] |
| 7 | Rekam pesan suara, putar ulang di pratinjau, tidak ada teks error | [ ] | [ ] |
| 8 | Loading saat mengirim tampil (overlay maroon, spinner emas); ketukan cepat berulang hanya menghasilkan **satu** kiriman | [ ] | [ ] |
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
