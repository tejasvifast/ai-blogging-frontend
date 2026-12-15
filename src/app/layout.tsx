import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Playfair_Display, Source_Serif_4 } from "next/font/google";
import Script from "next/script";
import { GoogleAnalytics } from "@/components/shared/GoogleAnalytics";
import { Providers } from "@/components/shared/Providers";
import { ADSENSE_CLIENT, GA_ID, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/constants";
import { RSS_ALTERNATE } from "@/lib/seo";
import "@/styles/globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});
// Reading font for article and static-page text (variable: weight + optical size).
const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
});
// Code blocks only: don't preload it on every page.
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  openGraph: { siteName: SITE_NAME, type: "website", url: SITE_URL },
  twitter: { card: "summary_large_image" },
  // Large image previews let posts show with big images in Google Discover/Search.
  robots: {
    index: true,
    follow: true,
    googleBot: { "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  alternates: { types: RSS_ALTERNATE },
  // Lets AdSense verify site ownership during review.
  ...(ADSENSE_CLIENT ? { other: { "google-adsense-account": ADSENSE_CLIENT } } : {}),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${playfair.variable} ${sourceSerif.variable} ${jetbrains.variable}`}
    >
      <body>
        <Providers>{children}</Providers>
        {/* AdSense: AdSlot pushes ads once this script is present. */}
        {ADSENSE_CLIENT && (
          <Script
            id="adsense"
            async
            strategy="afterInteractive"
            crossOrigin="anonymous"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
          />
        )}
        {GA_ID && <GoogleAnalytics id={GA_ID} />}
      </body>
    </html>
  );
}
