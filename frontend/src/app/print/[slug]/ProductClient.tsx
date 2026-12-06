"use client";

import { useMemo } from "react";
import Link from "next/link";
import type { Product } from "@/data/products";
import { Placeholder } from "@/components/Placeholder";
import { formatLkr } from "@/lib/format";
import { minProductUnitMinor } from "@/lib/pricing";
import { useCustomProducts } from "@/lib/products-store";
import { UI_COPY, useLang } from "@/lib/i18n";
import { Configurator } from "./Configurator";

export function ProductClient({ slug, serverProduct }: { slug: string; serverProduct: Product | null }) {
  const products = useCustomProducts();
  const [lang] = useLang();
  const tr = UI_COPY[lang].printShop;
  const rawProduct = products.find((p) => p.slug === slug) ?? serverProduct;
  const pTr = rawProduct && lang !== "en" ? tr.products[rawProduct.slug] : undefined;
  const product = rawProduct && pTr ? { ...rawProduct, name: pTr.name, summary: pTr.summary } : rawProduct;

  const recommended = useMemo(() => {
    if (!product) return [];
    const others = products.filter((p) => p.slug !== product.slug);
    const sameCat = others.filter((p) => p.category === product.category);
    const diffCat = others.filter((p) => p.category !== product.category);
    return [...sameCat, ...diffCat].slice(0, 4);
  }, [products, product]);

  if (!product) {
    return (
      <div className="bg-dark-canvas min-h-screen text-white">
        <div className="container-x py-20 text-center">
          <h1 className="font-display text-3xl font-bold text-white">Product not found</h1>
          <p className="mt-2 text-white/65">This print product does not exist or was removed.</p>
          <Link
            href="/print"
            className="mt-6 inline-block rounded-full bg-[#5b46f6] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
          >
            ← Back to Print Shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-canvas min-h-screen text-white">
      <div className="container-x py-10 md:py-14">
        <nav aria-label="Breadcrumb" className="text-sm text-white/60">
          <Link className="hover:text-white" href="/print">Print Shop</Link> /{" "}
          <span className="text-[#a799ff]">{product.name}</span>
        </nav>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white md:text-5xl">
          {product.name}
        </h1>
        <p className="mt-2 max-w-2xl text-white/70">{product.summary}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs">
          <span className="rounded-full border border-[#7666FF]/40 bg-[#5b46f6]/20 px-3.5 py-1 font-semibold text-[#c4b5fd]">
            {tr.from} {formatLkr(minProductUnitMinor(product))} / unit
          </span>
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-white/75">
            {tr.min} {product.minQty.toLocaleString("en-LK")}
          </span>
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-white/75">
            {product.leadTime}
          </span>
        </div>
        <Configurator product={product} />

        {/* Recommended Print Products */}
        {recommended.length > 0 && (
          <section className="mt-16 border-t border-white/10 pt-12" aria-labelledby="rec-h">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#a799ff]">
                  Recommended For You
                </p>
                <h2 id="rec-h" className="mt-1.5 font-display text-2xl font-bold text-white md:text-3xl">
                  Related Print Products
                </h2>
              </div>
              <Link
                href="/print"
                className="text-xs font-semibold uppercase tracking-wider text-[#a799ff] hover:text-white"
              >
                View All Products →
              </Link>
            </div>

            <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {recommended.map((rawRec) => {
                const rTr = lang !== "en" ? tr.products[rawRec.slug] : undefined;
                const rec = rTr ? { ...rawRec, name: rTr.name, summary: rTr.summary } : rawRec;
                return (
                  <li key={rec.slug}>
                    <Link
                      href={`/print/${rec.slug}`}
                      className="glass-panel glow-card group flex h-full flex-col overflow-hidden rounded-2xl"
                    >
                      <div className="relative overflow-hidden">
                        <Placeholder
                          src={rec.customImage || rec.images?.[0] || `/temp/${rec.slug}.svg`}
                          label={rec.name}
                          className="aspect-[4/3] border-0 border-b border-white/10 bg-[#181820] transition-transform duration-500 group-hover:scale-105"
                        />
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-black/60 px-2.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest text-[#a799ff] backdrop-blur-md">
                          {rec.category}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <h3 className="font-display text-base font-bold text-white">{rec.name}</h3>
                        <p className="mt-1 flex-1 text-xs text-white/65 line-clamp-2">{rec.summary}</p>
                        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                          <span className="font-semibold text-white">
                            {tr.from} {formatLkr(minProductUnitMinor(rec) * rec.minQty)}
                          </span>
                          <span className="font-semibold uppercase tracking-wider text-[#a799ff] group-hover:text-white">
                            {tr.configure}
                          </span>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
