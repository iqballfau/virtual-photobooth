# Tema undangan (`stationery-gold`), palet TRIAL "Classic Intimate Wedding Stationery"

> **Branch `trial/aprilivia`.** Palet Maroon/Cream/Gold produksi (dan palet trial sage sebelumnya) diganti palet hangat ivory, taupe/mocha/brown, sage/eucalyptus, dan dusty/blush, dengan CTA olive.
>
> - Id preset tetap `stationery-gold`, dan varian Tailwind tetap `wedding:`, agar data event dan struktur komponen tidak berubah.
> - Palet produksi yang asli ada di branch `main`.

Tema visual untuk acara **Aprilivia Ipara Suryana & Iqbal Fauzan** (slug `aprilivia-iqbal`). Tema hanya aktif untuk acara yang memakai preset ini; halaman admin, error, dan 404 memakai palet yang sama.

---

## 1. Token warna dan aturan kontras

Sumber tunggal ada di `:root` pada `src/app/globals.css`:

- `--rgb-*`: kanal RGB, didaftarkan di `tailwind.config.ts` sebagai `wedding-*` sehingga mendukung opacity (mis. `bg-wedding-brown/80`);
- `--color-*`: warna jadi untuk CSS biasa;
- alias semantik (`--bg-page`, `--text-primary`, `--btn-primary`, `--focus-ring`, dst.).

Hex yang sama ada di `src/lib/themePresets.ts` (`STATIONERY_GOLD_PALETTE`) dan `scripts/generate_event_assets.mjs`. `node scripts/check-contrast.mjs` gagal bila ketiganya tidak sinkron.

Proporsi 45/30/20/5:

| Kelompok | Token (`--color-*` / Tailwind `wedding-*`) | Hex | Kegunaan |
|---|---|---|---|
| 45% ivory/cream | `ivory` | `#F6F3ED` | latar utama, kartu, input, kertas bingkai |
| | `beige` | `#E7E1D6` | panel/section alternatif, skeleton, hover lembut |
| 30% taupe/mocha/brown | `taupe` | `#BFAF9D` | border 1px, divider, tombol nonaktif |
| | `mocha` | `#8B735B` | nama mempelai (script), judul besar, border input |
| | `brown` | `#6B4F3B` | teks isi, label caps, quote; layar kamera; backdrop modal |
| 20% sage/eucalyptus | `sage` | `#A8B59A` | aksen daun, garis luar kartu, ring input, border CTA |
| | `eucalyptus` | `#6E856F` | ikon, border tombol sekunder, ring fokus, progres audio, tautan polos |
| 5% dusty/blush | `dusty` | `#D8A8A4` | aksen kecil (border badge/pesan, ring tombol Stop) |
| | `blush` | `#F2C7C4` | `::selection`, badge, pesan error lembut, aksen di latar gelap |
| CTA | `olive` | `#556B4D` | tombol utama; teks hijau kecil |
| | `olive-hover` | `#4E6247` | hover/active (olive ±8% lebih gelap) |
| | `on-dark` | `#FFFFFF` | teks di atas tombol gelap |

Alias semantik: `--bg-page` ivory, `--bg-section-alt` beige, `--bg-card` ivory, `--text-primary` brown, `--text-secondary` mocha (teks besar), `--text-muted` brown 90%, `--border-soft` taupe, `--accent-primary` olive, `--accent-secondary` eucalyptus, `--accent-romantic` blush, `--btn-primary` olive, `--btn-secondary` eucalyptus, `--btn-disabled` taupe, `--focus-ring` eucalyptus, `--link` eucalyptus, `--link-hover` olive, `--shadow-soft` `0 8px 24px rgba(107,79,59,0.10)`.

Global: `color-scheme: light`, `::selection` blush/brown, scrollbar track beige dan thumb taupe, tautan polos (`a` tanpa kelas) eucalyptus → olive, `<meta name="theme-color" content="#F6F3ED">`, dan bayangan Tailwind (`shadow-sm` … `shadow-2xl`) memakai `rgba(107,79,59,0.08–0.15)`.

**Keputusan kontras (WCAG AA):**

- CTA olive dengan teks putih 5,84:1 (hover 6,64:1). Putih di atas eucalyptus hanya 4,00:1, jadi eucalyptus tidak dipakai sebagai latar tombol berteks.
- Eucalyptus di atas ivory 3,61:1: cukup untuk ikon, border, dan ring fokus (≥ 3:1), tidak cukup untuk teks kecil. Teks hijau kecil (Kembali, tombol outline, tanggal, tautan kecil) memakai olive (5,27:1).
- Mocha 4,03:1: hanya teks besar (nama script 42px, judul 24px tebal). Judul galeri 18px memakai brown.
- Label tracked caps memakai brown, bukan taupe (taupe hanya 1,93:1).
- Teks sekunder dan placeholder memakai `brown/90` (5,33:1); `brown/80` hanya 4,21:1.
- Border input memakai mocha (4,03:1) agar batas kolom ≥ 3:1; saat fokus border eucalyptus + ring sage.
- Hover tombol outline memakai `beige/60` (olive 4,78:1); beige penuh hanya 4,49:1.
- Tombol nonaktif: latar taupe + teks brown (3,50:1). WCAG mengecualikan kontrol nonaktif; status tetap terbaca.

Hasil `node scripts/check-contrast.mjs` (semua lulus):

| Pasangan | Rasio | Ambang |
|---|---|---|
| brown / ivory | 6,76:1 | 4,5 |
| brown / beige | 5,75:1 | 4,5 |
| brown 90% / ivory (teks sekunder, placeholder) | 5,33:1 | 4,5 |
| brown 90% / beige | 4,63:1 | 4,5 |
| olive / ivory | 5,27:1 | 4,5 |
| olive / beige 60% (hover outline) | 4,78:1 | 4,5 |
| putih / olive (CTA) | 5,84:1 | 4,5 |
| putih / olive-hover | 6,64:1 | 4,5 |
| putih / brown (kamera, tombol Stop) | 7,48:1 | 4,5 |
| brown / blush (badge, selection) | 4,90:1 | 4,5 |
| brown / blush 60% (pesan error) | 5,60:1 | 4,5 |
| blush / brown (label kamera) | 4,90:1 | 4,5 |
| putih / overlay brown 85% di atas foto putih | 5,13:1 | 4,5 |
| mocha / ivory (teks besar, border input) | 4,03:1 | 3 |
| eucalyptus / ivory (ikon, ring fokus, border) | 3,61:1 | 3 |

Skrip yang sama juga memeriksa sinkronisasi token dan menolak sisa warna palet lama (hex trial sage, maroon produksi, `rgba(45,54,44,…)`, nama kelas `wedding-primary`/`wedding-surface`/dst., dan `#000`). Pengecualian yang disengaja: QR admin (hitam di atas putih agar terbaca pemindai) dan fallback `#ffffff` di `canvasMerge.ts` (preset selalu mengirim `bgSurface` ivory).

Pemetaan dari token trial sage:

| Lama | Baru |
|---|---|
| `bg` `#F8F8F8` | `ivory` (latar, input); `beige` untuk skeleton |
| `surface` `#C8D8B8` | `ivory` (kartu, tile), `beige` (kotak audio, pratinjau bingkai) |
| `primary-strong` `#5B7957` | `olive` (CTA), `mocha` (nama script), `eucalyptus` (ring fokus, progres) |
| `primary-hover` `#4E6A4A` | `olive-hover` |
| `primary-ink` `#435A40` | `olive` (teks kecil), `mocha` (judul error/404), `brown` (judul galeri, overlay) |
| `primary` `#6F8F6B` | `eucalyptus` (border outline, fokus input), `sage` (ornamen) |
| `accent` `#F6C8CF` | `blush` (badge, latar gelap), `sage/70` (border CTA) |
| `border` `#C9A27A` | `taupe` |
| `earth` `#6B4F33` | `brown` (label), `eucalyptus` (ikon, border chip bingkai) |
| `text` `#2D362C` | `brown` |
| `on-primary` `#F8F8F8` | `on-dark` `#FFFFFF` |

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
  - `BotanicalBackdrop`: latar ivory tetap; hanya gradien CSS tipis (beige, sage, blush) dan siluet daun eucalyptus opacity 0,12; tanpa filter SVG, `background-attachment: fixed`, atau animasi
  - Semua SVG inline 0,5–1,2 KB, `aria-hidden`, garis `vector-effect="non-scaling-stroke"`.
- `src/components/ui/InvitationDetails.tsx`: susunan teks undangan di Splash dan Cover. Semua teksnya dari data event.
- Step5Camera, Step6Audio, dan Step7Review hanya mendapat **tambahan kelas `wedding:*`** (warna saja; logika kamera, audio, dan unggah tidak berubah).
- AudioPreview dan SafeImage juga dipakai di admin (tanpa scope tema), jadi kelas warna dasarnya ikut diganti ke token palet. Hanya kelas warna yang berubah.

## 6. Aset statis yang diregenerasi

| File | Ukuran piksel | Catatan |
|---|---|---|
| `public/frames/frame-2strip-1080x1620.png` | 1080x1620 | sekitar 49 KB |
| `public/frames/frame-3strip-1080x1920.png` | 1080x1920 | sekitar 52 KB |
| `public/frames/frame-single-1080x1350.png` | 1080x1350 | sekitar 46 KB |
| `public/images/cover-default.jpg` | 800x1000 | JPEG progresif latar olive |
| `public/images/og-aprilivia-iqbal.jpg` | 1200x630 | `og:image` / preview WhatsApp, sekitar 55 KB |

Isi bingkai:
- Double border: garis luar sage bersudut notched dan garis dalam taupe.
- Garis taupe tipis 10 px di luar setiap slot.
- "10 Januari 2027 • Garut" (Cormorant SemiBold, kapital sekitar 37 px) di pita atas.
- "10 Januari 2027 • Garut" berwarna olive; "Aprilivia & Iqbal" (Great Vibes mocha, "&" taupe) di pita bawah, di atas kertas ivory #F6F3ED.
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

Lakukan di **iPhone Safari** dan **Android Chrome**, memakai **data seluler** (bukan WiFi), di `https://aprilivia.iqbalfauzan.my.id/photobooth`.

| No | Uji | iPhone | Android |
|---|---|---|---|
| 1 | Splash dan Cover tampil utuh di layar kecil; tidak ada teks atau tombol terpotong; tanggal satu baris rapi | [ ] | [ ] |
| 2 | Teks terbaca di bawah sinar matahari terang (kontras) | [ ] | [ ] |
| 3 | Font (script, serif, sans) tampil benar tanpa lompatan tata letak yang mengganggu saat dimuat | [ ] | [ ] |
| 4 | Mode gelap HP aktif: warna tetap putih/sage (tidak terbalik) | [ ] | [ ] |
| 5 | Kamera menyala di Step 5 dan **padam** saat kembali atau lanjut ke langkah lain | [ ] | [ ] |
| 6 | Foto gabungan memakai bingkai baru; foto pas di slot dan tidak bergeser (cek ketiga bingkai) | [ ] | [ ] |
| 7 | Rekam pesan suara, putar ulang di pratinjau, tidak ada teks error | [ ] | [ ] |
| 8 | Loading saat mengirim tampil (overlay brown 85%, spinner blush); ketukan cepat berulang hanya menghasilkan **satu** kiriman | [ ] | [ ] |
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
