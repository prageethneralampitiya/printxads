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
  { id: "royal-kandyan-kiss", label: "Royal Kandyan Kiss (Gajaga Wannama Remix + Kiss Highlight)", bgFront: "#f6efe4", bgDetails: "#fffbf4", accent: "#a6752b", gold: "#c49a47", entryType: "scroll-cinematic" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "royal-kandyan-kiss" as VideoCinemaThemeId },
  { id: "perfect-kiss", label: "Starlit Beach Kiss (Ed Sheeran Perfect + Twilight Highlight)", bgFront: "#272d54", bgDetails: "#fffaf5", accent: "#d9a468", gold: "#e5be8a", entryType: "scroll-cinematic" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "perfect-kiss" as VideoCinemaThemeId },
  { id: "church-arrival", label: "Church Arrival (Watercolor Linen + Story Book)", bgFront: "#f7f3ec", bgDetails: "#fbf9f4", accent: "#a98a4a", gold: "#a98a4a", entryType: "scroll-cinematic" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "church-arrival" as VideoCinemaThemeId },
  { id: "royal-car-arrival", label: "Royal Car Arrival (Scroll Cinema + Wax Seal)", bgFront: "#16211e", bgDetails: "#21322d", accent: "#d1b58a", gold: "#d1b58a", entryType: "scroll-cinematic" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "royal-arrival" as VideoCinemaThemeId },
  { id: "ariya-pearl-cinema", label: "Ariya Pearl (Video Cinema + Wax Seal)", bgFront: "#f7f3eb", bgDetails: "#fbf9f4", accent: "#a8863d", gold: "#d1b58a", entryType: "wax-seal" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "ariya-pearl" as VideoCinemaThemeId },
  { id: "golden-poruwa-cinema", label: "Golden Poruwa Film (Video Cinema)", bgFront: "#3b111c", bgDetails: "#280a12", accent: "#dfb163", gold: "#dfb163", entryType: "wax-seal" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "golden-poruwa" as VideoCinemaThemeId },
  { id: "emerald-nikah-cinema", label: "Emerald Nikah Cinema (Video + Seal)", bgFront: "#0e382b", bgDetails: "#08241b", accent: "#d4af37", gold: "#d4af37", entryType: "wax-seal" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "emerald-nikah" as VideoCinemaThemeId },
  { id: "midnight-film-cinema", label: "Midnight Horizon Film (Signature Video)", bgFront: "#0d1629", bgDetails: "#080e1b", accent: "#e2c17b", gold: "#e2c17b", entryType: "scroll-cinematic" as InvitationEntryType, layoutStyle: "video-cinema" as InvitationLayoutStyle, cinemaThemeId: "midnight-film" as VideoCinemaThemeId },
  { id: "royal-navy", label: "Royal Navy & Gold (Luxury Mobile)", bgFront: "#1c2b52", bgDetails: "#141f3d", accent: "#d4b46a", gold: "#d4b46a", entryType: "envelope" as InvitationEntryType, layoutStyle: "luxury-mobile" as InvitationLayoutStyle },
  { id: "blush-champagne", label: "Blush Champagne & Rose Gold (Luxury)", bgFront: "#4b2434", bgDetails: "#361824", accent: "#e6b4a2", gold: "#e6b4a2", entryType: "petal-bloom" as InvitationEntryType, layoutStyle: "luxury-mobile" as InvitationLayoutStyle },
  { id: "burgundy-velvet", label: "Burgundy Velvet & Gold (Luxury)", bgFront: "#3d0e1a", bgDetails: "#290710", accent: "#dfb163", gold: "#dfb163", entryType: "wax-seal" as InvitationEntryType, layoutStyle: "luxury-mobile" as InvitationLayoutStyle },
  { id: "ivory-pearl", label: "Ivory Pearl & Sage (Light Luxury)", bgFront: "#ece8df", bgDetails: "#e0dacd", accent: "#a8863d", gold: "#a8863d", entryType: "petal-bloom" as InvitationEntryType, layoutStyle: "luxury-mobile" as InvitationLayoutStyle },
  { id: "sapphire-silver", label: "Midnight Sapphire & Silver (Luxury)", bgFront: "#0e172a", bgDetails: "#080e1a", accent: "#cbd5e1", gold: "#cbd5e1", entryType: "scroll-cinematic" as InvitationEntryType, layoutStyle: "luxury-mobile" as InvitationLayoutStyle },
  { id: "terracotta-copper", label: "Terracotta Sunset & Copper (Luxury)", bgFront: "#4d2318", bgDetails: "#36160e", accent: "#e29d65", gold: "#e29d65", entryType: "typewriter" as InvitationEntryType, layoutStyle: "luxury-mobile" as InvitationLayoutStyle },
  { id: "obsidian-seal", label: "Obsidian Seal (Luxury Mobile)", bgFront: "#151518", bgDetails: "#18181d", accent: "#d4a853", gold: "#dfb163", entryType: "wax-seal" as InvitationEntryType, layoutStyle: "luxury-mobile" as InvitationLayoutStyle },
  { id: "emerald-silk", label: "Emerald Silk Nikah (Luxury Mobile)", bgFront: "#edf5f1", bgDetails: "#f7fbf9", accent: "#0f5c45", gold: "#d4af37", entryType: "typewriter" as InvitationEntryType, layoutStyle: "luxury-mobile" as InvitationLayoutStyle },
  { id: "ivory-nilame", label: "Ivory Nilame (Classic Slider)", bgFront: "#f4ecee", bgDetails: "#fbf9f6", accent: "#ce2b59", gold: "#dfb163", entryType: "slider" as InvitationEntryType, layoutStyle: "classic" as InvitationLayoutStyle },
  { id: "kandyan-gold", label: "Kandyan Heritage Gold", bgFront: "#f7efe4", bgDetails: "#fdfaf4", accent: "#8b1e2f", gold: "#c99a49", entryType: "petal-bloom" as InvitationEntryType, layoutStyle: "classic" as InvitationLayoutStyle },
  { id: "party-violet", label: "Midnight Violet Party", bgFront: "#f1effd", bgDetails: "#faf9ff", accent: "#5b46f6", gold: "#d97706", entryType: "envelope" as InvitationEntryType, layoutStyle: "classic" as InvitationLayoutStyle },
  { id: "chapel-ivory", label: "Chapel Rose & Ivory", bgFront: "#fdfbf7", bgDetails: "#fefcf9", accent: "#b55e35", gold: "#d1b58a", entryType: "envelope" as InvitationEntryType, layoutStyle: "classic" as InvitationLayoutStyle },
  { id: "cinematic-golden", label: "Cinematic Golden", bgFront: "#1a1308", bgDetails: "#1f1b10", accent: "#fbbf24", gold: "#f59e0b", entryType: "scroll-cinematic" as InvitationEntryType, layoutStyle: "classic" as InvitationLayoutStyle },
];

export function getTemplateFeeMinor(templateId: string): number {
  const tpl = PLATFORM_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return 450000; // LKR 4,500
  if (tpl.layoutStyle === "video-cinema") return 650000; // LKR 6,500
  if (tpl.layoutStyle === "luxury-mobile") return 450000; // LKR 4,500
  return 350000; // LKR 3,500
}

export const DEFAULT_PLATFORM_STATE: InvitePlatformState = {
  templateId: "ivory-nilame",
  layoutStyle: "classic",
  entryType: "slider",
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
