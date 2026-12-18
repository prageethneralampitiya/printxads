import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/checkout",
          "/account",
          "/api/",
          "/tickets/",
          "/invitations/studio",
          "/studio",
        ],
      },
    ],
    sitemap: "https://www.printxads.lk/sitemap.xml",
    host: "https://www.printxads.lk",
  };
}
