import type { Metadata } from "next";
import { getProduct, products as fallbackProducts } from "@/data/products";
import { fetchProduct } from "@/lib/api";
import { ProductClient } from "./ProductClient";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return fallbackProducts.map((p) => ({ slug: p.slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = (await fetchProduct(slug)) ?? getProduct(slug);
  if (!p) return { title: "Print Product" };
  return {
    title: `${p.name} — Custom Printing in Sri Lanka`,
    description: p.summary,
    alternates: { canonical: `/print/${p.slug}` },
    openGraph: {
      title: `${p.name} · PRINT X ADS.LK`,
      description: p.summary,
      url: `/print/${p.slug}`,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = (await fetchProduct(slug)) ?? getProduct(slug) ?? null;
  const productLd = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: product.summary,
        category: product.category,
        brand: { "@type": "Brand", name: "PRINT X ADS.LK" },
        offers: {
          "@type": "Offer",
          priceCurrency: "LKR",
          price: (product.baseUnitMinor / 100).toFixed(2),
          availability: "https://schema.org/InStock",
          url: `https://printxads.lk/print/${product.slug}`,
        },
      }
    : null;
  return (
    <>
      {productLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd) }}
        />
      )}
      <ProductClient slug={slug} serverProduct={product} />
    </>
  );
}
