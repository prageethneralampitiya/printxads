"use client";

import { useEffect, useState } from "react";
import { DEFAULT_NILAME_DATA, type NilameInviteData, type InvitationEntryType } from "@/components/NilameInvitation";

export type SectionKey =
  | "hero"
  | "countdown"
  | "story"
  | "events"
  | "dresscode"
  | "gallery"
  | "venue"
  | "rsvp"
  | "contacts";

export interface SectionConfig {
  id: SectionKey;
  label: string;
  enabled: boolean;
}

export type GuestInviteType = "SINGLE" | "COUPLE" | "FAMILY";

export interface GuestItem {
  id: string;
  name: string;
  phone: string;
  partySize: number;
  inviteType?: GuestInviteType;
  table: string;
  rsvp: "PENDING" | "ACCEPTED" | "DECLINED";
  token: string;
}

export interface TaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface BudgetItem {
  id: string;
  item: string;
  estimatedLkr: number;
  paidLkr: number;
}

import {
  DEFAULT_VIDEO_CINEMA_CONFIG,
  type VideoCinemaConfig,
  type VideoCinemaThemeId,
} from "@/data/video-cinema-themes";

export { DEFAULT_VIDEO_CINEMA_CONFIG, type VideoCinemaConfig, type VideoCinemaThemeId };

export type InvitationLayoutStyle = "classic" | "luxury-mobile" | "video-cinema";

export interface InvitePlatformState {
  templateId: string;
  layoutStyle: InvitationLayoutStyle;
  entryType: InvitationEntryType;
  sections: SectionConfig[];
  data: NilameInviteData;
  videoCinema: VideoCinemaConfig;
  dressCode: string;
  galleryImages: string[];
  contacts: Array<{ label: string; phone: string }>;
  guests: GuestItem[];
  tasks: TaskItem[];
  budget: BudgetItem[];
  paymentStatus?: "UNPAID" | "WAITING_CONFIRMATION" | "CONFIRMED" | "REJECTED";
  publishedSlug?: string;
  bookingRef?: string;
  paymentMethod?: "CARD_SANDBOX" | "BANK_TRANSFER";
  receiptUrl?: string;
}

export const PLATFORM_TEMPLATES = [
  { id: "luxury-wax-seal-video", label: "Golden Doorway Arrival (Slow-Mo Video + Light Reveal)", bgFront: "#f4ebd9", bgDetails: "#fffaf0", accent: "#9a722c", gold: "#b8924a", entryType: "scroll-cinematic" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "luxury-envelope-video" as VideoCinemaThemeId },
  { id: "royal-kandyan-kiss", label: "Royal Kandyan Romance (Gajaga Wannama Remix)", bgFront: "#f6efe4", bgDetails: "#fffbf4", accent: "#a6752b", gold: "#c49a47", entryType: "scroll-cinematic" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "royal-kandyan-kiss" as VideoCinemaThemeId },
  { id: "perfect-kiss", label: "Starlit Beach Romance (Ed Sheeran – Perfect)", bgFront: "#272d54", bgDetails: "#fffaf5", accent: "#d9a468", gold: "#e5be8a", entryType: "scroll-cinematic" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "perfect-kiss" as VideoCinemaThemeId },
  { id: "church-arrival", label: "Church Arrival (Watercolor Linen + Story Book)", bgFront: "#f7f3ec", bgDetails: "#fbf9f4", accent: "#a98a4a", gold: "#a98a4a", entryType: "scroll-cinematic" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "church-arrival" as VideoCinemaThemeId },
  { id: "royal-car-arrival", label: "Royal Car Arrival (Scroll Cinema + Wax Seal)", bgFront: "#16211e", bgDetails: "#21322d", accent: "#d1b58a", gold: "#d1b58a", entryType: "scroll-cinematic" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "royal-arrival" as VideoCinemaThemeId },
  { id: "ivory-archway-doors", label: "Ivory Archway Doors (3D Swinging Chapel Doors)", bgFront: "#f6f1e7", bgDetails: "#fffdf8", accent: "#9e7b38", gold: "#c8a45c", entryType: "envelope" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "ivory-archway-doors" as VideoCinemaThemeId },
  { id: "emerald-mihrab-nikah", label: "Emerald Mihrab Nikah (Lanterns & Silk Curtain)", bgFront: "#08241b", bgDetails: "#10392b", accent: "#d4af37", gold: "#d4af37", entryType: "wax-seal" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "emerald-mihrab-nikah" as VideoCinemaThemeId },
  { id: "marigold-mandapam", label: "Marigold Mandapam (Silk Drape & Kuthuvilakku)", bgFront: "#3b1019", bgDetails: "#521824", accent: "#e0a938", gold: "#e0a938", entryType: "wax-seal" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "marigold-mandapam" as VideoCinemaThemeId },
  { id: "lucky-date-slot", label: "Lucky Date Slot Reveal (Interactive Save-the-Date)", bgFront: "#fde8ee", bgDetails: "#ffffff", accent: "#c9466e", gold: "#d9a468", entryType: "petal-bloom" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "lucky-date-slot" as VideoCinemaThemeId },
];

export function getTemplateFeeMinor(templateId: string): number {
  const tpl = PLATFORM_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return 450000; // LKR 4,500
  if (tpl.layoutStyle === "video-cinema") return 650000; // LKR 6,500
  if (tpl.layoutStyle === "luxury-mobile") return 450000; // LKR 4,500
  return 350000; // LKR 3,500
}

export const DEFAULT_PLATFORM_STATE: InvitePlatformState = {
  templateId: "luxury-wax-seal-video",
  layoutStyle: "video-cinema",
  entryType: "scroll-cinematic",
  sections: [
    { id: "hero", label: "Hero / couple intro", enabled: true },
    { id: "countdown", label: "Countdown timer", enabled: true },
    { id: "story", label: "Love story", enabled: true },
    { id: "events", label: "Wedding / party events", enabled: true },
    { id: "dresscode", label: "Dress code", enabled: true },
    { id: "gallery", label: "Photo gallery", enabled: true },
    { id: "venue", label: "Venue & map", enabled: true },
    { id: "rsvp", label: "RSVP", enabled: true },
    { id: "contacts", label: "Mobile numbers", enabled: true },
  ],
  data: DEFAULT_NILAME_DATA,
  videoCinema: DEFAULT_VIDEO_CINEMA_CONFIG,
  dressCode: "Traditional Kandyan / Formal Evening Wear in Ivory, Gold & Blush",
  galleryImages: ["/images/invite-craft.jpg", "/images/hero-main.jpg"],
  contacts: [
    { label: "Bride's Family", phone: "+94 77 123 4567" },
    { label: "Groom's Family", phone: "+94 71 987 6543" },
  ],
  guests: [
    { id: "g1", name: "Nimali Perera", phone: "94771234567", partySize: 2, table: "Table 1", rsvp: "ACCEPTED", token: "nimali-p" },
    { id: "g2", name: "Ruwan Silva", phone: "94712223344", partySize: 4, table: "Table 2", rsvp: "PENDING", token: "ruwan-s" },
    { id: "g3", name: "Dilani Fernando", phone: "94775556677", partySize: 1, table: "Table 1", rsvp: "DECLINED", token: "dilani-f" },
  ],
  tasks: [
    { id: "t1", title: "Finalize guest list & WhatsApp numbers", done: true },
    { id: "t2", title: "Confirm Poruwa auspicious times (Nakath)", done: true },
    { id: "t3", title: "Send personalized invitation links", done: false },
    { id: "t4", title: "Confirm hotel table seating count", done: false },
  ],
  budget: [
    { id: "b1", item: "Venue & Catering (Seethawaka Regency)", estimatedLkr: 850000, paidLkr: 300000 },
    { id: "b2", item: "Photography & Videography", estimatedLkr: 240000, paidLkr: 100000 },
    { id: "b3", item: "Print X E-Invitation & Printed Cards", estimatedLkr: 25000, paidLkr: 25000 },
  ],
};

const STORAGE_KEY = "printx_invite_platform_v1";

export function loadPlatformState(): InvitePlatformState {
  if (typeof window === "undefined") return DEFAULT_PLATFORM_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PLATFORM_STATE;
    const parsed = JSON.parse(raw) as Partial<InvitePlatformState>;
    return {
      ...DEFAULT_PLATFORM_STATE,
      ...parsed,
      layoutStyle: (parsed.layoutStyle as InvitationLayoutStyle) ?? DEFAULT_PLATFORM_STATE.layoutStyle,
      entryType: (parsed.entryType as InvitationEntryType) ?? DEFAULT_PLATFORM_STATE.entryType,
      data: { ...DEFAULT_NILAME_DATA, ...(parsed.data ?? {}) },
      videoCinema: { ...DEFAULT_VIDEO_CINEMA_CONFIG, ...(parsed.videoCinema ?? {}) },
      sections: parsed.sections?.length ? parsed.sections : DEFAULT_PLATFORM_STATE.sections,
      guests: parsed.guests ?? DEFAULT_PLATFORM_STATE.guests,
      tasks: parsed.tasks ?? DEFAULT_PLATFORM_STATE.tasks,
      budget: parsed.budget ?? DEFAULT_PLATFORM_STATE.budget,
    };
  } catch {
    return DEFAULT_PLATFORM_STATE;
  }
}

export function savePlatformState(state: InvitePlatformState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function useInvitePlatform() {
  const [state, setState] = useState<InvitePlatformState>(DEFAULT_PLATFORM_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(loadPlatformState());
    setHydrated(true);
  }, []);

  function updateState(next: InvitePlatformState) {
    setState(next);
    savePlatformState(next);
  }

  return { state, setState: updateState, hydrated };
}
