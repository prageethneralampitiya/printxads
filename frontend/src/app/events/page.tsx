import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Placeholder } from "@/components/Placeholder";
import { fetchEvents } from "@/lib/api";
import { loadEventsWithETag } from "@/lib/events-r2";
import { formatDate, formatLkr } from "@/lib/format";

export const metadata: Metadata = {
  title: "Online Event Ticket Booking (Concerts, Musical Shows & Get-Togethers)",
  description:
    "Book online event tickets for musical shows, concerts, get-togethers, and live events in Sri Lanka. Instant QR tickets sent via email and WhatsApp.",
  alternates: { canonical: "/events" },
  openGraph: {
    title: "Online Event Ticket Booking · PRINT X ADS.LK",
    description:
      "Fast, hassle-free online event ticket booking in Sri Lanka with instant QR code delivery.",
    url: "/events",
  },
};
export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const apiEvents = await fetchEvents();
  const events = apiEvents ?? (await loadEventsWithETag()).data;
  return (
    <>
      <PageHeader eyebrow="Event tickets" title="Upcoming events" i18nSection="events">
        Buy tickets as a guest — no account required. Reservations hold tickets atomically for 10 minutes.
      </PageHeader>

      <div className="container-x py-12">
        {events === null ? (
          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-8 text-center text-sm text-red-800">
            Unable to load events from the booking server right now. Please try again in a moment.
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-line bg-white p-12 text-center text-muted">
            No upcoming events right now. Check back soon!
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e) => {
              const from = Math.min(...e.tiers.map((t) => t.priceMinor));
              const totalRemaining = e.tiers.reduce((sum, t) => sum + t.available, 0);
              const soldOut = totalRemaining === 0;
              const lowStock = !soldOut && totalRemaining <= 15;

              return (
                <Link
                  key={e.slug}
                  href={`/events/${e.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/40 hover:shadow-md"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-paper">
                    <Placeholder
                      src={e.imageUrl || "/images/event-live.jpg"}
                      label={e.title}
                      className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute right-3 top-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm ${
                          soldOut
                            ? "bg-red-600 text-white"
                            : lowStock
                              ? "bg-amber-500 text-white"
                              : "bg-emerald-600 text-white"
                        }`}
                      >
                        {soldOut ? "Sold out" : `${totalRemaining} left`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-forest/65">
                        {e.organizer}
                      </p>
                      <h2 className="mt-1 font-display text-2xl leading-snug text-forest group-hover:underline">
                        {e.title}
                      </h2>
                      <p className="mt-2 text-xs font-medium text-muted">
                        {formatDate(e.date)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {e.venue}, {e.city}
                      </p>
                      <p className="mt-3 line-clamp-2 text-sm text-muted">
                        {e.summary}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-muted">
                          {soldOut ? "Availability" : "Starting from"}
                        </span>
                        <span className="font-display text-lg font-semibold text-forest">
                          {soldOut ? "Sold out" : formatLkr(from)}
                        </span>
                      </div>
                      <span className="inline-flex items-center rounded-lg bg-forest px-3.5 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-forest/90">
                        {soldOut ? "View details" : "Book tickets →"}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
