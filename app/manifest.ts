import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lumen ETF Terminal",
    short_name: "Lumen ETF",
    description:
      "Live Hong Kong ETF workspace with realtime signals, portfolio weights, and market-driven rebalance intelligence.",
    start_url: "/",
    display: "standalone",
    background_color: "#060d1a",
    theme_color: "#060d1a",
    orientation: "portrait",
    lang: "en",
    categories: ["finance", "business", "productivity"],
    icons: [
      {
        src: "/icon?size=192",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon?size=512",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
