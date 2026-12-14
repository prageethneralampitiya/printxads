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
  return {
    title: `${e.title} — Event Tickets`,
    description: `Book tickets for ${e.title} at ${e.venue}, ${e.city}. Instant QR ticket delivery via email & WhatsApp.`,
    alternates: { canonical: `/events/${e.slug}` },
    openGraph: {
      title: `${e.title} · PRINT X ADS.LK`,
      description: `${e.venue}, ${e.city} — Book tickets online with instant QR delivery.`,
      url: `/events/${e.slug}`,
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
  return (
    <div className="container-x py-10">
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
