"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CartDrawer } from "@/components/CartDrawer";
import { useCart } from "@/lib/cart";
import { useHomeConfig } from "@/lib/home-config";
import { type Lang, UI_COPY, useLang } from "@/lib/i18n";
import { useUserAuth } from "@/lib/user-auth";

const LANG_OPTIONS: { code: Lang; label: string; title: string }[] = [
  { code: "en", label: "EN", title: "English" },
  { code: "si", label: "සිං", title: "සිංහල" },
  { code: "ta", label: "தமிழ்", title: "தமிழ்" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const { count } = useCart();
  const { shop } = useHomeConfig();
  const { user } = useUserAuth();
  const [lang, setLang] = useLang();
  const copy = UI_COPY[lang];
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

  const nav = [
    { href: "/", label: copy.nav.home },
    { href: "/events", label: copy.nav.events },
    { href: "/print", label: copy.nav.print },
    { href: "/invitations", label: copy.nav.invitations },
    { href: "/track", label: copy.nav.track },
    { href: "/contact", label: copy.nav.contact },
  ];
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#17152B]/90 text-[#F5F3FF] backdrop-blur-xl">
        <div className="container-x flex h-16 items-center justify-between gap-3 lg:h-14">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-[17px] font-extrabold tracking-[0.12em] text-white sm:text-lg sm:tracking-[0.16em]"
            onClick={() => setOpen(false)}
          >
            {shop.logoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={shop.logoUrl} alt={shop.brandName} className="h-8 max-w-[140px] object-contain" />
            ) : (
              <>
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#5b46f6] shadow-[0_0_12px_#5b46f6]" aria-hidden="true" />
                {shop.brandName.endsWith(" X") ? (
                  <>
                    {shop.brandName.slice(0, -1)}
                    <span className="text-[#a799ff]">X</span>
                  </>
                ) : (
                  shop.brandName
                )}
              </>
            )}
          </Link>
          <nav aria-label="Primary" className="hidden items-center gap-5 lg:flex">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active(n.href) ? "page" : undefined}
                className={`text-[14px] font-medium tracking-wide transition-colors ${
                  active(n.href)
                    ? "text-white underline decoration-[#7666FF] decoration-2 underline-offset-8"
                    : "text-[#F5F3FF]/75 hover:text-white"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* 3-Button Language Switcher in Main Bar (English default) */}
            <div
              className="hidden sm:inline-flex items-center rounded-full border border-white/15 bg-white/5 p-0.5"
              role="group"
              aria-label="Language"
            >
              {LANG_OPTIONS.map((opt) => {
                const isSelected = lang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code)}
                    title={opt.title}
                    aria-pressed={isSelected}
                    className={`rounded-full px-2 py-1 text-[11px] font-bold transition ${
                      isSelected
                        ? "bg-[#7666FF] text-white shadow-sm"
                        : "text-white/70 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open print cart (${count} items)`}
              className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white transition hover:border-[#7666FF] hover:bg-white/10 lg:min-h-0 lg:min-w-0 lg:px-3.5 lg:py-1.5"
            >
              <svg className="h-4 w-4 text-[#a799ff]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span className="hidden lg:inline">{copy.nav.cart}</span>
              {count > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#7666FF] px-1 text-[10px] font-bold text-white">
                  {count}
                </span>
              )}
            </button>

            <Link
              href="/account"
              className={`hidden lg:inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                active("/account")
                  ? "border-[#7666FF] bg-[#7666FF] text-white"
                  : "border-white/15 bg-white/5 text-white/90 hover:border-[#7666FF] hover:bg-white/10"
              }`}
            >
              <span>{user ? user.name.split(" ")[0] : copy.nav.signIn}</span>
            </Link>

            <button
              type="button"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((o) => !o)}
            >
              <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true" className="text-white">
                {open ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M3 7h18M3 12h18M3 17h18" />}
              </svg>
            </button>
          </div>
        </div>
        {open && (
          <nav id="mobile-nav" aria-label="Mobile" className="border-t border-white/10 bg-[#17152B] lg:hidden">
            <ul className="container-x py-2">
              {nav.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} onClick={() => setOpen(false)} className="flex min-h-[44px] items-center border-b border-white/10 py-2.5 text-sm font-medium text-white/90 hover:text-white">
                    {n.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/account" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center border-b border-white/10 py-2.5 text-sm font-semibold text-[#a799ff] hover:text-white">
                  {user ? `${copy.nav.account} (${user.name.split(" ")[0]})` : `${copy.nav.signIn} →`}
                </Link>
              </li>
              <li className="flex items-center justify-between py-3">
                <span className="text-xs font-medium uppercase tracking-wider text-white/60">Language</span>
                <div className="inline-flex items-center rounded-full border border-white/15 bg-white/5 p-0.5">
                  {LANG_OPTIONS.map((opt) => {
                    const isSelected = lang === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setLang(opt.code)}
                        className={`min-h-[36px] rounded-full px-3 text-xs font-bold transition ${
                          isSelected ? "bg-[#7666FF] text-white" : "text-white/75 hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </li>
            </ul>
          </nav>
        )}
      </header>
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
