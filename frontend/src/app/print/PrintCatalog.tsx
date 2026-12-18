"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PRINT_CATEGORIES, type Product } from "@/data/products";
import { useCustomProducts } from "@/lib/products-store";
import { UI_COPY, useLang } from "@/lib/i18n";
import { Placeholder } from "@/components/Placeholder";
import { formatLkr } from "@/lib/format";
import { minProductUnitMinor } from "@/lib/pricing";

export function PrintCatalog({ products: initialProducts }: { products: Product[] }) {
  const products = useCustomProducts(initialProducts);
  const [lang] = useLang();
  const tr = UI_COPY[lang].printShop;
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  // Support deep-linking from homepage categories & Google SearchAction (?category=... & ?q=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const param = params.get("category");
    if (param && (PRINT_CATEGORIES as readonly string[]).includes(param)) {
      setActiveCategory(param);
    }
    const q = params.get("q");
    if (q) {
      setSearch(q);
    }
  }, []);

  const categories = useMemo(() => {
    const extras = products
      .map((p) => p.category)
      .filter((c) => !(PRINT_CATEGORIES as readonly string[]).includes(c));
    return ["All", ...PRINT_CATEGORIES, ...new Set(extras)];
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const order = new Map<string, number>(PRINT_CATEGORIES.map((c, idx) => [c, idx]));
    return products
      .filter((p) => {
        const catOk = activeCategory === "All" || p.category === activeCategory;
        const textOk =
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        return catOk && textOk;
      })
      .sort((a, b) => (order.get(a.category) ?? 99) - (order.get(b.category) ?? 99));
  }, [products, activeCategory, search]);

  return (
    <div className="container-x py-12">
      {/* Search & Category Filter Bar */}
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => {
            const active = c === activeCategory;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setActiveCategory(c)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
                  active
                    ? "bg-[#5b46f6] text-white shadow-[0_0_16px_rgba(91,70,246,0.4)]"
                    : "border border-white/15 bg-white/5 text-white/70 hover:text-white"
                }`}
              >
                {c === "All" ? tr.allCategories : c}
              </button>
            );
          })}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tr.searchPlaceholder}
          aria-label={tr.searchPlaceholder}
          className="w-full rounded-full border border-white/15 bg-black/30 px-4 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#5b46f6] focus:outline-none sm:w-64"
        />
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-white/70">
          No print products match &ldquo;{search}&rdquo;.
        </div>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((rawP) => {
            const pTr = lang !== "en" ? tr.products[rawP.slug] : undefined;
            const p = pTr ? { ...rawP, name: pTr.name, summary: pTr.summary } : rawP;
            return (
            <li key={p.slug}>
              <Link
                href={`/print/${p.slug}`}
                className="glass-panel glow-card group flex h-full flex-col overflow-hidden rounded-2xl"
              >
                <div className="relative overflow-hidden">
                  <Placeholder
                    src={p.customImage || p.images?.[0] || `/temp/${p.slug}.svg`}
                    label={p.name}
                    className="aspect-[4/3] border-0 border-b border-white/10 bg-[#181820] transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#a799ff] backdrop-blur-md">
                    {p.category}
                  </span>
                  {(p.images?.length ?? 0) > 0 && (
                    <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 font-mono text-[10px] font-semibold text-white/90 backdrop-blur-md">
                      +{(p.images?.length ?? 0)} photos
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h2 className="font-display text-xl font-bold text-white">{p.name}</h2>
                  <p className="mt-1.5 flex-1 text-sm text-white/70">{p.summary}</p>
                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-sm">
                    <span className="font-semibold text-white">
                      {tr.from} {formatLkr(minProductUnitMinor(p) * p.minQty)}{" "}
                      <span className="text-xs font-normal text-white/50">· {tr.min} {p.minQty}</span>
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#a799ff] group-hover:text-white">
                      {tr.configure}
                    </span>
                  </div>
                </div>
              </Link>
            </li>
            );
          })}
        </ul>
      )}

      <div className="glass-panel mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 text-sm text-white/75">
        <p>{tr.customQuotePrompt}</p>
        <Link
          className="rounded-full border border-[#6d4aff] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#5b46f6]"
          href="/contact"
        >
          {tr.requestCustomQuote}
        </Link>
      </div>
    </div>
  );
}
