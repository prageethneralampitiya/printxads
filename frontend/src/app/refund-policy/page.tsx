import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy",
  description:
    "Refund and cancellation policy for PRINT X ADS.LK customised printing, advertising materials, digital invitations, and online event tickets.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  return (
    <>
      <PageHeader eyebrow="Customer Information" title="Refund & Cancellation Policy">
        Last Updated: December 2026 · Transparent conditions for custom printing, digital products, and event bookings.
      </PageHeader>

      <div className="container-x py-12">
        <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-line bg-white p-6 text-sm leading-relaxed text-forest/90 shadow-sm md:p-10">
          <p>
            At <strong>PRINT X ADS.LK</strong>, we are committed to providing quality printing and creative services.
            As many of our products are customised, our refund and cancellation conditions depend on the nature of
            the order.
          </p>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Customised Products</h2>
            <p className="text-muted">
              Products such as banners, stickers, name boards, book covers, invitations, photo prints, and other
              personalised items are generally non-refundable once production has started, unless there is a printing
              defect or an error on our part.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Order Cancellation</h2>
            <p className="text-muted">
              Customers may request order cancellation before production begins. Once printing, designing, or
              production has started, cancellation may not be possible. Any approved refund will depend on the work
              already completed and costs incurred.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Damaged or Incorrect Orders</h2>
            <p className="text-muted">
              If you receive a damaged, defective, or incorrectly printed product due to an error on our part, please
              contact us with relevant photographs and order details. We will review the issue and arrange an
              appropriate replacement or refund where applicable.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Digital Products and Services</h2>
            <p className="text-muted">
              Digital invitations, event tickets, and other digital services are non-refundable once the final
              product has been delivered or the service has been completed, except where a refund is required by
              applicable law or the service has not been provided as agreed.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-forest">Refund Processing</h2>
            <p className="text-muted">
              Approved refunds will be processed through the original payment method where possible. Processing times
              may vary depending on the payment provider or bank.
            </p>
          </section>

          <section className="rounded-xl border border-line bg-paper p-4 text-xs text-muted">
            <p className="font-semibold text-forest">Need Refund Assistance?</p>
            <p className="mt-1">
              Contact <strong>PRINT X ADS.LK</strong> at{" "}
              <a href="mailto:service@printxads.lk" className="text-forest underline">
                service@printxads.lk
              </a>{" "}
              or call/WhatsApp <strong>070 143 4949</strong>, or reach us via our{" "}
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
