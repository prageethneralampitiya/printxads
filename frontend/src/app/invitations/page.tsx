import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { InvitationsClient } from "./InvitationsClient";

export const metadata: Metadata = {
  title: "Custom Wedding & Party E-Invitations (Unlimited Unique Guest Links)",
  description:
    "Create, customize, and share animated Sri Lankan wedding, engagement, birthday, and party e-invitations with unlimited unique guest links, RSVP tracking, and WhatsApp sharing.",
  alternates: { canonical: "/invitations" },
  openGraph: {
    title: "Custom Wedding & Party E-Invitations · PRINT X ADS.LK",
    description:
      "Cinematic 9:16 video & interactive Sri Lankan wedding and event e-invitation templates with unlimited personalized guest links and live RSVP.",
    url: "/invitations",
  },
};

export default function InvitationsPage() {
  return (
    <div className="bg-dark-canvas min-h-screen text-white">
      <PageHeader eyebrow="Digital E-Invitations" title="Design your wedding or party e-invitation" i18nSection="invitations">
        Pick a Sri Lankan wedding or party template, customize names, times, photos, and RSVP live for free, and share personal links via WhatsApp.
      </PageHeader>
      <InvitationsClient />
    </div>
  );
}
