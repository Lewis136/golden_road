import { ImageResponse } from "next/og";

export const size = {
  width: 512,
  height: 512,
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background:
            "radial-gradient(circle at 20% 20%, rgba(90,160,255,0.35), transparent 30%), linear-gradient(135deg, #060d1a 0%, #0b1526 45%, #102448 100%)",
          color: "white",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 30,
            borderRadius: 88,
            border: "2px solid rgba(144,191,255,0.18)",
            background: "linear-gradient(180deg, rgba(17,33,61,0.86), rgba(10,20,39,0.92))",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)",
          }}
        />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 230,
            height: 230,
            borderRadius: 60,
            background: "linear-gradient(135deg, #2458ff, #63b0ff)",
            boxShadow: "0 30px 80px rgba(27, 92, 255, 0.35)",
            fontSize: 120,
            fontWeight: 800,
            letterSpacing: "-0.08em",
          }}
        >
          L
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 72,
            fontSize: 52,
            fontWeight: 700,
            color: "#eaf2ff",
            letterSpacing: "-0.04em",
          }}
        >
          ETF
        </div>
      </div>
    ),
    size,
  );
}
