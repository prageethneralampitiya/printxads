export type InvitationEntryType =
  | "slider"
  | "envelope"
  | "petal-bloom"
  | "typewriter"
  | "wax-seal"
  | "scroll-cinematic";

export type InvitationCategory =
  | "Kandyan & Poruwa"
  | "Church & Christian"
  | "Hindu & Tamil"
  | "Muslim (Nikah & Walima)"
  | "Nikah & Walima"
  | "Homecoming"
  | "Parties & Birthdays"
  | "Signature";

export interface InvitationTemplate {
  id: string;
  name: string;
  tagline: string;
  category: InvitationCategory;
  badge: string;
  tier: "standard" | "signature";
  features: string[];
  priceMinor: number;
  bgGradient: string;
  cardBg: string;
  accentHex: string;
  textHex: string;
  sealSymbol: string;
  defaultNames: string;
  defaultDate: string;
  defaultTime: string;
  defaultVenue: string;
  defaultStory: string;
  entryType: InvitationEntryType;
  entryLabel: string;
  layoutStyle?: "classic" | "luxury-mobile" | "video-cinema";
  luxuryThemeId?: string;
  cinemaThemeId?:
    | "luxury-envelope-video"
    | "royal-kandyan-kiss"
    | "perfect-kiss"
    | "church-arrival"
    | "royal-arrival"
    | "ariya-pearl"
    | "golden-poruwa"
    | "emerald-nikah"
    | "midnight-film"
    | "ivory-archway-doors"
    | "emerald-mihrab-nikah"
    | "marigold-mandapam"
    | "lucky-date-slot";
  previewImage?: string;
  customVideoUrl?: string;
  customAudioUrl?: string;
  customStopAtSec?: number;
  customPlaybackRate?: number;
  customHasKissScene?: boolean;
  customNoKissStopAtSec?: number;
}

const R2_PUBLIC_BASE = (
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
  "https://pub-66b3912019f14b3483cfe62627a21028.r2.dev"
).replace(/\/+$/, "");

export const INVITATION_TEMPLATES: InvitationTemplate[] = [
  {
    id: "luxury-wax-seal-video",
    name: "Golden Doorway Arrival",
    tagline: "Slow-motion couple walk toward an enchanted golden doorway that opens into your wedding details",
    category: "Signature",
    badge: "Cinema Video",
    tier: "signature",
    features: ["Slow-Mo Video", "Golden Light Reveal", "Live Editable", "Background Music"],
    priceMinor: 1500000,
    bgGradient: "linear-gradient(135deg, #2d1e12 0%, #7a5828 55%, #1a120b 100%)",
    cardBg: "#fffaf0",
    accentHex: "#b8924a",
    textHex: "#2f2114",
    sealSymbol: "S & R",
    defaultNames: "Sanduni & Ravindu",
    defaultDate: "20 · DECEMBER · 2027",
    defaultTime: "09:18 AM · Poruwa Ceremony",
    defaultVenue: "Shangri-La Colombo",
    defaultStory: "Watch the couple walk hand-in-hand toward the glowing golden doors, where your editable names and wedding details softly appear.",
    entryType: "scroll-cinematic",
    entryLabel: "Golden Light Video",
    layoutStyle: "video-cinema",
    cinemaThemeId: "luxury-envelope-video",
  },
  {
    id: "royal-kandyan-kiss",
    name: "Royal Kandyan Romance",
    tagline: "Kandyan Nilame & Osariya rose-arch watercolor film with Gajaga Wannama remix & optional kiss toggle",
    category: "Kandyan & Poruwa",
    badge: "Kandyan Video",
    tier: "signature",
    features: ["Kandyan Video", "Family-Friendly Mode", "Gajaga Remix", "Live Editable"],
    priceMinor: 1500000,
    bgGradient: "linear-gradient(135deg, #5e2330 0%, #b88a44 55%, #2b1217 100%)",
    cardBg: "#fffbf4",
    accentHex: "#b88a44",
    textHex: "#322014",
    sealSymbol: "K & S",
    defaultNames: "Kasuni & Shehan",
    defaultDate: "14 · FEBRUARY · 2027",
    defaultTime: "09:18 AM · Poruwa Ceremony",
    defaultVenue: "Earl's Regency Kandy",
    defaultStory: "A romantic Kandyan watercolor film beneath blooming roses, framed gracefully with your editable wedding details.",
    entryType: "scroll-cinematic",
    entryLabel: "Kandyan Romance Video",
    layoutStyle: "video-cinema",
    cinemaThemeId: "royal-kandyan-kiss",
  },
  {
    id: "perfect-kiss",
    name: "Starlit Beach Romance",
    tagline: "Twilight beach walk under starry skies with Ed Sheeran's Perfect (Slowed & Reverb) & optional kiss toggle",
    category: "Signature",
    badge: "Beach Cinema",
    tier: "signature",
    features: ["Twilight Video", "Family-Friendly Mode", "Perfect Audio", "Live Editable"],
    priceMinor: 1500000,
    bgGradient: "linear-gradient(135deg, #272d54 0%, #7d5a78 55%, #d69f7e 100%)",
    cardBg: "#fffaf5",
    accentHex: "#d9a468",
    textHex: "#272d54",
    sealSymbol: "N & A",
    defaultNames: "Nethmi & Ashan",
    defaultDate: "28 · AUGUST · 2027",
    defaultTime: "05:30 PM · Sunset Beach Vows",
    defaultVenue: "Anantara Kalutara Resort",
    defaultStory: "Barefoot along the twilight shore under the stars, opening smoothly into your editable wedding details.",
    entryType: "scroll-cinematic",
    entryLabel: "Starlit Beach Video",
    layoutStyle: "video-cinema",
    cinemaThemeId: "perfect-kiss",
  },
  {
    id: "church-arrival",
    name: "Church Arrival",
    tagline: "Watercolor colonial church, vintage bridal car arrival, interactive story book & scratch date",
    category: "Church & Christian",
    badge: "Story Book Film",
    tier: "standard",
    features: ["Watercolor Arrival", "Story Book", "Scratch Date", "Music"],
    priceMinor: 750000,
    bgGradient: "linear-gradient(135deg, #d8cfc0 0%, #f7f3ec 55%, #b9aa92 100%)",
    cardBg: "#fbf9f4",
    accentHex: "#a98a4a",
    textHex: "#3e3a33",
    sealSymbol: "A & D",
    defaultNames: "Amelia & Daniel",
    defaultDate: "2027-12-20",
    defaultTime: "Holy Matrimony: 9:30 AM · Reception: 12:00 PM",
    defaultVenue: "St. Mary's Church",
    defaultStory: "Two hearts, one promise before God. Join us at the church steps as we exchange vows.",
    entryType: "scroll-cinematic",
    entryLabel: "Church Arrival Film",
    layoutStyle: "video-cinema",
    cinemaThemeId: "church-arrival",
    previewImage: `${R2_PUBLIC_BASE}/images/invitations/church-couple-car.jpg`,
  },
  {
    id: "royal-car-arrival",
    name: "Royal Car Arrival",
    tagline: "Iconic vintage wedding car arrival, couple stepping out & scroll-driven cinema story",
    category: "Signature",
    badge: "Scroll Cinema",
    tier: "signature",
    features: ["Scroll Film", "Car Arrival", "Wax Seal Gate", "Scratch Date"],
    priceMinor: 1500000,
    bgGradient: "linear-gradient(135deg, #1b2a26 0%, #334b45 55%, #0f1816 100%)",
    cardBg: "#faf7f0",
    accentHex: "#d1b58a",
    textHex: "#1b2a26",
    sealSymbol: "A & N",
    defaultNames: "Amaya & Nuwan",
    defaultDate: "2027-02-14",
    defaultTime: "Ceremony: 09:18 AM · Reception: 06:30 PM",
    defaultVenue: "Galle Face Hotel",
    defaultStory: "Scroll to watch our vintage wedding car arrive, step out hand-in-hand, and walk into forever under golden light.",
    entryType: "scroll-cinematic",
    entryLabel: "Scroll Cinema Film",
    layoutStyle: "video-cinema",
    cinemaThemeId: "royal-arrival",
    previewImage: `${R2_PUBLIC_BASE}/images/invitations/arrival-2-couple.jpg`,
  },
  {
    id: "ivory-archway-doors",
    name: "Ivory Archway Doors",
    tagline: "3D-swinging ivory & gold chapel archway doors opening onto sunlit garden roses & wedding details",
    category: "Church & Christian",
    badge: "3D Doors",
    tier: "signature",
    features: ["3D Swinging Doors", "Sunlit Sanctuary", "Scratch Date", "Guest Names"],
    priceMinor: 950000,
    bgGradient: "linear-gradient(135deg, #e7dcc8 0%, #f9f4ea 55%, #cdb894 100%)",
    cardBg: "#fffdf8",
    accentHex: "#9e7b38",
    textHex: "#2e2418",
    sealSymbol: "A & D",
    defaultNames: "Amelia & Daniel",
    defaultDate: "20 · DECEMBER · 2027",
    defaultTime: "Holy Matrimony: 09:30 AM · Reception: 06:00 PM",
    defaultVenue: "St. Mary's Chapel & Gardens",
    defaultStory: "Tap the brass knockers to swing open our ivory chapel doors into sunlit roses and celebration details.",
    entryType: "envelope",
    entryLabel: "3D Swinging Doors",
    layoutStyle: "video-cinema",
    cinemaThemeId: "ivory-archway-doors",
    previewImage: "/images/invitations/ivory-archway-sanctuary.jpg",
  },
  {
    id: "emerald-mihrab-nikah",
    name: "Emerald Mihrab Nikah",
    tagline: "Parting emerald velvet curtains & golden crescent seal revealing glowing brass Moroccan lanterns",
    category: "Muslim (Nikah & Walima)",
    badge: "Silk Curtain",
    tier: "signature",
    features: ["Silk Curtain Reveal", "Crescent Seal", "Lantern Sanctuary", "Guest Names"],
    priceMinor: 950000,
    bgGradient: "linear-gradient(135deg, #072017 0%, #124938 55%, #061812 100%)",
    cardBg: "#faf7f0",
    accentHex: "#d4af37",
    textHex: "#08241b",
    sealSymbol: "A & Z",
    defaultNames: "Amina & Zayd",
    defaultDate: "15 · NOVEMBER · 2027",
    defaultTime: "Nikah: 10:30 AM · Walima: 07:00 PM",
    defaultVenue: "Shangri-La Grand Ballroom",
    defaultStory: "Unseal the golden crescent to part the emerald silk curtains and enter our lantern-lit Nikah celebration.",
    entryType: "wax-seal",
    entryLabel: "Emerald Silk Curtain",
    layoutStyle: "video-cinema",
    cinemaThemeId: "emerald-mihrab-nikah",
    previewImage: "/images/invitations/emerald-nikah-lanterns.jpg",
  },
  {
    id: "marigold-mandapam",
    name: "Marigold Mandapam",
    tagline: "Crimson & gold silk curtain parting onto a sunlit Hindu Mandapam with marigolds & glowing oil lamps",
    category: "Hindu & Tamil",
    badge: "Mandapam Reveal",
    tier: "signature",
    features: ["Silk Curtain Reveal", "Kuthuvilakku Seal", "Marigold Arch", "Guest Names"],
    priceMinor: 950000,
    bgGradient: "linear-gradient(135deg, #300912 0%, #6d1b2c 55%, #26070e 100%)",
    cardBg: "#fffaf0",
    accentHex: "#e0a938",
    textHex: "#3b1019",
    sealSymbol: "P & K",
    defaultNames: "Priya & Karthik",
    defaultDate: "18 · APRIL · 2027",
    defaultTime: "Muhurtham: 08:15 AM · Reception: 06:30 PM",
    defaultVenue: "Cinnamon Grand Colombo",
    defaultStory: "Tap the golden lamp seal to part the crimson silk drapes into our blooming marigold Mandapam.",
    entryType: "wax-seal",
    entryLabel: "Mandapam Silk Drape",
    layoutStyle: "video-cinema",
    cinemaThemeId: "marigold-mandapam",
    previewImage: "/images/invitations/marigold-mandapam-arch.jpg",
  },
  {
    id: "lucky-date-slot",
    name: "Lucky Date Slot Reveal",
    tagline: "Interactive vintage blush-and-gold 3-reel slot machine that spins & locks onto your wedding date",
    category: "Parties & Birthdays",
    badge: "Interactive Toy",
    tier: "standard",
    features: ["Spinning Date Reels", "Pull-Lever Game", "Save the Date", "Guest Names"],
    priceMinor: 750000,
    bgGradient: "linear-gradient(135deg, #f5d3dd 0%, #fde8ee 55%, #e6b8c7 100%)",
    cardBg: "#ffffff",
    accentHex: "#c9466e",
    textHex: "#2b1e24",
    sealSymbol: "M & R",
    defaultNames: "Meera & Ryan",
    defaultDate: "24 · JULY · 2027",
    defaultTime: "06:30 PM · Evening Celebration",
    defaultVenue: "Galle Face Hotel Terrace",
    defaultStory: "Pull the vintage golden lever to spin the reels and reveal our lucky celebration date!",
    entryType: "petal-bloom",
    entryLabel: "Interactive Slot Machine",
    layoutStyle: "video-cinema",
    cinemaThemeId: "lucky-date-slot",
    previewImage: "/images/invitations/ivory-archway-sanctuary.jpg",
  },
];
