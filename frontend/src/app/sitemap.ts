import type { MetadataRoute } from "next";
import { products } from "@/data/products";
import { events as fallbackEvents } from "@/data/events";
import { fetchEvents } from "@/lib/api";
import { loadEventsWithETag } from "@/lib/events-r2";

const BASE = "https://www.printxads.lk";
const PRIORITY_DIGITAL_SLUGS = new Set([
  "banners",
  "light-boards",
  "name-boards",
  "stickers",
  "label-printing",
]);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${BASE}/print`, lastModified: now, changeFrequency: "weekly", priority: 0.95 },
    { url: `${BASE}/invitations`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE}/events`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/track`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/privacy-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/refund-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  // All 16 Print Shop products, prioritizing core Digital Print services
  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${BASE}/print/${p.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: PRIORITY_DIGITAL_SLUGS.has(p.slug) ? 0.92 : 0.84,
  }));

  // Dynamically include live published events from API / R2 alongside fallback events
  let liveEvents = fallbackEvents;
  try {
    const apiEvents = await fetchEvents();
    if (apiEvents && apiEvents.length > 0) {
      liveEvents = apiEvents;
    } else {
      const r2 = await loadEventsWithETag();
      if (r2.data && r2.data.length > 0) liveEvents = r2.data;
    }
  } catch {
    liveEvents = fallbackEvents;
  }

  const seenEventSlugs = new Set<string>();
  const eventRoutes: MetadataRoute.Sitemap = [];
  for (const e of [...liveEvents, ...fallbackEvents]) {
    if (!e?.slug || seenEventSlugs.has(e.slug)) continue;
    seenEventSlugs.add(e.slug);
    eventRoutes.push({
      url: `${BASE}/events/${e.slug}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.86,
    });
  }

  return [...staticRoutes, ...productRoutes, ...eventRoutes];
}
