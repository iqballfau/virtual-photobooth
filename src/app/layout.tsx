import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Great_Vibes, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SITE_DESCRIPTION, SITE_TITLE, WEDDING } from "@/lib/eventInfo";
import { BASE_PATH } from "@/lib/basePath";

export const metadata: Metadata = {
  // Sengaja tidak membaca NEXT_PUBLIC_APP_URL agar metadata trial tidak pernah menunjuk domain produksi.
  metadataBase: new URL(WEDDING.siteUrl),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Virtual Photobooth",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: BASE_PATH,
    images: [{ url: `${BASE_PATH}/images/og-aprilivia-iqbal.jpg`, width: 1200, height: 630, alt: SITE_TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [`${BASE_PATH}/images/og-aprilivia-iqbal.jpg`],
  },
};

// Warna bilah browser seluler = ivory (--bg-page); hanya skema terang.
export const viewport: Viewport = {
  themeColor: "#F6F3ED",
  colorScheme: "light",
};

// Font tema "stationery-gold". Hanya mendefinisikan CSS variable di <html>;
// baru dipakai di bawah [data-theme="stationery-gold"], jadi acara lain tidak berubah.
const weddingSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-wedding-sans",
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
});

const weddingSerif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-wedding-serif",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

const weddingScript = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
  variable: "--font-wedding-script",
  fallback: ["cursive"],
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${weddingSans.variable} ${weddingSerif.variable} ${weddingScript.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
