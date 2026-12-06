import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { products as fallbackProducts } from "@/data/products";
import { fetchProducts } from "@/lib/api";
import { PrintCatalog } from "./PrintCatalog";

export const metadata: Metadata = {
  title: "Print Products & Services (Banners, Stickers, Boards, Leaflets, PVC & Framing)",
  description:
    "Order custom Banners (බැනර්), Sticker Cutting (ස්ටිකර් කටින්), Name & Light Boards, Labels, Certificates, Leaflets (අත් පත්‍රිකා), PVC Cards, Photocopy, and Photo Framing in Sri Lanka with live LKR pricing.",
  alternates: { canonical: "/print" },
  openGraph: {
    title: "Print Products & Services · PRINT X ADS.LK",
    description:
      "Configure size, color, material, finish, and quantity with instant LKR pricing for banners, stickers, boards, leaflets, and more.",
    url: "/print",
  },
};
export const dynamic = "force-dynamic";

export default async function PrintPage() {
  const products = (await fetchProducts()) ?? fallbackProducts;
  return (
    <div className="bg-dark-canvas text-white min-h-screen">
      <PageHeader eyebrow="Print shop" title="Print products" i18nSection="printShop">
        Choose a product to configure size, material and finish, add to cart, and see a live LKR estimate.
      </PageHeader>
      <PrintCatalog products={products} />
    </div>
  );
}
