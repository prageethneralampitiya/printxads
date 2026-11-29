import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { products as fallbackProducts } from "@/data/products";
import { fetchProducts } from "@/lib/api";
import { PrintCatalog } from "./PrintCatalog";

export const metadata: Metadata = { title: "Print products" };
export const dynamic = "force-dynamic";

export default async function PrintPage() {
  const products = (await fetchProducts()) ?? fallbackProducts;
  return (
    <div className="bg-dark-canvas text-white min-h-screen">
      <PageHeader eyebrow="Print shop" title="Print products">
        Choose a product to configure size, material and finish, add to cart, and see a live LKR estimate.
      </PageHeader>
      <PrintCatalog products={products} />
    </div>
  );
}
