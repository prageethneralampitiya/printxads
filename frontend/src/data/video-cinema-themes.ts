export type VideoCinemaThemeId =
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

export interface VideoCinemaConfig {
  themeId: VideoCinemaThemeId;
  guestGreeting: string;
  sealPrompt: string;
  openingVideoUrl: string;
  heroVideoUrl: string;
  heroPosterUrl: string;
  musicUrl: string;
  enableScratchDate: boolean;
  enablePetals: boolean;
  includeKissScene?: boolean;
  customVideoUrl?: string;
  customAudioUrl?: string;
  customStopAtSec?: number;
  customPlaybackRate?: number;
  customHasKissScene?: boolean;
  customNoKissStopAtSec?: number;
  ceremonyTitle: string;
  ceremonyTime: string;
  receptionTitle: string;
  receptionTime: string;
  paletteSwatches: string[];
}

export const DEFAULT_VIDEO_CINEMA_CONFIG: VideoCinemaConfig = {
  themeId: "ariya-pearl",
  guestGreeting: "Dear Mr & Mrs Silva",
  sealPrompt: "TAP THE SEAL TO OPEN",
  openingVideoUrl: "",
  heroVideoUrl: "",
  heroPosterUrl: "/images/invite-craft.jpg",
  musicUrl: "",
  enableScratchDate: true,
  enablePetals: true,
  includeKissScene: false,
  ceremonyTitle: "Poruwa Ceremony",
  ceremonyTime: "09:18 AM · Auspicious Time",
  receptionTitle: "Wedding Reception",
  receptionTime: "06:30 PM · Grand Ballroom",
  paletteSwatches: ["#F7F5EF", "#D1B58A", "#8FAF9E", "#334B45", "#7C2438"],
};

export interface VideoCinemaTheme {
  id: VideoCinemaThemeId;
  label: string;
  pageBg: string;
  surfaceBg: string;
  cardBg: string;
  envelopeTop: string;
  envelopeBottom: string;
  sealBg: string;
  sealRing: string;
  accent: string;
  textPrimary: string;
  textMuted: string;
  isLight: boolean;
  petalColor: string;
  hasScrollStory?: boolean;
  openingBackdropImg?: string;
  heroBackdropImg?: string;
  storyCoupleImg?: string;
  videoSrc?: string;
  audioSrc?: string;
  stopAtSec?: number;
  hasKissScene?: boolean;
  noKissStopAtSec?: number;
  playbackRate?: number;
  overlayLayout?: "center-veil" | "highlight-center";
  coverStyle?: "double-doors" | "silk-curtain" | "date-slot";
  coverEmblem?: "rings" | "crescent" | "lamp" | "heart";
}

const R2_BASE = (
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
  "https://pub-66b3912019f14b3483cfe62627a21028.r2.dev"
).replace(/\/+$/, "");

function r2Media(path: string): string {
  return `${R2_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

export const VIDEO_CINEMA_THEMES: Record<VideoCinemaThemeId, VideoCinemaTheme> = {
  "luxury-envelope-video": {
    id: "luxury-envelope-video",
    label: "Golden Doorway Arrival (Slow-Mo Video)",
    pageBg: "#f4ebd9",
    surfaceBg: "#fffaf0",
    cardBg: "#fffaf0",
    envelopeTop: "#f4ede1",
    envelopeBottom: "#1b1410",
    sealBg: "radial-gradient(circle at 35% 30%, #fff7df 0%, #d4b370 55%, #8f6f32 100%)",
    sealRing: "#b8924a",
    accent: "#9a722c",
    textPrimary: "#2f2114",
    textMuted: "rgba(47, 33, 20, 0.72)",
    isLight: true,
    petalColor: "rgba(212, 179, 112, 0.65)",
    videoSrc: r2Media("/invitations-media/golden-doorway-arrival/video.mp4"),
    audioSrc: r2Media("/invitations-media/golden-doorway-arrival/audio.mp3"),
    stopAtSec: 5.75,
    playbackRate: 0.42,
    overlayLayout: "center-veil",
  },
  "royal-kandyan-kiss": {
    id: "royal-kandyan-kiss",
    label: "Royal Kandyan Romance (Gajaga Wannama Remix)",
    pageBg: "#f6efe4",
    surfaceBg: "#fffbf4",
    cardBg: "#fffbf4",
    envelopeTop: "#f6efe4",
    envelopeBottom: "#2b1912",
    sealBg: "radial-gradient(circle at 35% 30%, #fff7df 0%, #d9b468 55%, #8f6321 100%)",
    sealRing: "#c49a47",
    accent: "#a6752b",
    textPrimary: "#322014",
    textMuted: "rgba(50, 32, 20, 0.74)",
    isLight: true,
    petalColor: "rgba(235, 168, 184, 0.72)",
    videoSrc: r2Media("/invitations-media/royal-kandyan-kiss/video.mp4"),
    audioSrc: r2Media("/invitations-media/royal-kandyan-kiss/audio.mp3"),
    stopAtSec: 3.85,
    hasKissScene: true,
    noKissStopAtSec: 1.45,
    playbackRate: 0.58,
    overlayLayout: "highlight-center",
  },
  "perfect-kiss": {
    id: "perfect-kiss",
    label: "Starlit Beach Romance (Ed Sheeran – Perfect)",
    pageBg: "#f4ece6",
    surfaceBg: "#fffaf5",
    cardBg: "#fffaf5",
    envelopeTop: "#363b64",
    envelopeBottom: "#242847",
    sealBg: "radial-gradient(circle at 35% 30%, #fff7e6 0%, #e5be8a 55%, #8f6342 100%)",
    sealRing: "#e5be8a",
    accent: "#d9a468",
    textPrimary: "#fffaf5",
    textMuted: "rgba(255, 250, 245, 0.85)",
    isLight: false,
    petalColor: "rgba(243, 215, 155, 0.72)",
    videoSrc: r2Media("/invitations-media/perfect-kiss/video.mp4"),
    audioSrc: r2Media("/invitations-media/perfect-kiss/audio.mp3"),
    stopAtSec: 3.85,
    hasKissScene: true,
    noKissStopAtSec: 1.45,
    playbackRate: 0.58,
    overlayLayout: "highlight-center",
  },
  "church-arrival": {
    id: "church-arrival",
    label: "Church Arrival (Watercolor Linen)",
    pageBg: "#f7f3ec",
    surfaceBg: "#fbf9f4",
    cardBg: "#fbf9f4",
    envelopeTop: "#efe9dd",
    envelopeBottom: "#f7f3ec",
    sealBg: "radial-gradient(circle at 35% 30%, #fffdf8 0%, #e4d4b4 55%, #a98a4a 100%)",
    sealRing: "#a98a4a",
    accent: "#a98a4a",
    textPrimary: "#3e3a33",
    textMuted: "rgba(90, 77, 65, 0.78)",
    isLight: true,
    petalColor: "rgba(255, 252, 245, 0.85)",
    openingBackdropImg: r2Media("/images/invitations/church-empty.jpg"),
    heroBackdropImg: r2Media("/images/invitations/church-couple-car.jpg"),
    storyCoupleImg: r2Media("/images/invitations/story-couple.jpg"),
  },
  "royal-arrival": {
    id: "royal-arrival",
    label: "Royal Car Arrival (Scroll Film)",
    pageBg: "#16211e",
    surfaceBg: "#21322d",
    cardBg: "#faf7f0",
    envelopeTop: "#243732",
    envelopeBottom: "#141f1c",
    sealBg: "radial-gradient(circle at 35% 30%, #fff7df 0%, #d9bc7c 55%, #8f6f32 100%)",
    sealRing: "#d1b58a",
    accent: "#d1b58a",
    textPrimary: "#f7f5ef",
    textMuted: "rgba(247, 245, 239, 0.78)",
    isLight: false,
    petalColor: "rgba(247, 245, 239, 0.72)",
    hasScrollStory: true,
    openingBackdropImg: r2Media("/images/invitations/arrival-1-car.jpg"),
  },
  "ariya-pearl": {
    id: "ariya-pearl",
    label: "Ariya Pearl",
    pageBg: "#f6f2ea",
    surfaceBg: "#ede6d8",
    cardBg: "#ffffff",
    envelopeTop: "#efe9dc",
    envelopeBottom: "#e5dccb",
    sealBg: "radial-gradient(circle at 35% 30%, #fffdf8 0%, #e7d8ba 55%, #b89650 100%)",
    sealRing: "#b89650",
    accent: "#a8863d",
    textPrimary: "#2b241c",
    textMuted: "rgba(43, 36, 28, 0.72)",
    isLight: true,
    petalColor: "rgba(209, 181, 138, 0.7)",
  },
  "golden-poruwa": {
    id: "golden-poruwa",
    label: "Golden Poruwa",
    pageBg: "#2b0c14",
    surfaceBg: "#3d121d",
    cardBg: "#fdf8f0",
    envelopeTop: "#4f1826",
    envelopeBottom: "#320d17",
    sealBg: "radial-gradient(circle at 35% 30%, #f9e3a8 0%, #dfb163 55%, #8f6321 100%)",
    sealRing: "#dfb163",
    accent: "#dfb163",
    textPrimary: "#fdf8f0",
    textMuted: "rgba(253, 248, 240, 0.76)",
    isLight: false,
    petalColor: "rgba(223, 177, 99, 0.72)",
  },
  "emerald-nikah": {
    id: "emerald-nikah",
    label: "Emerald Nikah",
    pageBg: "#0b2c22",
    surfaceBg: "#123f31",
    cardBg: "#faf8f2",
    envelopeTop: "#174f3e",
    envelopeBottom: "#0c2e24",
    sealBg: "radial-gradient(circle at 35% 30%, #f7e7b4 0%, #d4af37 55%, #8a6c17 100%)",
    sealRing: "#d4af37",
    accent: "#d4af37",
    textPrimary: "#f7f5ef",
    textMuted: "rgba(247, 245, 239, 0.76)",
    isLight: false,
    petalColor: "rgba(212, 175, 55, 0.65)",
  },
  "midnight-film": {
    id: "midnight-film",
    label: "Midnight Horizon",
    pageBg: "#0a1120",
    surfaceBg: "#13203b",
    cardBg: "#f8f6f0",
    envelopeTop: "#1a2a4d",
    envelopeBottom: "#0c1528",
    sealBg: "radial-gradient(circle at 35% 30%, #fff4d2 0%, #e2c17b 55%, #8f7236 100%)",
    sealRing: "#e2c17b",
    accent: "#e2c17b",
    textPrimary: "#f8f6f0",
    textMuted: "rgba(248, 246, 240, 0.75)",
    isLight: false,
    petalColor: "rgba(226, 193, 123, 0.65)",
  },
  "ivory-archway-doors": {
    id: "ivory-archway-doors",
    label: "Ivory Archway Doors (3D Swinging Chapel Doors)",
    pageBg: "#f6f1e7",
    surfaceBg: "#fffdf8",
    cardBg: "#fffdf8",
    envelopeTop: "#f9f4ea",
    envelopeBottom: "#e9decb",
    sealBg: "radial-gradient(circle at 35% 30%, #fff8e1 0%, #c8a45c 58%, #7d5d24 100%)",
    sealRing: "#b8924a",
    accent: "#9e7b38",
    textPrimary: "#2e2418",
    textMuted: "rgba(46, 36, 24, 0.74)",
    isLight: true,
    petalColor: "rgba(218, 190, 130, 0.65)",
    openingBackdropImg: "/images/invitations/ivory-archway-sanctuary.jpg",
    heroBackdropImg: "/images/invitations/ivory-archway-sanctuary.jpg",
    coverStyle: "double-doors",
    coverEmblem: "rings",
  },
  "emerald-mihrab-nikah": {
    id: "emerald-mihrab-nikah",
    label: "Emerald Mihrab Nikah (Lanterns & Silk Curtain)",
    pageBg: "#08241b",
    surfaceBg: "#10392b",
    cardBg: "#faf7f0",
    envelopeTop: "#124938",
    envelopeBottom: "#072017",
    sealBg: "radial-gradient(circle at 35% 30%, #fff4cf 0%, #d4af37 58%, #806114 100%)",
    sealRing: "#d4af37",
    accent: "#d4af37",
    textPrimary: "#f7f5ef",
    textMuted: "rgba(247, 245, 239, 0.78)",
    isLight: false,
    petalColor: "rgba(212, 175, 55, 0.65)",
    openingBackdropImg: "/images/invitations/emerald-nikah-lanterns.jpg",
    heroBackdropImg: "/images/invitations/emerald-nikah-lanterns.jpg",
    coverStyle: "silk-curtain",
    coverEmblem: "crescent",
  },
  "marigold-mandapam": {
    id: "marigold-mandapam",
    label: "Marigold Mandapam (Silk Drape & Kuthuvilakku)",
    pageBg: "#3b1019",
    surfaceBg: "#521824",
    cardBg: "#fffaf0",
    envelopeTop: "#6d1b2c",
    envelopeBottom: "#300912",
    sealBg: "radial-gradient(circle at 35% 30%, #fff3c4 0%, #e0a938 58%, #8c5c0e 100%)",
    sealRing: "#e0a938",
    accent: "#e0a938",
    textPrimary: "#fffaf0",
    textMuted: "rgba(255, 250, 240, 0.8)",
    isLight: false,
    petalColor: "rgba(245, 178, 56, 0.75)",
    openingBackdropImg: "/images/invitations/marigold-mandapam-arch.jpg",
    heroBackdropImg: "/images/invitations/marigold-mandapam-arch.jpg",
    coverStyle: "silk-curtain",
    coverEmblem: "lamp",
  },
  "lucky-date-slot": {
    id: "lucky-date-slot",
    label: "Lucky Date Slot Reveal (Interactive Save-the-Date)",
    pageBg: "#fbf3f5",
    surfaceBg: "#ffffff",
    cardBg: "#ffffff",
    envelopeTop: "#fde8ee",
    envelopeBottom: "#f5d3dd",
    sealBg: "radial-gradient(circle at 35% 30%, #ffd6e0 0%, #c9466e 60%, #7a213d 100%)",
    sealRing: "#c9466e",
    accent: "#c9466e",
    textPrimary: "#2b1e24",
    textMuted: "rgba(43, 30, 36, 0.72)",
    isLight: true,
    petalColor: "rgba(232, 130, 160, 0.7)",
    openingBackdropImg: "/images/invitations/ivory-archway-sanctuary.jpg",
    heroBackdropImg: "/images/invitations/ivory-archway-sanctuary.jpg",
    coverStyle: "date-slot",
    coverEmblem: "heart",
  },
};
