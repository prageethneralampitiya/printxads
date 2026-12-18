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
  const desc = `${p.summary} Configure size, material, finish & quantity online with live LKR pricing and islandwide Sri Lanka delivery.`;
  return {
    title: `${p.name} — Custom Printing in Sri Lanka`,
    description: desc,
    alternates: { canonical: `/print/${p.slug}` },
    openGraph: {
      title: `${p.name} · PRINT X ADS.LK`,
      description: desc,
      url: `/print/${p.slug}`,
      images: [{ url: "/images/print-craft.jpg", width: 1280, height: 720, alt: p.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${p.name} · PRINT X ADS.LK`,
      description: desc,
      images: ["/images/print-craft.jpg"],
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = (await fetchProduct(slug)) ?? getProduct(slug) ?? null;
  const productLd = product
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Product",
            name: product.name,
            sku: product.slug,
            description: product.summary,
            category: product.category,
            image: "https://printxads.lk/images/print-craft.jpg",
            brand: { "@type": "Brand", name: "PRINT X ADS.LK" },
            offers: {
              "@type": "Offer",
              priceCurrency: "LKR",
              price: (product.baseUnitMinor / 100).toFixed(2),
              availability: "https://schema.org/InStock",
              itemCondition: "https://schema.org/NewCondition",
              url: `https://printxads.lk/print/${product.slug}`,
              seller: { "@type": "Organization", name: "PRINT X ADS.LK" },
            },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://printxads.lk" },
              { "@type": "ListItem", position: 2, name: "Print Shop", item: "https://printxads.lk/print" },
              { "@type": "ListItem", position: 3, name: product.name, item: `https://printxads.lk/print/${product.slug}` },
            ],
          },
        ],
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
