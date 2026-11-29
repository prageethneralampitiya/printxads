import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { InvitationsClient } from "./InvitationsClient";

export const metadata: Metadata = { title: "Wedding & Party E-Invitations" };

export default function InvitationsPage() {
  return (
    <div className="bg-dark-canvas min-h-screen text-white">
      <PageHeader eyebrow="Digital E-Invitations" title="Design your wedding or party e-invitation">
        Pick a Sri Lankan wedding or party template, customize names, times, photos, and RSVP live for free, and share personal links via WhatsApp.
      </PageHeader>
      <InvitationsClient />
    </div>
  );
}
