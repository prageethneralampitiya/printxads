"use client";

import { useEffect, useState } from "react";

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
  shop: ShopInfoConfig;
}

export const DEFAULT_HOME_CONFIG: HomeSiteConfig = {
  heroIntervalMs: 2600,
  heroEyebrow: "Print X · Digital & Physical Studio",
  heroSlides: [
    {
      id: "printing",
      tabLabel: "Printing",
      title: "Hassle Less Printing",
      sealLabel: "PRINT",
      category: "Commercial & Digital Print",
      tagline: "Proof-first precision for business & personal print",
      description:
        "Configure dimensions, paper stock, and luxury finishes with instant LKR pricing. Upload artwork and sign off on your digital pre-press proof before production starts.",
      image: "/images/print-craft.jpg",
      primaryCtaLabel: "Explore Print Shop",
      primaryCtaHref: "/print",
      secondaryCtaLabel: "Design Studio",
      secondaryCtaHref: "/studio",
      specs: [
        ["Turnaround", "Same-Day / 48h"],
        ["Proofing", "100% Sign-Off"],
        ["Finish", "Foil · Matte · Spot UV"],
      ],
      radialBg: "radial-gradient(circle at 75% 45%, #5b46f6 0%, #3d2ec9 36%, #141418 74%)",
      orbColor: "rgba(118, 98, 255, 0.30)",
      accentHex: "#7662ff",
    },
    {
      id: "tuition",
      tabLabel: "Tuition",
      title: "Mind Free Tuition",
      sealLabel: "PASS",
      category: "Student Passes & Class Admissions",
      tagline: "Frictionless attendance & student admissions",
      description:
        "Tamper-proof student identity passes with encrypted QR codes. High-speed gate validation (< 0.2s) and instant WhatsApp card delivery for tuition institutes across Sri Lanka.",
      image: "/images/event-live.jpg",
      primaryCtaLabel: "Tuition Solutions",
      primaryCtaHref: "/events",
      secondaryCtaLabel: "Student Cards",
      secondaryCtaHref: "/print",
      specs: [
        ["Gate Speed", "< 0.2s Scan"],
        ["Security", "HMAC Encrypted"],
        ["Delivery", "WhatsApp & Print"],
      ],
      radialBg: "radial-gradient(circle at 75% 45%, #0d9488 0%, #0f766e 36%, #10141a 74%)",
      orbColor: "rgba(45, 212, 191, 0.25)",
      accentHex: "#2dd4bf",
    },
    {
      id: "event",
      tabLabel: "Event",
      title: "Mind Free Event",
      sealLabel: "LIVE",
      category: "Box Office & Live Concert Passes",
      tagline: "Guest checkout ticketing with zero account friction",
      description:
        "Buy tickets in seconds without creating an account or downloading an app. Secure QR passes delivered directly to your phone with instant gate admission.",
      image: "/images/hero-main.jpg",
      primaryCtaLabel: "Find Live Events",
      primaryCtaHref: "/events",
      secondaryCtaLabel: "Host Your Event",
      secondaryCtaHref: "/contact",
      specs: [
        ["Checkout", "Guest (No Account)"],
        ["Pass Format", "Verified QR"],
        ["Settlement", "Transparent LKR"],
      ],
      radialBg: "radial-gradient(circle at 75% 45%, #e11d48 0%, #9f1239 36%, #161116 74%)",
      orbColor: "rgba(251, 113, 133, 0.26)",
      accentHex: "#fb7185",
    },
    {
      id: "advertising",
      tabLabel: "Advertising",
      title: "PRINT X Advertising",
      sealLabel: "STUDIO",
      category: "Creative Agency & Digital Invitations",
      tagline: "Sri Lanka's unified creative & production house",
      description:
        "From bespoke animated wedding invitation suites to high-impact physical billboards and commercial print campaigns — built to studio standard in Colombo.",
      image: "/images/invite-craft.jpg",
      primaryCtaLabel: "Open Studio",
      primaryCtaHref: "/studio",
      secondaryCtaLabel: "Wedding Invitations",
      secondaryCtaHref: "/invitations",
      specs: [
        ["Studio", "Colombo, Sri Lanka"],
        ["Standards", "300 DPI CMYK"],
        ["Coverage", "Islandwide Delivery"],
      ],
      radialBg: "radial-gradient(circle at 75% 45%, #d97706 0%, #b45309 36%, #171411 74%)",
      orbColor: "rgba(251, 191, 36, 0.24)",
      accentHex: "#fbbf24",
    },
  ],
  circularSlides: [
    {
      id: "c-printing",
      title: "Hassle Less Printing",
      subtitle: "Precision Commercial & Digital Print Shop",
      alt: "Commercial print craftsmanship in circular frame",
      image: "/images/print-craft.jpg",
      radialBg: "radial-gradient(circle at 72% 50%, #5b46f6 0%, #3d2ec9 38%, #161618 72%)",
      curvedOverlay: "rgba(118, 98, 255, 0.35)",
      arrowBg: "#4f3df5",
      activeColor: "#5b46f6",
    },
    {
      id: "c-tuition",
      title: "Mind Free Tuition",
      subtitle: "Student Passes & Class Admissions",
      alt: "Student passes and admissions in circular frame",
      image: "/images/event-live.jpg",
      radialBg: "radial-gradient(circle at 72% 50%, #0d9488 0%, #0f766e 38%, #0f172a 72%)",
      curvedOverlay: "rgba(45, 212, 191, 0.32)",
      arrowBg: "#0f766e",
      activeColor: "#0d9488",
    },
    {
      id: "c-event",
      title: "Mind Free Event",
      subtitle: "Concerts, Festivals & Stage Shows",
      alt: "Live concerts and festivals in circular frame",
      image: "/images/hero-main.jpg",
      radialBg: "radial-gradient(circle at 72% 50%, #e11d48 0%, #9f1239 38%, #181119 72%)",
      curvedOverlay: "rgba(251, 113, 133, 0.35)",
      arrowBg: "#be123c",
      activeColor: "#e11d48",
    },
    {
      id: "c-advertising",
      title: "PRINT X Advertising",
      subtitle: "Creative Agency & Animated Invitations",
      alt: "Print X creative studio and invitations in circular frame",
      image: "/images/invite-craft.jpg",
      radialBg: "radial-gradient(circle at 72% 50%, #d97706 0%, #b45309 38%, #1c1917 72%)",
      curvedOverlay: "rgba(251, 191, 36, 0.32)",
      arrowBg: "#b45309",
      activeColor: "#d97706",
    },
  ],
  ecosystemEyebrow: "The Ecosystem",
  ecosystemHeading: "One unified creative studio",
  ecosystemCards: [
    {
      id: "eco-print",
      href: "/print",
      img: "/images/print-craft.jpg",
      tag: "Commercial Print",
      title: "Hassle Less Printing",
      subtitle: "High-Volume Commercial & Digital Shop",
      text: "Configure sizes, paper weights, foil stamping, and spot UV with live LKR pricing. Approve your digital pre-press proof before printing begins.",
      cta: "Browse print products",
      glow: "rgba(91, 70, 246, 0.35)",
      dot: "#5b46f6",
    },
    {
      id: "eco-tuition",
      href: "/events",
      img: "/images/event-live.jpg",
      tag: "Tuition Suite",
      title: "Mind Free Tuition",
      subtitle: "Student Passes & Class Admissions",
      text: "Effortless admission management for tuition masters and institutes. Fast attendance scanning, recurring passes, and zero ticket scalping.",
      cta: "Explore tuition passes",
      glow: "rgba(13, 148, 136, 0.35)",
      dot: "#0d9488",
    },
    {
      id: "eco-event",
      href: "/events",
      img: "/images/hero-main.jpg",
      tag: "Box Office",
      title: "Mind Free Event",
      subtitle: "Concerts, Festivals & Conferences",
      text: "Buy tickets as a guest with no password or app download required. Instant HMAC-signed QR passes delivered straight via WhatsApp and email.",
      cta: "Find live events",
      glow: "rgba(225, 29, 72, 0.35)",
      dot: "#e11d48",
    },
    {
      id: "eco-invite",
      href: "/invitations",
      img: "/images/invite-craft.jpg",
      tag: "Digital Suite",
      title: "PRINT X Advertising",
      subtitle: "Animated Invitations & Brand Media",
      text: "Personally addressed, mobile-first invitation suites with live countdowns, Google Maps navigation, gift registries, and instant RSVP tracking.",
      cta: "Explore invitations",
      glow: "rgba(217, 119, 6, 0.35)",
      dot: "#d97706",
    },
  ],
  howEyebrow: "Workflow",
  howHeading: "How it works",
  howSubtitle: "Clear steps, live status, and zero guesswork from checkout to delivery.",
  steps: [
    {
      n: "01",
      t: "Choose Your Service",
      d: "Select commercial print specs, find concert tickets, or explore student admission passes.",
    },
    {
      n: "02",
      t: "Configure in Studio",
      d: "Calculate exact LKR prices instantly with paper stocks, quantities, or event tier selections.",
    },
    {
      n: "03",
      t: "Proof & Approve",
      d: "Inspect your print layout or confirm guest details with zero guesswork before payment.",
    },
    {
      n: "04",
      t: "Receive & Scan",
      d: "Collect your factory-fresh prints or flash your phone at the gate for instant 0.2s check-in.",
    },
  ],
  formatsEyebrow: "Formats",
  formatsHeading: "Print & pass formats",
  formats: [
    { id: "booklets", label: "Booklets", img: "/temp/booklets.svg" },
    { id: "banners", label: "Banners", img: "/temp/banners.svg" },
    { id: "business-cards", label: "Business cards", img: "/temp/business-cards.svg" },
    { id: "stickers", label: "Stickers", img: "/temp/stickers.svg" },
  ],
  shop: {
    logoUrl: "",
    brandName: "PRINT X",
    tagline: "Event ticketing, commercial print studio, and animated invitations — one reliable platform, built in Sri Lanka.",
    phone: "+94 77 123 4567",
    whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "94000000000",
    email: "hello@printxads.lk",
    address: "No. 42, Galle Road, Colombo 03, Sri Lanka",
    hours: "Mon – Sat · 9:00 AM – 6:30 PM",
  },
};

const STORAGE_KEY = "printx_home_config_v1";
const UPDATE_EVENT = "printx-home-config-updated";

export function loadHomeConfig(): HomeSiteConfig {
  if (typeof window === "undefined") return DEFAULT_HOME_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_HOME_CONFIG;
    const parsed = JSON.parse(raw) as Partial<HomeSiteConfig>;
    return {
      ...DEFAULT_HOME_CONFIG,
      ...parsed,
      heroSlides: parsed.heroSlides?.length ? parsed.heroSlides : DEFAULT_HOME_CONFIG.heroSlides,
      circularSlides: parsed.circularSlides?.length ? parsed.circularSlides : DEFAULT_HOME_CONFIG.circularSlides,
      ecosystemCards: parsed.ecosystemCards?.length ? parsed.ecosystemCards : DEFAULT_HOME_CONFIG.ecosystemCards,
      steps: parsed.steps?.length ? parsed.steps : DEFAULT_HOME_CONFIG.steps,
      formats: parsed.formats?.length ? parsed.formats : DEFAULT_HOME_CONFIG.formats,
      shop: { ...DEFAULT_HOME_CONFIG.shop, ...(parsed.shop ?? {}) },
    };
  } catch {
    return DEFAULT_HOME_CONFIG;
  }
}

export function saveHomeConfig(config: HomeSiteConfig): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  window.dispatchEvent(new Event(UPDATE_EVENT));
}

export function resetHomeConfig(): HomeSiteConfig {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(UPDATE_EVENT));
  }
  return DEFAULT_HOME_CONFIG;
}

export function useHomeConfig(): HomeSiteConfig {
  const [config, setConfig] = useState<HomeSiteConfig>(DEFAULT_HOME_CONFIG);

  useEffect(() => {
    setConfig(loadHomeConfig());
    const sync = () => setConfig(loadHomeConfig());
    window.addEventListener(UPDATE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(UPDATE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return config;
}
