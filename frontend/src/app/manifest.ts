import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PRINT X ADS.LK — Printing, Event Tickets & E-Invitations",
    short_name: "PRINT X ADS.LK",
    description:
      "Banners, sticker cutting, name & light boards, leaflets, PVC cards, photo framing, online event ticketing, and digital wedding e-invitations in Sri Lanka.",
    start_url: "/",
    display: "standalone",
    background_color: "#121216",
    theme_color: "#5b46f6",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "48x48",
        type: "image/x-icon",
      },
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
