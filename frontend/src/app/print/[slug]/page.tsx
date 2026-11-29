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
  return { title: p ? p.name : "Product" };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = (await fetchProduct(slug)) ?? getProduct(slug) ?? null;
  return <ProductClient slug={slug} serverProduct={product} />;
}
