"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CartDrawer } from "@/components/CartDrawer";
import { useCart } from "@/lib/cart";
import { useHomeConfig } from "@/lib/home-config";
import { useUserAuth } from "@/lib/user-auth";

const nav = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
  { href: "/print", label: "Print Shop" },
  { href: "/invitations", label: "Invitations" },
  { href: "/track", label: "Track Order" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const { count } = useCart();
  const { shop } = useHomeConfig();
  const { user } = useUserAuth();
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#161618]/90 text-white backdrop-blur-xl">
        <div className="container-x flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 font-display text-xl tracking-[0.18em] text-white" onClick={() => setOpen(false)}>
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
          <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active(n.href) ? "page" : undefined}
                className={`text-sm tracking-wide transition-colors ${
                  active(n.href)
                    ? "text-white underline decoration-[#6d4aff] decoration-2 underline-offset-8"
                    : "text-white/70 hover:text-white"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open print cart (${count} items)`}
              className="relative inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-[#6d4aff] hover:bg-white/10"
            >
              <svg className="h-4 w-4 text-[#a799ff]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span className="hidden sm:inline">Cart</span>
              {count > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#5b46f6] px-1 text-[10px] font-bold text-white">
                  {count}
                </span>
              )}
            </button>

            <Link
              href="/account"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                active("/account")
                  ? "border-[#6d4aff] bg-[#5b46f6] text-white"
                  : "border-white/15 bg-white/5 text-white/90 hover:border-[#6d4aff] hover:bg-white/10"
              }`}
            >
              <span>{user ? user.name.split(" ")[0] : "Sign In"}</span>
            </Link>

            <button type="button" className="p-2 lg:hidden" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)}>
              <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className="text-white">
                {open ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M3 7h18M3 12h18M3 17h18" />}
              </svg>
            </button>
          </div>
        </div>
        {open && (
          <nav id="mobile-nav" aria-label="Mobile" className="border-t border-white/10 bg-[#161618] lg:hidden">
            <ul className="container-x py-2">
              {nav.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} onClick={() => setOpen(false)} className="block border-b border-white/10 py-3 text-white/90 hover:text-white">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
