"use client";

import Link from "next/link";
import { useHomeConfig } from "@/lib/home-config";
import { UI_COPY, useLang } from "@/lib/i18n";

export function Footer() {
  const { shop } = useHomeConfig();
  const [lang] = useLang();
  const copy = UI_COPY[lang];
  const wa = shop.whatsappNumber.replace(/[^0-9]/g, "") || "94000000000";

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#0e0e11] text-white/85">
      <div
        className="pointer-events-none absolute -bottom-32 right-0 h-80 w-80 rounded-full blur-[120px] opacity-25"
        style={{ backgroundColor: "#5b46f6" }}
        aria-hidden="true"
      />
      <div className="container-x relative z-10 grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="flex items-center gap-2 font-display text-xl tracking-[0.18em] text-white">
            {shop.logoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={shop.logoUrl} alt={shop.brandName} className="h-8 max-w-[140px] object-contain" />
            ) : (
              <>
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#5b46f6] shadow-[0_0_12px_#5b46f6]" aria-hidden="true" />
                {shop.brandName}
              </>
            )}
          </p>
          <p className="mt-3 max-w-sm text-sm text-white/65">
            {(lang !== "en" && copy.footer.tagline) || shop.tagline}
          </p>
          <p className="mt-4 text-xs text-white/50">{shop.address}</p>
        </div>
        <nav aria-label="Services">
          <p className="text-xs uppercase tracking-[0.2em] text-[#a799ff]">{copy.footer.platform}</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-white/75 hover:text-white" href="/events">{copy.nav.events}</Link></li>
            <li><Link className="text-white/75 hover:text-white" href="/print">{copy.nav.print}</Link></li>
            <li><Link className="text-white/75 hover:text-white" href="/studio">{copy.footer.designStudio}</Link></li>
            <li><Link className="text-white/75 hover:text-white" href="/invitations">{copy.nav.invitations}</Link></li>
            <li><Link className="text-white/75 hover:text-white" href="/track">{copy.nav.track}</Link></li>
            <li><Link className="text-white/75 hover:text-white" href="/admin">{copy.footer.adminDashboard}</Link></li>
          </ul>
        </nav>
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#a799ff]">{copy.footer.contact}</p>
          <ul className="mt-3 space-y-2 text-sm">
            {shop.phone && <li className="text-white/75">{shop.phone}</li>}
            {shop.email && (
              <li>
                <a className="text-white/75 hover:text-white" href={`mailto:${shop.email}`}>{shop.email}</a>
              </li>
            )}
            <li>
              <a className="text-white/75 hover:text-white" href={`https://wa.me/${wa}`} rel="noopener noreferrer" target="_blank">
                WhatsApp
              </a>
            </li>
            <li><Link className="text-white/75 hover:text-white" href="/contact">{copy.footer.sendMessage}</Link></li>
            {shop.hours && <li className="pt-1 text-xs text-white/50">{shop.hours}</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-5 text-xs text-white/55 md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} {shop.brandName}. {copy.footer.rights}</p>
          <p>{copy.footer.priceNote}</p>
        </div>
      </div>
    </footer>
  );
}
