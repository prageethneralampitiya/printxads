import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms and Conditions governing printing, advertising, custom design approvals, delivery, digital invitations, and event tickets at PRINT X ADS.LK.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <>
      <PageHeader eyebrow="Customer Information" title="Terms & Conditions">
        Last Updated: December 2026 · Please read these terms carefully before placing an order.
      </PageHeader>

      <div className="container-x py-12">
        <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-line bg-white p-6 text-sm leading-relaxed text-forest/90 shadow-sm md:p-10">
          <p>
            Welcome to <strong>PRINT X ADS.LK</strong>. By accessing our website, placing an order, or using our
            services, you agree to the following Terms &amp; Conditions.
          </p>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Our Services</h2>
            <p className="text-muted">
              PRINT X ADS.LK provides printing, advertising, photo printing, design, and digital creative services.
              Available products and services may include banners, stickers, name boards, book covers, bookmarks,
              certificates, photo prints, invitations, and digital event tickets.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Orders and Payments</h2>
            <ul className="list-disc space-y-1 pl-5 text-muted">
              <li>Customers must provide accurate information when placing orders.</li>
              <li>Orders will be processed after confirmation and any required payment.</li>
              <li>Full or partial advance payments may be required depending on the order.</li>
              <li>Prices may vary depending on size, quantity, material, design, and other requirements.</li>
              <li>PRINT X ADS.LK reserves the right to decline orders where necessary.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Custom Designs and Approval</h2>
            <ul className="list-disc space-y-1 pl-5 text-muted">
              <li>
                Customers are responsible for checking spelling, names, dates, contact details, and other information
                in submitted content.
              </li>
              <li>Production will proceed based on the final design approved by the customer.</li>
              <li>Changes requested after approval may involve additional charges and production delays.</li>
              <li>
                PRINT X ADS.LK is not responsible for errors in content that was correctly reproduced according to the
                customer&apos;s approved design.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Printing Quality and Colours</h2>
            <p className="text-muted">
              We aim to maintain high printing quality. However, slight colour variations may occur due to differences
              in screens, materials, printing equipment, and colour settings.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Delivery and Collection</h2>
            <ul className="list-disc space-y-1 pl-5 text-muted">
              <li>Estimated delivery or collection dates will be communicated during order confirmation.</li>
              <li>Delivery times may vary depending on order complexity, location, and production requirements.</li>
              <li>Customers must provide accurate delivery information.</li>
              <li>Additional delivery charges may apply depending on the location and service.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Digital Services</h2>
            <p className="text-muted">
              Digital invitations and event tickets will be provided according to the agreed design and delivery
              arrangements. Customers are responsible for verifying event details before approving the final version.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Intellectual Property</h2>
            <p className="text-muted">
              Customers must ensure that they have permission to use any photographs, logos, artwork, or other
              materials submitted for printing. PRINT X ADS.LK reserves the right to refuse content that infringes
              intellectual property rights or applicable laws.
            </p>
            <p className="text-muted">
              All PRINT X ADS.LK branding, website content, and original designs remain the property of PRINT X ADS.LK
              unless otherwise agreed.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Limitation of Liability</h2>
            <p className="text-muted">
              PRINT X ADS.LK will make reasonable efforts to provide reliable products and services. We are not
              responsible for delays or service interruptions caused by circumstances beyond our reasonable control.
              Nothing in these terms limits any rights or remedies that customers have under applicable law.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Changes to These Terms</h2>
            <p className="text-muted">
              PRINT X ADS.LK reserves the right to update these Terms &amp; Conditions when necessary. Updated terms
              will be published on this website. By placing an order, you acknowledge that you have read and agreed to
              these Terms &amp; Conditions.
            </p>
          </section>

          <section className="rounded-xl border border-line bg-paper p-4 text-xs text-muted">
            <p className="font-semibold text-forest">Further Information</p>
            <p className="mt-1">
              Contact <strong>PRINT X ADS.LK</strong> at{" "}
              <a href="mailto:service@printxads.lk" className="text-forest underline">
                service@printxads.lk
              </a>{" "}
              or call/WhatsApp <strong>070 143 4949</strong>, or visit our{" "}
              <Link href="/contact" className="text-forest underline">
                Contact page
              </Link>
              .
            </p>
          </section>
        </article>
      </div>
    </>
  );
}
