import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "お弁当とりまとめ",
    short_name: "お弁当",
    description: "お弁当の注文、品目合計、代金の受け取りをまとめるデモです。",
    lang: "ja",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7f6ef",
    theme_color: "#f7f6ef",
    icons: [
      { src: "/icons/bento-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/bento-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/bento-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
