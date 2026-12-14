"use client";

import { useState } from "react";
import { LuxuryMobileInvitation } from "@/components/LuxuryMobileInvitation";
import { NilameInvitation } from "@/components/NilameInvitation";
import { VideoCinemaInvitation } from "@/components/VideoCinemaInvitation";
import { PLATFORM_TEMPLATES, type GuestItem, type InvitePlatformState } from "@/lib/invite-platform-store";

export function PublicInviteClient({
  slug,
  snapshot,
  guest,
}: {
  slug: string;
  snapshot: InvitePlatformState;
  guest: GuestItem | null;
}) {
  const [rsvpState, setRsvpState] = useState<"PENDING" | "ACCEPTED" | "DECLINED">(
    guest?.rsvp ?? "PENDING",
  );
  const [savingRsvp, setSavingRsvp] = useState(false);

  const tpl = PLATFORM_TEMPLATES.find((t) => t.id === snapshot.templateId) ?? PLATFORM_TEMPLATES[0]!;
  const enabledSections = snapshot.sections.reduce<Record<string, boolean>>((acc, s) => {
    acc[s.id] = s.enabled;
    return acc;
  }, {});

  async function submitRsvp(status: "ACCEPTED" | "DECLINED") {
    if (!guest) return;
    setSavingRsvp(true);
    try {
      const res = await fetch("/api/orders/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "guest_rsvp",
          slug,
          guestToken: guest.token,
          rsvp: status,
        }),
      });
      if (res.ok) setRsvpState(status);
    } finally {
      setSavingRsvp(false);
    }
  }

  const inviteTypeLabel =
    guest?.inviteType === "FAMILY"
      ? "Family"
      : guest?.inviteType === "COUPLE"
        ? "Couple"
        : guest?.inviteType === "SINGLE"
          ? "Single Person"
          : (guest?.partySize ?? 1) === 1
            ? "Single Person"
            : (guest?.partySize ?? 1) === 2
              ? "Couple"
              : "Family";

  const personalizedData = {
    ...snapshot.data,
    guestName: guest?.name,
    guestPhone: guest?.phone,
    guestPartySize: guest?.partySize,
    guestInviteType: guest?.inviteType,
    onRsvpSubmit: guest
      ? async () => {
          await submitRsvp("ACCEPTED");
        }
      : undefined,
  };

  return (
    <div className="min-h-screen bg-zinc-950">
      {guest && (
        <div className="border-b border-amber-300/30 bg-zinc-900 px-4 py-3 text-center text-xs text-amber-100">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-3">
            <span>
              Warmly welcoming <strong>{guest.name}</strong> ·{" "}
              <span className="rounded bg-amber-400/20 px-1.5 py-0.5 font-semibold text-amber-200">
                {inviteTypeLabel}
              </span>{" "}
              · Admits <strong>{guest.partySize}</strong>{" "}
              {guest.partySize === 1 ? "Seat" : "Seats"} ({guest.table})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={savingRsvp}
                onClick={() => void submitRsvp("ACCEPTED")}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  rsvpState === "ACCEPTED"
                    ? "bg-emerald-600 text-white"
                    : "bg-white/10 text-white hover:bg-emerald-600/80"
                }`}
              >
                {rsvpState === "ACCEPTED" ? "✓ Attending" : "Confirm Attendance"}
              </button>
              <button
                type="button"
                disabled={savingRsvp}
                onClick={() => void submitRsvp("DECLINED")}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  rsvpState === "DECLINED"
                    ? "bg-rose-600 text-white"
                    : "bg-white/10 text-zinc-300 hover:bg-rose-600/80"
                }`}
              >
                {rsvpState === "DECLINED" ? "Unable to Attend" : "Decline"}
              </button>
            </div>
          </div>
        </div>
      )}

      {snapshot.layoutStyle === "video-cinema" ? (
        <VideoCinemaInvitation
          themeId={snapshot.videoCinema?.themeId}
          config={snapshot.videoCinema}
          data={personalizedData}
          enabledSections={enabledSections}
          sectionOrder={snapshot.sections.map((s) => s.id)}
          dressCode={snapshot.dressCode}
          galleryImages={snapshot.galleryImages}
          contacts={snapshot.contacts}
        />
      ) : snapshot.layoutStyle === "luxury-mobile" ? (
        <LuxuryMobileInvitation
          data={personalizedData}
          themeId={tpl.id}
          enabledSections={enabledSections}
          dressCode={snapshot.dressCode}
          galleryImages={snapshot.galleryImages}
          contacts={snapshot.contacts}
        />
      ) : (
        <NilameInvitation
          data={personalizedData}
          enabledSections={enabledSections}
          sectionOrder={snapshot.sections.map((s) => s.id)}
          dressCode={snapshot.dressCode}
          galleryImages={snapshot.galleryImages}
          contacts={snapshot.contacts}
          entryType={snapshot.entryType}
        />
      )}
    </div>
  );
}
