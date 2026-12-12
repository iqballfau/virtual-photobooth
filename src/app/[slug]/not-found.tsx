import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-6 text-center bg-gray-50">
      <AlertCircle className="w-12 h-12 text-gray-400 mb-3" strokeWidth={1.5} aria-hidden="true" />
      <h1 className="text-2xl font-bold text-gray-900">Halaman Tidak Ditemukan</h1>
      <p className="mt-2 text-sm text-gray-600 max-w-sm">
        Acara atau halaman yang kamu cari tidak tersedia.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 bg-black text-white rounded-full text-sm font-semibold uppercase tracking-wider transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30"
      >
        <ArrowLeft className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
        Halaman Utama
      </Link>
    </div>
  );
}
