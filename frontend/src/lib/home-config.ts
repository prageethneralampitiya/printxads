"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { fetchRemoteConfig, pushRemoteConfig } from "@/lib/storage-client";

export const HomeConfigContext = createContext<HomeSiteConfig | null>(null);

export interface HeroSlideConfig {
  id: string;
  tabLabel: string;
  title: string;
  sealLabel: string;
  category: string;
  tagline: string;
  description: string;
  image: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  radialBg: string;
  orbColor: string;
  accentHex: string;
  specs: [string, string][];
}

export interface CircularSlideConfig {
  id: string;
  title: string;
  subtitle: string;
  alt: string;
  image: string;
  radialBg: string;
  curvedOverlay: string;
  arrowBg: string;
  activeColor: string;
}

export interface EcosystemCardConfig {
  id: string;
  href: string;
  img: string;
  tag: string;
  title: string;
  subtitle: string;
  text: string;
  cta: string;
  glow: string;
  dot: string;
}

export interface StepConfig {
  n: string;
  t: string;
  d: string;
}

export interface FormatCardConfig {
  id: string;
  label: string;
  img: string;
}

export interface WorkGalleryItem {
  id: string;
  img: string;
  title: string;
  row: 1 | 2 | 3;
}

export interface TestimonialCardConfig {
  id: string;
  name: string;
  comment: string;
  badge: string;
  imageUrl: string;
}

export interface ShopInfoConfig {
  logoUrl: string;
  brandName: string;
  tagline: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  hours: string;
}

export interface HomeSiteConfig {
  snowEffectEnabled: boolean;
  heroIntervalMs: number;
  heroEyebrow: string;
  heroSlides: HeroSlideConfig[];
  circularSlides: CircularSlideConfig[];
  ecosystemEyebrow: string;
  ecosystemHeading: string;
  ecosystemCards: EcosystemCardConfig[];
  howEyebrow: string;
  howHeading: string;
  howSubtitle: string;
  steps: StepConfig[];
  formatsEyebrow: string;
  formatsHeading: string;
  formats: FormatCardConfig[];
  worksEyebrow: string;
  worksHeading: string;
  worksSubtitle: string;
  worksGallery: WorkGalleryItem[];
  testimonials: TestimonialCardConfig[];
  shop: ShopInfoConfig;
}

export const DEFAULT_HOME_CONFIG: HomeSiteConfig = {
  snowEffectEnabled: true,
  heroIntervalMs: 2600,
  heroEyebrow: "PRINT X ADS.LK · Creative Printing & Digital Solutions",
  heroSlides: [
    {
      id: "printing",
      tabLabel: "Printing",
      title: "Ideas Into Prints.",
      sealLabel: "PRINT",
      category: "COMMERCIAL & DIGITAL PRINT",
      tagline: "Business Cards, Stickers, Banners, Invitations & Stationery",
      description:
        "Creative printing solutions for small businesses, tuition professionals, event organizers, and special occasions across Sri Lanka.",
      image: "/images/print-craft.jpg",
      primaryCtaLabel: "Explore Our Services",
      primaryCtaHref: "/print",
      secondaryCtaLabel: "Contact Us on WhatsApp",
      secondaryCtaHref: "https://wa.me/94701434949",
      specs: [
        ["Services", "10+ Print Solutions"],
        ["For Professionals", "Creative Tuition & Business"],
        ["Support", "Direct WhatsApp Ordering"],
      ],
      radialBg: "linear-gradient(135deg, #211B70 0%, #30258D 38%, #17152B 78%, #121022 100%)",
      orbColor: "rgba(118, 102, 255, 0.28)",
      accentHex: "#7666FF",
    },
    {
      id: "tuition",
      tabLabel: "Tuition Pros",
      title: "Tuition Professionals Welcome",
      sealLabel: "PASS",
      category: "We Highly Welcome Tuition Professionals",
      tagline: "Student PVC ID Cards, Class Leaflets, Certificates & QR Passes",
      description:
        "We highly welcome tuition masters, teachers, and institutes! Get fast student PVC ID cards, promotional leaflets (අත් පත්‍රිකා), achievement certificates (සහතික පත්‍ර), and QR class passes.",
      image: "/images/event-live.jpg",
      primaryCtaLabel: "Explore Print & Passes",
      primaryCtaHref: "/print",
      secondaryCtaLabel: "WhatsApp 070 143 4949",
      secondaryCtaHref: "/contact",
      specs: [
        ["Tuition Pros", "Priority Support"],
        ["ID & Cards", "Custom PVC Cards"],
        ["Leaflets", "Bulk Class Prints"],
      ],
      radialBg: "radial-gradient(circle at 75% 45%, #0d9488 0%, #0f766e 36%, #10141a 74%)",
      orbColor: "rgba(45, 212, 191, 0.25)",
      accentHex: "#2dd4bf",
    },
    {
      id: "event",
      tabLabel: "Ticketing",
      title: "Online Event Ticket Booking",
      sealLabel: "LIVE",
      category: "Musical Shows · Get-Togethers · Concerts",
      tagline: "Your Event. Your Tickets. Your Audience.",
      description:
        "Planning a musical show, get-together, party, or concert? Our Online Event Ticket Booking lets organizers sell digital tickets with unique ticket numbers and effortless guest checkout.",
      image: "/images/hero-main.jpg",
      primaryCtaLabel: "Browse Live Events",
      primaryCtaHref: "/events",
      secondaryCtaLabel: "Host Your Event",
      secondaryCtaHref: "/contact",
      specs: [
        ["Events", "Musical & Gatherings"],
        ["Tickets", "Unique QR Numbers"],
        ["Booking", "Fast Online Checkout"],
      ],
      radialBg: "radial-gradient(circle at 75% 45%, #e11d48 0%, #9f1239 36%, #161116 74%)",
      orbColor: "rgba(251, 113, 133, 0.26)",
      accentHex: "#fb7185",
    },
    {
      id: "advertising",
      tabLabel: "E-Invitations",
      title: "Custom E-Invitations",
      sealLabel: "INVITE",
      category: "One Event · Unlimited Guests · Unique Links",
      tagline: "Create. Customize. Invite every guest uniquely.",
      description:
        "Design your own customized digital invitation for weddings, homecomings, birthdays, and get-togethers — and send unique, personalized invitation links to unlimited guests.",
      image: "/images/invite-craft.jpg",
      primaryCtaLabel: "Explore E-Invitations",
      primaryCtaHref: "/invitations",
      secondaryCtaLabel: "Open Invite Studio",
      secondaryCtaHref: "/invitations/studio",
      specs: [
        ["Guests", "Unlimited & Unique"],
        ["Design", "Custom Photos & Style"],
        ["RSVP", "Live Guest Tracking"],
      ],
      radialBg: "radial-gradient(circle at 75% 45%, #d97706 0%, #b45309 36%, #171411 74%)",
      orbColor: "rgba(251, 191, 36, 0.24)",
      accentHex: "#fbbf24",
    },
  ],
  circularSlides: [
    {
      id: "c-printing",
      title: "PRINT X ADS.LK",
      subtitle: "Banner · Stickers · Boards · Labels · PVC & Framing",
      alt: "Commercial print craftsmanship in circular frame",
      image: "/images/print-craft.jpg",
      radialBg: "radial-gradient(circle at 72% 50%, #5b46f6 0%, #3d2ec9 38%, #161618 72%)",
      curvedOverlay: "rgba(118, 98, 255, 0.35)",
      arrowBg: "#4f3df5",
      activeColor: "#5b46f6",
    },
    {
      id: "c-tuition",
      title: "Tuition Professionals",
      subtitle: "Highly Welcoming Tuition Masters & Institutes",
      alt: "Tuition passes and student cards in circular frame",
      image: "/images/event-live.jpg",
      radialBg: "radial-gradient(circle at 72% 50%, #0d9488 0%, #0f766e 38%, #0f172a 72%)",
      curvedOverlay: "rgba(45, 212, 191, 0.32)",
      arrowBg: "#0f766e",
      activeColor: "#0d9488",
    },
    {
      id: "c-event",
      title: "Online Ticket Booking",
      subtitle: "Musical Shows, Get-Togethers & Concerts",
      alt: "Live concerts and festivals in circular frame",
      image: "/images/hero-main.jpg",
      radialBg: "radial-gradient(circle at 72% 50%, #e11d48 0%, #9f1239 38%, #181119 72%)",
      curvedOverlay: "rgba(251, 113, 133, 0.35)",
      arrowBg: "#be123c",
      activeColor: "#e11d48",
    },
    {
      id: "c-advertising",
      title: "Custom E-Invitations",
      subtitle: "One Event · Unlimited Guests · Unique Invitations",
      alt: "Print X animated invitations in circular frame",
      image: "/images/invite-craft.jpg",
      radialBg: "radial-gradient(circle at 72% 50%, #d97706 0%, #b45309 38%, #1c1917 72%)",
      curvedOverlay: "rgba(251, 191, 36, 0.32)",
      arrowBg: "#b45309",
      activeColor: "#d97706",
    },
  ],
  ecosystemEyebrow: "PRINT X ADS.LK · Services & Digital Suite",
  ecosystemHeading: "More Than Printing. We Create Experiences.",
  ecosystemCards: [
    {
      id: "eco-print",
      href: "/print",
      img: "/images/print-craft.jpg",
      tag: "Physical Print Shop",
      title: "All Printing Services",
      subtitle: "Banner · Stickers · Boards · Labels · PVC & Framing",
      text: "Banner (බැනර්), Sticker Cutting (ස්ටිකර් කටින්), Name & Light Boards, Labels, Certificates, Leaflets, PVC Cards, Photocopy (B&W/Color) & Photo Framing.",
      cta: "Explore print services",
      glow: "rgba(91, 70, 246, 0.35)",
      dot: "#5b46f6",
    },
    {
      id: "eco-tuition",
      href: "/contact",
      img: "/images/event-live.jpg",
      tag: "Tuition Professionals",
      title: "Tuition Masters Welcome",
      subtitle: "We Highly Welcome Tuition Professionals",
      text: "Special support for tuition teachers & institutes: Student PVC ID cards, bulk class leaflets (අත් පත්‍රිකා), achievement certificates, and QR attendance passes.",
      cta: "Get tuition quote",
      glow: "rgba(13, 148, 136, 0.35)",
      dot: "#0d9488",
    },
    {
      id: "eco-event",
      href: "/events",
      img: "/images/hero-main.jpg",
      tag: "Digital Services",
      title: "Online Event Ticketing",
      subtitle: "Musical Shows, Get-Togethers & Parties",
      text: "Sell tickets online for musical shows, get-togethers, and concerts with unique digital ticket numbers, instant confirmation, and easy QR check-in.",
      cta: "Explore event ticketing",
      glow: "rgba(225, 29, 72, 0.35)",
      dot: "#e11d48",
    },
    {
      id: "eco-invite",
      href: "/invitations",
      img: "/images/invite-craft.jpg",
      tag: "Digital Services",
      title: "Custom E-Invitations",
      subtitle: "Unlimited Guests · Unique Invitations",
      text: "Create your own customized digital invitation for weddings, birthdays & reunions — and send unique personalized links to unlimited guests.",
      cta: "Create e-invitation",
      glow: "rgba(217, 119, 6, 0.35)",
      dot: "#d97706",
    },
  ],
  howEyebrow: "How It Works",
  howHeading: "Tell us what you need",
  howSubtitle: "Simple, customer-friendly process for physical printing, Tuition Professionals, E-Invitations & Online Ticketing.",
  steps: [
    {
      n: "01",
      t: "Tell Us What You Need",
      d: "Choose from Banners, Stickers, Boards, Labels, PVC Cards, Online Ticketing, or Custom E-Invitations.",
    },
    {
      n: "02",
      t: "Send Your Design or Idea",
      d: "Upload your artwork, customize your E-Invitation online, or let our team help design it for you.",
    },
    {
      n: "03",
      t: "Get Your Quotation",
      d: "We confirm the size, quantity, material, and price — or send your WhatsApp inquiry to 070 143 4949.",
    },
    {
      n: "04",
      t: "Print, Share & Celebrate",
      d: "Collect your finished prints, launch your event ticket page, or share unique E-Invitation links with unlimited guests.",
    },
  ],
  formatsEyebrow: "Our Printing Services",
  formatsHeading: "Everything under one roof",
  formats: [
    { id: "banners", label: "Banner | බැනර්", img: "/temp/banners.svg" },
    { id: "stickers", label: "Sticker Cutting | ස්ටිකර් කටින්", img: "/temp/stickers.svg" },
    { id: "name-boards", label: "Name Boards | නාම පුවරු", img: "/temp/business-cards.svg" },
    { id: "light-boards", label: "Light Boards | ලයිට් බෝඩ්", img: "/temp/banners.svg" },
    { id: "labels", label: "Label | ලේබල්", img: "/temp/stickers.svg" },
    { id: "certificates", label: "Certificate | සහතික පත්‍ර", img: "/temp/booklets.svg" },
    { id: "leaflets", label: "Leaflets | අත් පත්‍රිකා", img: "/temp/booklets.svg" },
    { id: "pvc-cards", label: "PVC Card Printing", img: "/temp/business-cards.svg" },
    { id: "photocopy", label: "Photocopy & Printouts (B&W / Color)", img: "/temp/booklets.svg" },
    { id: "photo-framing", label: "Photo Framing | ඡායාරූප රාමු", img: "/temp/business-cards.svg" },
  ],
  worksEyebrow: "OUR RECENT WORKS",
  worksHeading: "Fresh From Our Print Floor",
  worksSubtitle: "Real banners, sticker cutting, tuition books, light boards, and custom event prints crafted at PRINT X ADS.LK.",
  worksGallery: [
    { id: "w-1", img: "/images/print-craft.jpg", title: "Commercial & Offset Prints", row: 1 },
    { id: "w-2", img: "/images/hero-main.jpg", title: "Banners & Shop Branding", row: 1 },
    { id: "w-3", img: "/images/event-live.jpg", title: "Event Tickets & Passes", row: 1 },
    { id: "w-4", img: "/images/invite-craft.jpg", title: "Luxury Invitations", row: 1 },
    { id: "w-5", img: "/images/hero-main.jpg", title: "Tuition Class Materials", row: 2 },
    { id: "w-6", img: "/images/invite-craft.jpg", title: "Wedding & Party Cards", row: 2 },
    { id: "w-7", img: "/images/print-craft.jpg", title: "Stickers & Product Labels", row: 2 },
    { id: "w-8", img: "/images/event-live.jpg", title: "Concert & Show Branding", row: 2 },
    { id: "w-9", img: "/images/invite-craft.jpg", title: "Certificates & Awards", row: 3 },
    { id: "w-10", img: "/images/print-craft.jpg", title: "Leaflets & Cover Pages", row: 3 },
    { id: "w-11", img: "/images/event-live.jpg", title: "PVC ID & QR Cards", row: 3 },
    { id: "w-12", img: "/images/hero-main.jpg", title: "Name & Light Boards", row: 3 },
  ],
  testimonials: [
    {
      id: "t-1",
      name: "N. Perera · Tuition Academy",
      comment: "All our seminar cover pages, leaflets, and attendance QR passes were delivered on time with sharp print quality.",
      badge: "Tuition Printing",
      imageUrl: "/images/print-craft.jpg",
    },
    {
      id: "t-2",
      name: "D. Jayasinghe · Event Lead",
      comment: "Sold out 1,200 concert tickets without a single duplicate seat. Instant email receipts and WhatsApp confirmation worked smoothly.",
      badge: "Event Ticketing",
      imageUrl: "/images/event-live.jpg",
    },
    {
      id: "t-3",
      name: "K. & S. Silva · Colombo",
      comment: "Our luxury wedding e-invitation looked breathtaking on mobile. Sending personalized WhatsApp links to 300 families took minutes.",
      badge: "E-Invitations",
      imageUrl: "/images/invite-craft.jpg",
    },
    {
      id: "t-4",
      name: "R. Fernando · Brand Store",
      comment: "Banners, die-cut stickers, and PVC staff ID cards came out clean and color-accurate. Best local print partner.",
      badge: "Commercial Print",
      imageUrl: "/images/hero-main.jpg",
    },
  ],
  shop: {
    logoUrl: "",
    brandName: "PRINT X ADS.LK",
    tagline: "Digital Printing, Advertising Solutions, Online Event Ticketing & Personalized E-Invitations — Highly welcoming Tuition Professionals across Sri Lanka.",
    phone: "070 143 4949",
    whatsappNumber: "94701434949",
    email: "hello@printxads.lk",
    address: "Visit our shop · Sri Lanka",
    hours: "Mon – Sat · 9:00 AM – 6:30 PM",
  },
};

const STORAGE_KEY = "printx_home_config_v1";
const UPDATE_EVENT = "printx-home-config-updated";

export function mergeHomeConfig(parsed: Partial<HomeSiteConfig> | null | undefined): HomeSiteConfig {
  if (!parsed || typeof parsed !== "object") return DEFAULT_HOME_CONFIG;
  return {
    ...DEFAULT_HOME_CONFIG,
    ...parsed,
    snowEffectEnabled:
      typeof parsed.snowEffectEnabled === "boolean"
        ? parsed.snowEffectEnabled
        : DEFAULT_HOME_CONFIG.snowEffectEnabled,
    heroSlides: parsed.heroSlides?.length ? parsed.heroSlides : DEFAULT_HOME_CONFIG.heroSlides,
    circularSlides: parsed.circularSlides?.length ? parsed.circularSlides : DEFAULT_HOME_CONFIG.circularSlides,
    ecosystemCards: parsed.ecosystemCards?.length ? parsed.ecosystemCards : DEFAULT_HOME_CONFIG.ecosystemCards,
    steps: parsed.steps?.length ? parsed.steps : DEFAULT_HOME_CONFIG.steps,
    formats: parsed.formats?.length ? parsed.formats : DEFAULT_HOME_CONFIG.formats,
    worksGallery: parsed.worksGallery?.length ? parsed.worksGallery : DEFAULT_HOME_CONFIG.worksGallery,
    testimonials: parsed.testimonials?.length ? parsed.testimonials : DEFAULT_HOME_CONFIG.testimonials,
    shop: { ...DEFAULT_HOME_CONFIG.shop, ...(parsed.shop ?? {}) },
  };
}

export function loadHomeConfig(): HomeSiteConfig {
  if (typeof window === "undefined") return DEFAULT_HOME_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_HOME_CONFIG;
    return mergeHomeConfig(JSON.parse(raw) as Partial<HomeSiteConfig>);
  } catch {
    return DEFAULT_HOME_CONFIG;
  }
}

export function saveHomeConfig(config: HomeSiteConfig): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  window.dispatchEvent(new Event(UPDATE_EVENT));
  void pushRemoteConfig({ homeConfig: config });
}

export function resetHomeConfig(): HomeSiteConfig {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(UPDATE_EVENT));
  }
  return DEFAULT_HOME_CONFIG;
}

export function useHomeConfig(): HomeSiteConfig {
  const serverInitial = useContext(HomeConfigContext);
  const [config, setConfig] = useState<HomeSiteConfig>(() => serverInitial ?? DEFAULT_HOME_CONFIG);

  useEffect(() => {
    if (serverInitial) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serverInitial));
      } catch {
        // ignore storage errors
      }
    } else {
      setConfig(loadHomeConfig());
    }
    const sync = () => setConfig(loadHomeConfig());
    window.addEventListener(UPDATE_EVENT, sync);
    window.addEventListener("storage", sync);

    void fetchRemoteConfig().then((remote) => {
      if (remote?.configured && remote.homeConfig && typeof remote.homeConfig === "object") {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(remote.homeConfig));
        setConfig(loadHomeConfig());
      }
    });

    return () => {
      window.removeEventListener(UPDATE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [serverInitial]);

  return config;
}
