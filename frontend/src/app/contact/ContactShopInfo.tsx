"use client";

import { useHomeConfig } from "@/lib/home-config";

export function ContactShopInfo() {
  const { shop } = useHomeConfig();
  const wa = shop.whatsappNumber.replace(/[^0-9]/g, "") || "94000000000";

  return (
    <aside className="self-start border border-line bg-paper p-6 text-sm space-y-5">
      <div>
        <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-forest/70">Fastest way</h2>
        <p className="mt-2 text-muted">Message us on WhatsApp and include your order or product reference.</p>
        <a
          className="mt-4 inline-block border border-forest px-5 py-3 text-forest hover:bg-forest hover:text-ivory"
          href={`https://wa.me/${wa}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open WhatsApp
        </a>
      </div>

      <dl className="space-y-2.5 border-t border-line pt-4 text-xs">
        {shop.phone && (
          <div>
            <dt className="font-semibold uppercase tracking-wider text-forest/70">Phone</dt>
            <dd className="mt-0.5 text-ink">{shop.phone}</dd>
          </div>
        )}
        {shop.email && (
          <div>
            <dt className="font-semibold uppercase tracking-wider text-forest/70">Email</dt>
            <dd className="mt-0.5">
              <a className="text-forest underline" href={`mailto:${shop.email}`}>{shop.email}</a>
            </dd>
          </div>
        )}
        {shop.address && (
          <div>
            <dt className="font-semibold uppercase tracking-wider text-forest/70">Studio Address</dt>
            <dd className="mt-0.5 text-ink">{shop.address}</dd>
          </div>
        )}
        {shop.hours && (
          <div>
            <dt className="font-semibold uppercase tracking-wider text-forest/70">Opening Hours</dt>
            <dd className="mt-0.5 text-muted">{shop.hours}</dd>
          </div>
        )}
      </dl>
    </aside>
  );
}
