import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How PRINT X ADS.LK collects, uses, shares, and protects your personal information, payment details, and uploaded print artwork.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <PageHeader eyebrow="Customer Information" title="Privacy Policy">
        Last Updated: December 2026 · How we collect, use, and safeguard your personal information.
      </PageHeader>

      <div className="container-x py-12">
        <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-line bg-white p-6 text-sm leading-relaxed text-forest/90 shadow-sm md:p-10">
          <p>
            At <strong>PRINT X ADS.LK</strong>, we respect your privacy and are committed to protecting your personal
            information. This policy explains how we collect, use, and protect information when you visit our website
            or purchase our products and services.
          </p>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Information We Collect</h2>
            <p className="text-muted">We may collect the following information:</p>
            <ul className="list-disc space-y-1 pl-5 text-muted">
              <li>Name, contact number, and email address.</li>
              <li>Delivery address and billing information.</li>
              <li>Order details and payment status.</li>
              <li>Images, documents, and designs provided for printing or customisation.</li>
              <li>Website usage information and cookies.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">How We Use Your Information</h2>
            <p className="text-muted">We use your information to:</p>
            <ul className="list-disc space-y-1 pl-5 text-muted">
              <li>Process and manage customer orders.</li>
              <li>Provide printing, designing, and delivery services.</li>
              <li>Communicate order updates and payment confirmations.</li>
              <li>Provide customer support.</li>
              <li>Improve our website and services.</li>
              <li>Prevent fraudulent transactions and unauthorised activities.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Payment Security</h2>
            <p className="text-muted">
              Online payments are processed through authorised third-party payment service providers (such as PayHere).
              PRINT X ADS.LK does not store customers&apos; complete card details or sensitive payment credentials.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Information Sharing</h2>
            <p className="text-muted">
              We do not sell or rent customers&apos; personal information. Information may be shared with trusted service
              providers, such as payment processors and delivery partners, when necessary to fulfil your orders or
              provide our services. We may also disclose information when required by law.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Photos and Customer Designs</h2>
            <p className="text-muted">
              Images and documents submitted by customers are used to fulfil their requested services. We will not
              intentionally use personal photographs or customer-provided designs for promotional purposes without
              permission.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Cookies</h2>
            <p className="text-muted">
              Our website may use cookies and similar technologies to improve functionality, understand website usage,
              and enhance your browsing experience. You can manage cookies through your browser settings.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Data Protection</h2>
            <p className="text-muted">
              We take reasonable measures to protect customer information against unauthorised access, loss, misuse, or
              disclosure.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Policy Updates</h2>
            <p className="text-muted">
              We may update this Privacy Policy from time to time. Any changes will be published on this page.
            </p>
          </section>

          <section className="rounded-xl border border-line bg-paper p-4 text-xs text-muted">
            <p className="font-semibold text-forest">Privacy Questions or Requests</p>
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
