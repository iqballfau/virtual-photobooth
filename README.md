# Virtual Photobooth — Fase 1 (Setup & Fondasi)

Sumber kebenaran: `Master Specification & Flow Mockup: Virtual Photobooth`.

## Isi Fase 1
| File | Fungsi |
|---|---|
| `src/types/booth.ts` | Tipe: frame/slot, event, memory, draft sesi tamu, error media & upload |
| `src/lib/frameConfig.ts` | 3 preset bingkai (koordinat = Figma) + `validateFrame` |
| `src/lib/canvasMerge.ts` | Capture kamera (crop + mirror), gabung ke slot + overlay PNG, kompres ≤ 2 MB |
| `src/lib/mediaUtils.ts` | Buka kamera (fallback constraint), rekam audio lintas browser, pemetaan error izin |
| `src/lib/draftStore.ts` | Draft foto/audio di memori modul → aman untuk retry |
| `src/lib/uploadClient.ts` | Kirim ke `/api/upload` (XHR, progress, timeout), cooldown 3 menit |

## Setup lokal
```bash
npm install
cp .env.example .env.local   # isi nilai asli, jangan di-commit
npm run typecheck
```
Letakkan PNG bingkai dari Figma di `public/frames/` dengan nama persis seperti `overlayUrl` di `frameConfig.ts`.

## Env penting
- **Google Drive**: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` (login `samata.space@gmail.com`, scope `drive.file`), `GOOGLE_DRIVE_ROOT_FOLDER_ID`, `GOOGLE_EVENTS_DB_FILE_ID`.
- **Admin**: `ADMIN_PIN`, `ADMIN_SESSION_SECRET` (≥ 32 karakter acak).
- **Batas**: `MAX_PHOTO_BYTES`, `MAX_AUDIO_BYTES`, `MAX_AUDIO_SECONDS`, rate limit, TTL cache galeri.
- Hanya variabel `NEXT_PUBLIC_*` yang terbaca browser.
