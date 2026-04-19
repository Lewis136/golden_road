import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0b1526 0%, #102448 100%)",
          borderRadius: 40,
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            width: 92,
            height: 92,
            borderRadius: 28,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(135deg, #2458ff, #63b0ff)",
            fontSize: 54,
            fontWeight: 800,
            boxShadow: "0 12px 30px rgba(27, 92, 255, 0.32)",
          }}
        >
          L
        </div>
      </div>
    ),
    size,
  );
}
