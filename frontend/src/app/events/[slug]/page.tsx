import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchEvent, fetchEventStrict } from "@/lib/api";
import { loadEventBySlug } from "@/lib/events-r2";
import { formatDate } from "@/lib/format";
import { Placeholder } from "@/components/Placeholder";
import { TicketPicker } from "./TicketPicker";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const e = (await fetchEvent(slug)) ?? (await loadEventBySlug(slug));
  if (!e) return { title: "Event" };
  const img = e.imageUrl || "/images/event-live.jpg";
  return {
    title: `${e.title} — Event Tickets`,
    description: `Book tickets for ${e.title} at ${e.venue}, ${e.city}. Instant QR ticket delivery via email & WhatsApp.`,
    alternates: { canonical: `/events/${e.slug}` },
    openGraph: {
      title: `${e.title} · PRINT X ADS.LK`,
      description: `${e.venue}, ${e.city} — Book tickets online with instant QR delivery.`,
      url: `/events/${e.slug}`,
      images: [{ url: img, alt: e.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${e.title} · PRINT X ADS.LK`,
      description: `${e.venue}, ${e.city} — Book tickets online with instant QR delivery.`,
      images: [img],
    },
  };
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const result = await fetchEventStrict(slug);
  if (result.status === "not_found") notFound();
  const resolved = result.status === "ok" ? result.event : await loadEventBySlug(slug);
  if (!resolved) notFound();
  const event = resolved;

  const prices = event.tiers.map((t) => t.priceMinor / 100);
  const lowPrice = prices.length ? Math.min(...prices).toFixed(2) : "0.00";
  const highPrice = prices.length ? Math.max(...prices).toFixed(2) : lowPrice;
  const hasStock = event.tiers.some((t) => t.available > 0);
  const eventImg = event.imageUrl?.startsWith("http")
    ? event.imageUrl
    : `https://printxads.lk${event.imageUrl || "/images/event-live.jpg"}`;

  const eventLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Event",
        name: event.title,
        description: event.summary,
        startDate: event.date,
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus: "https://schema.org/EventScheduled",
        image: [eventImg],
        location: {
          "@type": "Place",
          name: event.venue,
          address: {
            "@type": "PostalAddress",
            addressLocality: event.city,
            addressCountry: "LK",
          },
        },
        organizer: {
          "@type": "Organization",
          name: event.organizer || "PRINT X ADS.LK",
          url: "https://printxads.lk",
        },
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "LKR",
          lowPrice,
          highPrice,
          availability: hasStock ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
          url: `https://printxads.lk/events/${event.slug}`,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://printxads.lk" },
          { "@type": "ListItem", position: 2, name: "Events", item: "https://printxads.lk/events" },
          { "@type": "ListItem", position: 3, name: event.title, item: `https://printxads.lk/events/${event.slug}` },
        ],
      },
    ],
  };

  return (
    <div className="container-x py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventLd) }}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link className="hover:text-forest" href="/events">Events</Link> / <span className="text-forest">{event.title}</span>
      </nav>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_1fr]">
        <div>
          <Placeholder src={event.imageUrl || "/images/event-live.jpg"} label={`${event.title} — event image`} className="aspect-[16/9]" />
          <h1 className="mt-6 font-display text-4xl text-forest">{event.title}</h1>
          <dl className="mt-4 space-y-1 text-sm">
            <div className="flex gap-3"><dt className="w-20 text-muted">When</dt><dd>{formatDate(event.date)}</dd></div>
            <div className="flex gap-3"><dt className="w-20 text-muted">Where</dt><dd>{event.venue}, {event.city}</dd></div>
            <div className="flex gap-3"><dt className="w-20 text-muted">Organizer</dt><dd>{event.organizer}</dd></div>
          </dl>
          <p className="mt-5 max-w-prose text-muted">{event.summary}</p>
        </div>
        <TicketPicker event={event} />
      </div>
    </div>
  );
}
