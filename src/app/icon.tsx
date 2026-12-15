import { ImageResponse } from "next/og";

// Site icon (favicon + Google search result icon; Google wants a multiple of 48px).
export const size = { width: 192, height: 192 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<Monogram size={192} />, size);
}

export function Monogram({ size }: { size: number }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
        borderRadius: size * 0.22,
        color: "white",
        fontSize: size * 0.62,
        fontWeight: 800,
        fontFamily: "sans-serif",
      }}
    >
      T
    </div>
  );
}
