"use client";

import { useState } from "react";
import Link from "next/link";
import { DEFAULT_NILAME_DATA, type NilameInviteData } from "@/components/NilameInvitation";
import { LuxuryEnvelopeVideoInvitation } from "@/components/LuxuryEnvelopeVideoInvitation";

export default function LuxuryEnvelopeDemoPage() {
  const [data, setData] = useState<NilameInviteData>({
    ...DEFAULT_NILAME_DATA,
    greeting: "With love & blessings",
    brideName: "Sanduni",
    groomName: "Ravindu",
    dateLabel: "20 · DECEMBER · 2027",
    targetDateIso: "2027-12-20T09:18:00+05:30",
    timeText: "09:18 AM · Poruwa Ceremony",
    hotelTitle: "SHANGRI-LA COLOMBO",
    hotelSubtitle: "GRAND BALLROOM",
    hotelLocation: "(Colombo 02)",
    venueText:
      "Together with our parents, we warmly invite you to share in our joy as we unite in marriage and celebrate our wedding day.",
  });
  const [guestGreeting, setGuestGreeting] = useState("Dear Mr & Mrs Silva");
  const [showEditor, setShowEditor] = useState(false);

  return (
    <div
      className="relative flex min-h-screen w-full items-center justify-center sm:px-6 sm:py-6"
      style={{
        backgroundColor: "#e6dbc9",
        backgroundImage:
          "radial-gradient(circle at 20% 20%, rgba(255,252,245,0.75), transparent 55%), radial-gradient(circle at 80% 80%, rgba(184,151,88,0.28), transparent 55%)",
      }}
    >
      {/* Top-Left Back Pill */}
      <Link
        href="/invitations"
        className="fixed left-4 top-4 z-40 hidden rounded-full border border-[#b89758]/50 bg-[#fbf7ef]/90 px-4 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#4a3b2c] shadow backdrop-blur sm:inline-flex"
      >
        ← All Templates
      </Link>

      {/* Top-Right Quick Live Customizer Toggle */}
      <button
        type="button"
        onClick={() => setShowEditor((s) => !s)}
        className="fixed right-4 top-4 z-40 rounded-full border border-[#b89758]/60 bg-[#4a3b2c] px-4 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#fbf7ef] shadow-lg transition hover:opacity-90"
      >
        {showEditor ? "✕ Close Customizer" : "✎ Customize Live"}
      </button>

      {/* Quick Live Customizer Drawer (updates the upper layer on top of the video in real time!) */}
      {showEditor && (
        <aside className="fixed right-4 top-16 z-40 w-[300px] rounded-2xl border border-[#b89758]/45 bg-[#fbf7ef]/95 p-4 text-left shadow-2xl backdrop-blur-md">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#a68447]">
            Live Upper-Layer Editor
          </p>
          <p className="mt-1 text-[11px] text-[#6d5d4e]">
            Edit any field to see it update live inside the gold-bordered video card.
          </p>
          <div className="mt-3 space-y-2.5 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-mono text-[9px] uppercase text-[#7a6754]">Bride</label>
                <input
                  value={data.brideName}
                  onChange={(e) => setData({ ...data, brideName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#b89758]/40 bg-white px-2.5 py-1.5 text-xs text-[#3a2d22]"
                />
              </div>
              <div>
                <label className="block font-mono text-[9px] uppercase text-[#7a6754]">Groom</label>
                <input
                  value={data.groomName}
                  onChange={(e) => setData({ ...data, groomName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#b89758]/40 bg-white px-2.5 py-1.5 text-xs text-[#3a2d22]"
                />
              </div>
            </div>
            <div>
              <label className="block font-mono text-[9px] uppercase text-[#7a6754]">Guest Greeting</label>
              <input
                value={guestGreeting}
                onChange={(e) => setGuestGreeting(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#b89758]/40 bg-white px-2.5 py-1.5 text-xs text-[#3a2d22]"
              />
            </div>
            <div>
              <label className="block font-mono text-[9px] uppercase text-[#7a6754]">Date Label</label>
              <input
                value={data.dateLabel}
                onChange={(e) => setData({ ...data, dateLabel: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#b89758]/40 bg-white px-2.5 py-1.5 text-xs text-[#3a2d22]"
              />
            </div>
            <div>
              <label className="block font-mono text-[9px] uppercase text-[#7a6754]">Time</label>
              <input
                value={data.timeText}
                onChange={(e) => setData({ ...data, timeText: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#b89758]/40 bg-white px-2.5 py-1.5 text-xs text-[#3a2d22]"
              />
            </div>
            <div>
              <label className="block font-mono text-[9px] uppercase text-[#7a6754]">Venue</label>
              <input
                value={data.hotelTitle}
                onChange={(e) => setData({ ...data, hotelTitle: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#b89758]/40 bg-white px-2.5 py-1.5 text-xs text-[#3a2d22]"
              />
            </div>
          </div>
        </aside>
      )}

      {/* Centered Mobile Invitation */}
      <LuxuryEnvelopeVideoInvitation
        data={data}
        config={{ guestGreeting }}
        fullscreen
        autoPlayMusic
        contacts={[
          { label: "Bride's Family", phone: "+94 77 123 4567" },
          { label: "Groom's Family", phone: "+94 71 987 6543" },
        ]}
      />
    </div>
  );
}
