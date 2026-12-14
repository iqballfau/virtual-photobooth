/**
 * Sub-path tempat aplikasi trial dilayani: https://aprilivia.iqbalfauzan.my.id/photobooth
 *
 * Satu sumber untuk `basePath` di next.config.ts dan untuk path absolut di kode.
 * Next.js otomatis menambahkan basePath pada <Link>, router, redirect config, dan
 * aset /_next, TETAPI TIDAK pada fetch(), XHR, <img src>, <audio src>, <a href>
 * biasa, atau URL metadata. Semua path seperti itu wajib lewat `withBasePath`.
 *
 * Sengaja di-hardcode (bukan env): build Docker tidak membawa file .env*
 * (lihat .dockerignore), sedangkan basePath harus diketahui saat build.
 */
export const BASE_PATH = "/photobooth";

/** "/api/x" -> "/photobooth/api/x". URL absolut, blob:, data:, dan path yang sudah berprefix dibiarkan. */
export function withBasePath(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`) || path.startsWith(`${BASE_PATH}?`)) return path;
  return `${BASE_PATH}${path}`;
}
