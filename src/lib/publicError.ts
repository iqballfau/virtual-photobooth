/* =====================================================================
 * publicError.ts — pesan error yang aman untuk tamu (server-only).
 *
 * Hanya `ClientError` (pesan validasi yang memang ditulis untuk tamu)
 * yang diteruskan apa adanya. Error lain (Drive, token, konfigurasi, dsb.)
 * diganti pesan generik; detail aslinya WAJIB dicatat lewat console.error
 * oleh pemanggil, bukan dikirim ke klien.
 * ===================================================================== */

export const GENERIC_SERVER_ERROR =
  "Server sedang bermasalah. Foto dan suaramu masih aman di perangkatmu — coba kirim ulang.";

/** Error validasi/penolakan yang pesannya aman ditampilkan ke tamu. */
export class ClientError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "ClientError";
    this.status = status;
  }
}

export function publicError(err: unknown): { status: number; message: string } {
  if (err instanceof ClientError) {
    return { status: err.status, message: err.message };
  }
  return { status: 500, message: GENERIC_SERVER_ERROR };
}
