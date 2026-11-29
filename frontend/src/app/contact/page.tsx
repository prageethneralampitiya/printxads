import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { ContactForm } from "./ContactForm";
import { ContactShopInfo } from "./ContactShopInfo";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <>
      <PageHeader eyebrow="Contact" title="Talk to Print X">Quotes, bulk jobs, invitations or event questions.</PageHeader>
      <div className="container-x grid gap-10 py-12 md:grid-cols-[1.2fr_1fr]">
        <ContactForm />
        <ContactShopInfo />
      </div>
    </>
  );
}
