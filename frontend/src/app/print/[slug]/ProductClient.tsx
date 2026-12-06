"use client";

import Link from "next/link";
import type { Product } from "@/data/products";
import { useCustomProducts } from "@/lib/products-store";
import { UI_COPY, useLang } from "@/lib/i18n";
import { Configurator } from "./Configurator";

export function ProductClient({ slug, serverProduct }: { slug: string; serverProduct: Product | null }) {
  const products = useCustomProducts();
  const [lang] = useLang();
  const rawProduct = products.find((p) => p.slug === slug) ?? serverProduct;
  const pTr = rawProduct && lang !== "en" ? UI_COPY[lang].printShop.products[rawProduct.slug] : undefined;
  const product = rawProduct && pTr ? { ...rawProduct, name: pTr.name, summary: pTr.summary } : rawProduct;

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
        <Configurator product={product} />
      </div>
    </div>
  );
}
