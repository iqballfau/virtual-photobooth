import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-gray-50">
      <h1 className="text-2xl font-bold text-gray-900">Halaman Tidak Ditemukan</h1>
      <p className="mt-2 text-sm text-gray-600 max-w-sm">
        Acara atau halaman yang kamu cari tidak tersedia.
      </p>
      <Link
        href="/"
        className="mt-6 px-6 py-2 bg-black text-white rounded-full text-sm font-semibold uppercase tracking-wider"
      >
        Halaman Utama
      </Link>
    </div>
  );
}
