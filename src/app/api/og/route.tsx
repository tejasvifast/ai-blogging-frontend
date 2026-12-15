import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/constants";

/**
 * Share image (1200×630) for pages and for posts without a cover:
 * `/api/og?title=…&category=…`. Referenced by `ogImageUrl()` in lib/seo.ts,
 * Open Graph/Twitter tags and Article JSON-LD.
 */
export function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const title = (params.get("title") ?? SITE_NAME).slice(0, 140);
  const category = params.get("category")?.slice(0, 40);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #312e81 0%, #4f46e5 55%, #7c3aed 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex" }}>
          {category && (
            <div
              style={{
                fontSize: 30,
                padding: "8px 22px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.18)",
              }}
            >
              {category}
            </div>
          )}
        </div>
        <div
          style={{
            fontSize: title.length > 70 ? 58 : 68,
            fontWeight: 700,
            lineHeight: 1.15,
            letterSpacing: -1,
          }}
        >
          {title}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 32 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "white",
              color: "#4f46e5",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: 36,
            }}
          >
            T
          </div>
          {SITE_NAME}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable" },
    },
  );
}
