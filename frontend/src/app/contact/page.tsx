import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { ContactForm } from "./ContactForm";
import { ContactShopInfo } from "./ContactShopInfo";

export const metadata: Metadata = {
  title: "Contact Us (070 143 4949) — Quotes, Bulk Printing & Event Solutions",
  description:
    "Contact PRINT X ADS.LK on 070 143 4949 or WhatsApp for custom printing quotes, tuition class bulk orders, online event ticketing, and custom e-invitations in Sri Lanka.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact PRINT X ADS.LK · 070 143 4949",
    description:
      "Get fast quotes for banners, stickers, name boards, leaflets, tuition materials, event ticketing, and e-invitations.",
    url: "/contact",
  },
};

export default function ContactPage() {
  return (
    <>
      <PageHeader eyebrow="Contact" title="Talk to Print X" i18nSection="contact">Quotes, bulk jobs, invitations or event questions.</PageHeader>
      <div className="container-x grid gap-10 py-12 md:grid-cols-[1.2fr_1fr]">
        <ContactForm />
        <ContactShopInfo />
      </div>
    </>
  );
}
