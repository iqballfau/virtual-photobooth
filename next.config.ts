import type { NextConfig } from "next";
import path from "node:path";
import { BASE_PATH } from "./src/lib/basePath";

const nextConfig: NextConfig = {
  output: "standalone",
  // Trial dilayani di https://aprilivia.iqbalfauzan.my.id/photobooth (lihat src/lib/basePath.ts)
  basePath: BASE_PATH,
  outputFileTracingRoot: path.join(__dirname),
  async redirects() {
    return [
      // Slug lama/alternatif -> halaman utama trial (/photobooth). basePath otomatis ditambahkan.
      { source: "/iqbal-aprilivia", destination: "/", permanent: false },
      { source: "/aprilivia-iqbal", destination: "/", permanent: false },
      // Akses langsung ke origin tanpa sub-path (mis. http://localhost:3006/) -> /photobooth
      { source: "/", destination: BASE_PATH, basePath: false, permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(self)",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
