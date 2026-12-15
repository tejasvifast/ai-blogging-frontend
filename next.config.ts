import type { NextConfig } from "next";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
// Derive the API origin so next/image can be pointed at backend-hosted assets if needed.
const apiOrigin = (() => {
  try {
    return new URL(apiUrl).origin;
  } catch {
    return "http://localhost:4000";
  }
})();

/**
 * Archived posts (duplicates or unreliable content, Dec 2026) → the article that
 * now covers the topic. Permanent, so search engines move the URL over. Keep
 * these even after the posts are gone; old links keep working.
 */
const ARCHIVED_POST_REDIRECTS: Array<[from: string, to: string]> = [
  ["google-nano-banana-3-ai-that-runs-offline", "/category/technology"],
  ["december-2026-cyberattacks-timeline-and-impact", "/blog/ai-cyberattacks-how-to-defend-in-2026"],
  ["ai-powered-cyberattacks-what-changed-in-2026", "/blog/ai-cyberattacks-how-to-defend-in-2026"],
  ["ai-powered-cyberattacks-2026s-critical-threats", "/blog/ai-cyberattacks-how-to-defend-in-2026"],
  ["ai-cybersecurity-stop-attacks-before-they-happen", "/blog/ai-cyberattacks-how-to-defend-in-2026"],
  [
    "is-your-encryption-safe-from-quantum-computers",
    "/blog/post-quantum-cryptography-protect-data-from-quantum-threats",
  ],
  ["best-camera-and-performance-phones-2026-top-5-ranked-2", "/blog/best-camera-phones-under-30k-in-2026"],
  [
    "agentic-ai-building-software-that-codes-itself",
    "/blog/ai-coding-agents-transform-development-speed-in-2026",
  ],
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Put <title>/meta/canonical in <head> for every client, not just the bots Next.js
  // recognises: link-preview tools, SEO checkers and smaller crawlers read only <head>.
  htmlLimitedBots: /.*/,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      // Seed data covers (picsum redirects to its fastly host).
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "fastly.picsum.photos" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" }, // Google avatars
      { protocol: "https", hostname: "**.githubusercontent.com" },
      new URL(`${apiOrigin}/**`),
    ],
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts"],
  },
  async redirects() {
    return [
      ...ARCHIVED_POST_REDIRECTS.map(([from, to]) => ({
        source: `/blog/${from}`,
        destination: to,
        permanent: true,
      })),
      { source: "/favicon.ico", destination: "/icon", permanent: true },
      { source: "/feed.xml", destination: "/rss.xml", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
