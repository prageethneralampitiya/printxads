"use client";

import { useEffect, useState } from "react";

export type Lang = "en" | "si" | "ta";

const LANG_KEY = "printx_lang_v1";
const LANG_EVENT = "printx-lang-updated";

export function getSavedLang(): Lang {
  if (typeof window === "undefined") return "en";
  const raw = window.localStorage.getItem(LANG_KEY);
  return raw === "si" || raw === "ta" ? raw : "en";
}

export function setAppLang(lang: Lang): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LANG_KEY, lang);
  window.dispatchEvent(new Event(LANG_EVENT));
}

export function useLang(): [Lang, (lang: Lang) => void] {
  // Main language is always English by default
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    setLangState(getSavedLang());
    const sync = () => setLangState(getSavedLang());
    window.addEventListener(LANG_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(LANG_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return [lang, setAppLang];
}

export interface SiteCopy {
  nav: {
    home: string;
    print: string;
    events: string;
    invitations: string;
    track: string;
    contact: string;
    cart: string;
    signIn: string;
    account: string;
  };
  hero: {
    eyebrow: string;
    liveMobileInvite: string;
    personalLinkRsvp: string;
    slides: Record<
      string,
      {
        tabLabel: string;
        title: string;
        category: string;
        tagline: string;
        description: string;
        primaryCta: string;
        secondaryCta: string;
        specs: [string, string][];
      }
    >;
  };
  sections: {
    ecosystemEyebrow: string;
    ecosystemHeading: string;
    swipeHint: string;
    ecosystemCards: Record<
      string,
      { tag: string; title: string; subtitle: string; text: string; cta: string }
    >;
    howEyebrow: string;
    howHeading: string;
    howSubtitle: string;
    steps: Record<string, { t: string; d: string }>;
    formatsEyebrow: string;
    formatsHeading: string;
    exploreAllProducts: string;
    formats: Record<string, string>;
    worksEyebrow: string;
    worksHeading: string;
    worksSubtitle: string;
    worksTitles: Record<string, string>;
    dragHint: string;
    close: string;
  };
  circular: {
    viewServices: string;
    supportWork: string;
    slides: Record<string, { title: string; subtitle: string }>;
  };
  printShop: {
    eyebrow: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allCategories: string;
    configure: string;
    from: string;
    min: string;
    customQuotePrompt: string;
    requestCustomQuote: string;
    sizeVariation: string;
    colorVariation: string;
    material: string;
    finish: string;
    quantity: string;
    liveEstimate: string;
    unitPrice: string;
    subtotal: string;
    totalEst: string;
    addToCart: string;
    orderWhatsapp: string;
    products: Record<string, { name: string; summary: string }>;
  };
  pages: {
    events: { eyebrow: string; title: string; subtitle: string };
    invitations: { eyebrow: string; title: string; subtitle: string };
    contact: { eyebrow: string; title: string; subtitle: string };
    track: { eyebrow: string; title: string; subtitle: string };
  };
  footer: {
    platform: string;
    contact: string;
    designStudio: string;
    adminDashboard: string;
    sendMessage: string;
    tagline: string;
    rights: string;
    priceNote: string;
  };
}

export const UI_COPY: Record<Lang, SiteCopy> = {
  en: {
    nav: {
      home: "Home",
      print: "Print Shop",
      events: "Events",
      invitations: "Invitations",
      track: "Track Order",
      contact: "Contact",
      cart: "Cart",
      signIn: "Sign In",
      account: "Account",
    },
    hero: {
      eyebrow: "",
      liveMobileInvite: "Live Mobile Invite",
      personalLinkRsvp: "Personal Link · RSVP",
      slides: {},
    },
    sections: {
      ecosystemEyebrow: "",
      ecosystemHeading: "",
      swipeHint: "Swipe horizontally to view all services →",
      ecosystemCards: {},
      howEyebrow: "",
      howHeading: "",
      howSubtitle: "",
      steps: {},
      formatsEyebrow: "",
      formatsHeading: "",
      exploreAllProducts: "Explore all products →",
      formats: {},
      worksEyebrow: "",
      worksHeading: "",
      worksSubtitle: "",
      worksTitles: {},
      dragHint: "Drag or swipe any row ↔",
      close: "Close ✕",
    },
    circular: {
      viewServices: "View Services",
      supportWork: "Support Our Work",
      slides: {},
    },
    printShop: {
      eyebrow: "Print shop",
      title: "Print products",
      subtitle: "Choose a product to configure size, material and finish, add to cart, and see a live LKR estimate.",
      searchPlaceholder: "Search print products...",
      allCategories: "All",
      configure: "Configure →",
      from: "From",
      min: "min",
      customQuotePrompt: "Need something unusual, custom die-cut, or a large bulk run? Request a staff quotation.",
      requestCustomQuote: "Request Custom Quote →",
      sizeVariation: "Size Variation",
      colorVariation: "Color Variation",
      material: "Material",
      finish: "Finish",
      quantity: "Quantity",
      liveEstimate: "Live Estimate",
      unitPrice: "Unit price",
      subtotal: "Subtotal",
      totalEst: "Total (est.)",
      addToCart: "+ Add Configured Job to Cart",
      orderWhatsapp: "Send Details & Order on WhatsApp →",
      products: {},
    },
    pages: {
      events: {
        eyebrow: "Event tickets",
        title: "Upcoming events",
        subtitle: "Buy tickets as a guest — no account required. Tickets arrive by email and WhatsApp with a QR code.",
      },
      invitations: {
        eyebrow: "Digital E-Invitations",
        title: "Design your wedding or party e-invitation",
        subtitle: "Pick a Sri Lankan wedding or party template, customize names, times, photos, and RSVP live for free, and share personal links via WhatsApp.",
      },
      contact: {
        eyebrow: "Contact",
        title: "Talk to Print X",
        subtitle: "Quotes, bulk jobs, invitations or event questions.",
      },
      track: {
        eyebrow: "Order Tracking",
        title: "Track your print or ticket order",
        subtitle: "Enter your order reference to check live status and proof updates.",
      },
    },
    footer: {
      platform: "Platform",
      contact: "Contact",
      designStudio: "Design studio",
      adminDashboard: "Admin dashboard",
      sendMessage: "Send a message",
      tagline: "",
      rights: "All rights reserved.",
      priceNote: "Prices in LKR. Online prices are estimates until confirmed.",
    },
  },
  si: {
    nav: {
      home: "මුල් පිටුව",
      print: "මුද්‍රණ සේවා",
      events: "උත්සව ටිකට්",
      invitations: "ආරාධනා පත්‍ර",
      track: "ඇණවුම් පරීක්ෂාව",
      contact: "අමතන්න",
      cart: "කරත්තය",
      signIn: "පිවිසෙන්න",
      account: "ගිණුම",
    },
    hero: {
      eyebrow: "PRINT X ADS.LK · නිර්මාණශීලී මුද්‍රණ සහ ඩිජිටල් විසඳුම්",
      liveMobileInvite: "සජීවී ජංගම ආරාධනා",
      personalLinkRsvp: "වෙනම සබැඳිය · RSVP",
      slides: {
        printing: {
          tabLabel: "මුද්‍රණ",
          title: "ඔබේ අදහස්. අපේ මුද්‍රණ.",
          category: "වාණිජ සහ ඩිජිටල් මුද්‍රණ සේවා",
          tagline: "බැනර්, ස්ටිකර් කටින්, නාම පුවරු, ලේබල්, සහතික සහ ඡායාරූප රාමු",
          description:
            "ව්‍යාපාර, උපකාරක පන්ති සහ විශේෂ අවස්ථා සඳහා උසස් තත්ත්වයේ බැනර්, ස්ටිකර්, නාම පුවරු, අත් පත්‍රිකා සහ PVC කාඩ්පත් මුද්‍රණය.",
          primaryCta: "සේවා බලන්න",
          secondaryCta: "WhatsApp හරහා අමතන්න",
          specs: [
            ["සේවා", "මුද්‍රණ විසඳුම් 10+"],
            ["වෘත්තිකයන් සඳහා", "උපකාරක පන්ති සහ ව්‍යාපාර"],
            ["සහාය", "සෘජු WhatsApp ඇණවුම්"],
          ],
        },
        tuition: {
          tabLabel: "උපකාරක පන්ති",
          title: "උපකාරක පන්ති සඳහා විශේෂ සේවා",
          category: "සිසු හැඳුනුම්පත් සහ පන්ති මුද්‍රණ",
          tagline: "අත් පත්‍රිකා, කවර පිටු, පන්ති කාඩ්පත්, බැනර් සහ සහතික පත්‍ර",
          description:
            "ලංකාව පුරා උපකාරක පන්ති ගුරුවරුන් සහ ආයතන සඳහා විශේෂ වට්ටම් සහිතව වේගවත් හා උසස් තත්ත්වයේ මුද්‍රණ සේවා.",
          primaryCta: "උපකාරක පන්ති මිල ගණන්",
          secondaryCta: "අමතන්න",
          specs: [
            ["උපකාරක පන්ති", "ප්‍රමුඛතා සහය"],
            ["හැඳුනුම්පත්", "විශේෂිත PVC කාඩ්පත්"],
            ["අත් පත්‍රිකා", "තොග පන්ති මුද්‍රණ"],
          ],
        },
        event: {
          tabLabel: "ටිකට්පත්",
          title: "ඔන්ලයින් උත්සව ටිකට් වෙන්කිරීම",
          category: "සංගීත සංදර්ශන · හමුවීම් · ප්‍රසංග",
          tagline: "අද්විතීය QR අංක සමඟ වේගවත් ඔන්ලයින් ටිකට්පත්",
          description:
            "සංගීත ප්‍රසංග, සුහද හමු සහ විවිධ උත්සව සඳහා පහසුවෙන් ඔන්ලයින් ටිකට්පත් වෙන්කරවා ගැනීමේ සහ QR පරීක්ෂා කිරීමේ පහසුකම.",
          primaryCta: "ටිකට් වෙන්කරන්න",
          secondaryCta: "WhatsApp අමතන්න",
          specs: [
            ["උත්සව", "සංගීත සහ හමුවීම්"],
            ["ටිකට්පත්", "අද්විතීය QR අංක"],
            ["වෙන්කිරීම", "වේගවත් ඔන්ලයින් ගෙවීම්"],
          ],
        },
        advertising: {
          tabLabel: "E-ආරාධනා",
          title: "විශේෂිත E-ආරාධනා පත්‍ර",
          category: "එක් උත්සවයක් · අසීමිත ආරාධිතයන් · වෙනම සබැඳි",
          tagline: "විවාහ මංගල්‍ය, උපන්දින සහ උත්සව සඳහා ඩිජිටල් ආරාධනා",
          description:
            "සෑම ආරාධිතයෙකුටම වෙන වෙනම අද්විතීය සබැඳියක් සමඟ ඡායාරූප, කාලසටහන් සහ සජීවී RSVP ඇතුළත් සුඛෝපභෝගී E-ආරාධනා පත්‍ර.",
          primaryCta: "E-ආරාධනාවක් සාදන්න",
          secondaryCta: "නිර්මාණ බලන්න",
          specs: [
            ["ආරාධිතයන්", "අසීමිත සහ අද්විතීය"],
            ["නිර්මාණ", "ඡායාරූප සහ වර්ණ"],
            ["RSVP", "සජීවී පැමිණීමේ වාර්තා"],
          ],
        },
      },
    },
    sections: {
      ecosystemEyebrow: "PRINT X ADS.LK · සේවා සහ ඩිජිටල් විසඳුම්",
      ecosystemHeading: "මුද්‍රණයට එහා ගිය නිර්මාණශීලී අත්දැකීමක්.",
      swipeHint: "සියලු සේවා බැලීමට හරහට ස්වයිප් කරන්න →",
      ecosystemCards: {
        "eco-print": {
          tag: "ව්‍යාපාරික මුද්‍රණ",
          title: "ව්‍යාපාරික මුද්‍රණ සහ සන්නාමකරණය",
          subtitle: "බැනර් · ස්ටිකර් · නාම පුවරු · ලේබල්",
          text: "ඔබේ ව්‍යාපාරය කැපී පෙනෙන ලෙස නිර්මාණය කරන බැනර්, ස්ටිකර් කටින්, නාම පුවරු, ආලෝක පුවරු, ලේබල්, ව්‍යාපාරික කාඩ්පත් සහ ඡායාරූප රාමු.",
          cta: "මුද්‍රණ සේවා බලන්න",
        },
        "eco-tuition": {
          tag: "උපකාරක පන්ති සඳහා",
          title: "උපකාරක පන්ති සහ අධ්‍යාපන මුද්‍රණ",
          subtitle: "පන්ති කාඩ්පත් · අත් පත්‍රිකා · කවර පිටු",
          text: "ලංකාව පුරා උපකාරක පන්ති ගුරුවරුන් සහ ආයතන සඳහා සිසු හැඳුනුම්පත්, අත් පත්‍රිකා, කවර පිටු, සහතික පත්‍ර සහ ප්‍රචාරණ බැනර්.",
          cta: "උපකාරක පන්ති මිල ගණන්",
        },
        "eco-event": {
          tag: "උත්සව සහ ටිකට්පත්",
          title: "ඔන්ලයින් උත්සව ටිකට්පත්",
          subtitle: "සංගීත ප්‍රසංග · සුහද හමු · උත්සව",
          text: "අද්විතීය QR ටිකට්පත්, ඉක්මන් ඔන්ලයින් වෙන්කිරීම්, දොරටු පරීක්ෂාව සහ WhatsApp හරහා ටිකට්පත් යැවීම.",
          cta: "ටිකට් සේවා බලන්න",
        },
        "eco-invite": {
          tag: "ඩිජිටල් E-ආරාධනා",
          title: "විවාහ සහ උත්සව E-ආරාධනා",
          subtitle: "එක් උත්සවයක් · අසීමිත ආරාධිතයන්",
          text: "සෑම ආරාධිතයෙකුටම වෙනම නම සහ සබැඳියක් සමඟ ඡායාරූප, ස්ථාන සිතියම් සහ RSVP ඇතුළත් සුඛෝපභෝගී E-ආරාධනා.",
          cta: "E-ආරාධනාවක් සාදන්න",
        },
        "eco-1796407952083": {
          tag: "ඔබේ මතකයන් සැබෑ කරගන්න",
          title: "නිර්මාණශීලී මුද්‍රණ සහ පුද්ගලික තෑගි",
          subtitle: "ඡායාරූප රාමු · ලැමිනේටින් · PVC මුද්‍රණ",
          text: "ඡායාරූප මුද්‍රණය සහ විශාල කිරීම, විශේෂිත ඡායාරූප රාමු, ෆ්ලෙක්ස් බැනර්, පෝස්ටර්, සහතික පත්‍ර, ලැමිනේටින්, වර්ණ සහ කළු-සුදු ඡායා පිටපත්, PVC මුද්‍රණ සහ පුද්ගලික තෑගි.",
          cta: "තෑගි සහ මුද්‍රණ බලන්න",
        },
      },
      howEyebrow: "ක්‍රියා කරන ආකාරය",
      howHeading: "සරල පියවර කිහිපයකින් මුද්‍රණය, ටිකට් හෝ ආරාධනා",
      howSubtitle: "ඉක්මන් WhatsApp ඇණවුම්, සජීවී මිල ගණන් සහ උසස් නිමාව.",
      steps: {
        "01": { t: "සේවාව තෝරා මිල ගණන් බලන්න", d: "බැනර්, ස්ටිකර්, නාම පුවරු, PVC කාඩ්පත්, උත්සව ටිකට් හෝ E-ආරාධනා තෝරා LKR මිල බලන්න." },
        "02": { t: "නිර්මාණය එවන්න හෝ සාදන්න", d: "ඔබේ නිර්මාණය උඩුගත කරන්න, E-ආරාධනා ස්ටුඩියෝව භාවිතා කරන්න, නැතහොත් WhatsApp එවන්න." },
        "03": { t: "පරීක්ෂා කර අනුමත කරන්න", d: "මුද්‍රණයට පෙර ඔබේ පරීක්ෂණ පිටපත අනුමත කරන්න, නැතහොත් ආරාධනාව සජීවීව බලන්න." },
        "04": { t: "වේගවත් බෙදාහැරීම හෝ QR භාවිතය", d: "ඔබේ මුද්‍රණ නිමැවුම් ලබාගන්න, QR ටිකට් නිකුත් කරන්න, නැතහොත් WhatsApp හරහා ආරාධනා යවන්න." },
      },
      formatsEyebrow: "සියලුම මුද්‍රණ සේවා",
      formatsHeading: "අපගේ මුද්‍රණ සහ ප්‍රචාරණ සේවා",
      exploreAllProducts: "සියලු නිෂ්පාදන බලන්න →",
      formats: {
        banners: "බැනර් (Banner)",
        stickers: "ස්ටිකර් කටින් (Sticker Cutting)",
        "name-boards": "නාම පුවරු (Name Boards)",
        "light-boards": "ආලෝක පුවරු (Light Boards)",
        labels: "ලේබල් (Labels)",
        certificates: "සහතික පත්‍ර (Certificates)",
        leaflets: "අත් පත්‍රිකා (Leaflets)",
        "pvc-cards": "PVC කාඩ්පත් මුද්‍රණය",
        photocopy: "ඡායා පිටපත් සහ මුද්‍රණ (B&W / Color)",
        framing: "ඡායාරූප රාමු කිරීම (Photo Framing)",
      },
      worksEyebrow: "අපගේ මෑත කාලීන නිර්මාණ",
      worksHeading: "අපගේ මුද්‍රණාගාරයෙන් නැවුම් නිමැවුම්",
      worksSubtitle: "PRINT X ADS.LK හි නිර්මාණය කළ බැනර්, ස්ටිකර්, උපකාරක පන්ති පොත් සහ ආලෝක පුවරු.",
      worksTitles: {
        "w-1": "වාණිජ සහ ඕෆ්සෙට් මුද්‍රණ",
        "w-2": "බැනර් සහ ව්‍යාපාර සන්නාමකරණය",
        "w-3": "උත්සව ටිකට්පත් සහ අවසරපත්",
        "w-4": "සුඛෝපභෝගී ආරාධනා පත්‍ර",
        "w-5": "උපකාරක පන්ති අධ්‍යාපන මුද්‍රණ",
        "w-6": "විවාහ සහ උත්සව කාඩ්පත්",
        "w-7": "ස්ටිකර් සහ නිෂ්පාදන ලේබල්",
        "w-8": "ප්‍රසංග සහ උත්සව ප්‍රචාරණය",
        "w-9": "සහතික පත්‍ර සහ සම්මාන",
        "w-10": "අත් පත්‍රිකා සහ කවර පිටු",
        "w-11": "PVC හැඳුනුම්පත් සහ QR කාඩ්පත්",
        "w-12": "නාම පුවරු සහ ආලෝක පුවරු",
      },
      dragHint: "ඕනෑම පේළියක් ඇදගෙන යන්න ↔",
      close: "වසන්න ✕",
    },
    circular: {
      viewServices: "සේවා බලන්න",
      supportWork: "අපට සහය වන්න",
      slides: {
        "c-printing": {
          title: "PRINT X ADS.LK",
          subtitle: "බැනර් · ස්ටිකර් · නාම පුවරු · ලේබල් · PVC සහ රාමු කිරීම",
        },
        "c-tuition": {
          title: "උපකාරක පන්ති වෘත්තිකයන්",
          subtitle: "උපකාරක පන්ති ගුරුවරුන් සහ ආයතන සාදරයෙන් පිළිගනිමු",
        },
        "c-event": {
          title: "ඔන්ලයින් ටිකට් වෙන්කිරීම",
          subtitle: "සංගීත ප්‍රසංග, සුහද හමු සහ උත්සව",
        },
        "c-advertising": {
          title: "විශේෂිත E-ආරාධනා",
          subtitle: "එක් උත්සවයක් · අසීමිත ආරාධිතයන් · අද්විතීය ආරාධනා",
        },
      },
    },
    printShop: {
      eyebrow: "මුද්‍රණ සාප්පුව",
      title: "මුද්‍රණ නිෂ්පාදන",
      subtitle: "ප්‍රමාණය, වර්ණය, අමුද්‍රව්‍ය සහ නිමාව තෝරා සජීවී LKR මිල බලා ඇණවුම් කරන්න.",
      searchPlaceholder: "මුද්‍රණ නිෂ්පාදන සොයන්න...",
      allCategories: "සියල්ල",
      configure: "තෝරාගන්න →",
      from: "සිට",
      min: "අවම",
      customQuotePrompt: "විශේෂ ප්‍රමාණයක් හෝ විශාල තොග ඇණවුමක් අවශ්‍යද? මිල ගණන් විමසන්න.",
      requestCustomQuote: "මිල ගණන් විමසන්න →",
      sizeVariation: "ප්‍රමාණය (Size)",
      colorVariation: "වර්ණය (Color)",
      material: "අමුද්‍රව්‍යය",
      finish: "නිමාව",
      quantity: "ප්‍රමාණය (Quantity)",
      liveEstimate: "සජීවී මිල ඇස්තමේන්තුව",
      unitPrice: "ඒකක මිල",
      subtotal: "උප එකතුව",
      totalEst: "මුළු මිල (ආසන්න)",
      addToCart: "+ කරත්තයට එක් කරන්න",
      orderWhatsapp: "WhatsApp හරහා ඇණවුම් කරන්න →",
      products: {
        coverpage: {
          name: "කවර පිටු මුද්‍රණය (Cover Page Printing)",
          summary: "උසස් තත්ත්වයේ කවර පිටු, උපකාරක පන්ති පොත් සහ පොත් කවර මුද්‍රණය.",
        },
        flyers: {
          name: "අත් පත්‍රිකා (Leaflets & Flyers)",
          summary: "ව්‍යාපාර ප්‍රචාරණ, උත්සව සහ උපකාරක පන්ති සඳහා උසස් තත්ත්වයේ අත් පත්‍රිකා.",
        },
        posters: {
          name: "පෝස්ටර් (Posters)",
          summary: "උත්සව, ප්‍රචාරණ සහ ප්‍රදර්ශන පෝස්ටර් මුද්‍රණය.",
        },
        banners: {
          name: "බැනර් මුද්‍රණය (Banner Printing)",
          summary: "ව්‍යාපාර ප්‍රචාරණ, උත්සව සහ විවෘත කිරීම් සඳහා උසස් තත්ත්වයේ බැනර්.",
        },
        stickers: {
          name: "ස්ටිකර් කටින් සහ ලේබල් (Stickers & Labels)",
          summary: "බෝතල්, භාජන, වාහන සහ ව්‍යාපාර සන්නාම සඳහා නිවැරදි ස්ටිකර් කටින් සහ ලේබල්.",
        },
        booklets: {
          name: "පොත් සහ සටහන් (Booklets & Notes)",
          summary: "උපකාරක පන්ති සටහන්, නාමාවලි සහ පොත් මුද්‍රණය.",
        },
        "business-cards": {
          name: "ව්‍යාපාරික කාඩ්පත් (Business Cards)",
          summary: "උසස් තත්ත්වයේ කඩදාසි සහ නිමාවෙන් යුත් ව්‍යාපාරික කාඩ්පත්.",
        },
        "name-boards": {
          name: "නාම පුවරු (Name Boards)",
          summary: "ව්‍යාපාර, කාර්යාල සහ ආයතන සඳහා විශේෂිත නාම පුවරු.",
        },
        "light-boards": {
          name: "ආලෝක පුවරු (Light Boards)",
          summary: "දිවා රෑ දෙකෙහිම දීප්තිමත් LED ආලෝක පුවරු.",
        },
        certificates: {
          name: "සහතික පත්‍ර (Certificates)",
          summary: "පාසල්, උපකාරක පන්ති සහ උත්සව සඳහා අලංකාර සහතික පත්‍ර.",
        },
        "pvc-cards": {
          name: "PVC කාඩ්පත් මුද්‍රණය",
          summary: "සාමාජික කාඩ්පත්, කාර්ය මණ්ඩල සහ සිසු හැඳුනුම්පත්.",
        },
        "photocopy-printouts": {
          name: "ඡායා පිටපත් සහ මුද්‍රණ (B&W / Color)",
          summary: "වේගවත් කළු-සුදු සහ වර්ණ ලේඛන මුද්‍රණය.",
        },
        "photo-framing": {
          name: "ඡායාරූප රාමු කිරීම (Photo Framing)",
          summary: "විවාහ, උත්සව සහ විශේෂ ඡායාරූප සඳහා අලංකාර රාමු.",
        },
      },
    },
    pages: {
      events: {
        eyebrow: "උත්සව ටිකට්පත්",
        title: "ඉදිරි උත්සව",
        subtitle: "ගිණුමක් නොමැතිව පහසුවෙන් ටිකට් වෙන්කරන්න. QR ටිකට්පත් ඊමේල් සහ WhatsApp මගින් ලැබේ.",
      },
      invitations: {
        eyebrow: "ඩිජිටල් E-ආරාධනා",
        title: "ඔබේ විවාහ හෝ උත්සව E-ආරාධනාව නිර්මාණය කරන්න",
        subtitle: "නම්, වේලාවන්, ඡායාරූප සහ සජීවී RSVP සකසා WhatsApp හරහා ආරාධිතයන්ට වෙනම සබැඳි යවන්න.",
      },
      contact: {
        eyebrow: "අමතන්න",
        title: "Print X අමතන්න",
        subtitle: "මිල ගණන්, තොග මුද්‍රණ, E-ආරාධනා හෝ උත්සව විමසීම් සඳහා.",
      },
      track: {
        eyebrow: "ඇණවුම් පරීක්ෂාව",
        title: "ඔබේ ඇණවුම පරීක්ෂා කරන්න",
        subtitle: "ඔබේ ඇණවුම් අංකය ඇතුළත් කර සජීවී තත්ත්වය බලන්න.",
      },
    },
    footer: {
      platform: "සේවා",
      contact: "සම්බන්ධ වන්න",
      designStudio: "නිර්මාණ ස්ටුඩියෝව",
      adminDashboard: "පාලක පුවරුව",
      sendMessage: "පණිවිඩයක් යවන්න",
      tagline: "ශ්‍රී ලංකාව පුරා උසස් තත්ත්වයේ ඩිජිටල් මුද්‍රණ, උත්සව ටිකට් සහ E-ආරාධනා සේවා — උපකාරක පන්ති ගුරුවරුන් සාදරයෙන් පිළිගනිමු.",
      rights: "සියලුම හිමිකම් ඇවිරිණි.",
      priceNote: "මිල ගණන් LKR වලින්. අන්තර්ජාල මිල ගණන් අවසන් තහවුරු කිරීම දක්වා ඇස්තමේන්තු වේ.",
    },
  },
  ta: {
    nav: {
      home: "முகப்பு",
      print: "அச்சு சேவைகள்",
      events: "நிகழ்வுகள்",
      invitations: "அழைப்பிதழ்கள்",
      track: "ஆர்டர் நிலை",
      contact: "தொடர்புக்கு",
      cart: "கூடை",
      signIn: "உள்நுழைக",
      account: "கணக்கு",
    },
    hero: {
      eyebrow: "PRINT X ADS.LK · படைப்பாற்றல் அச்சு & டிஜிட்டல் தீர்வுகள்",
      liveMobileInvite: "நேரடி மொபைல் அழைப்பிதழ்",
      personalLinkRsvp: "தனிப்பட்ட லிங்க் · RSVP",
      slides: {
        printing: {
          tabLabel: "அச்சகம்",
          title: "உங்கள் எண்ணங்கள். எங்கள் அச்சு.",
          category: "வணிக மற்றும் டிஜிட்டல் அச்சு சேவை",
          tagline: "பேனர்கள், ஸ்டிக்கர் கட்டிங், பெயர் பலகைகள், லேபிள்கள், சான்றிதழ்கள் & புகைப்பட பிரேமிங்",
          description:
            "சிறு வணிகங்கள், கல்வி வகுப்புகள் மற்றும் சிறப்பு நிகழ்வுகளுக்கான உயர்தர பேனர்கள், ஸ்டிக்கர்கள், பெயர் பலகைகள் மற்றும் PVC அட்டைகள்.",
          primaryCta: "சேவைகளைப் பார்க்க",
          secondaryCta: "WhatsApp மூலம் தொடர்புகொள்ள",
          specs: [
            ["சேவைகள்", "10+ அச்சு தீர்வுகள்"],
            ["வல்லுநர்களுக்கு", "டியூஷன் & வணிகம்"],
            ["ஆதரவு", "நேரடி WhatsApp ஆர்டர்"],
          ],
        },
        tuition: {
          tabLabel: "டியூஷன் சேவை",
          title: "கல்வி வகுப்புகளுக்கான சிறப்பு அச்சு",
          category: "மாணவர் அடையாள அட்டைகள் & வகுப்பு அச்சு",
          tagline: "துண்டுப்பிரசுரங்கள், அட்டைப் பக்கங்கள், வகுப்பு அட்டைகள் & சான்றிதழ்கள்",
          description:
            "இலங்கை முழுவதும் உள்ள கல்வி ஆசிரியர்கள் மற்றும் நிறுவனங்களுக்கு சிறப்பு சலுகைகளுடன் விரைவான மற்றும் தரமான அச்சு சேவைகள்.",
          primaryCta: "விலைப் பட்டியல் பெற",
          secondaryCta: "தொடர்புக்கு",
          specs: [
            ["டியூஷன்", "முன்னுரிமை ஆதரவு"],
            ["அடையாள அட்டை", "தனிப்பயன் PVC அட்டைகள்"],
            ["துண்டுப்பிரசுரம்", "மொத்த வகுப்பு அச்சு"],
          ],
        },
        event: {
          tabLabel: "டிக்கெட் பதிவு",
          title: "ஆன்லைன் நிகழ்வு டிக்கெட் முன்பதிவு",
          category: "இசை நிகழ்ச்சிகள் · ஒன்றுகூடல்கள் · கொண்டாட்டங்கள்",
          tagline: "தனித்துவமான QR குறியீடுகளுடன் விரைவான ஆன்லைன் டிக்கெட்டுகள்",
          description:
            "இசை நிகழ்ச்சிகள், ஒன்றுகூடல்கள் மற்றும் சிறப்பு நிகழ்வுகளுக்கான எளிய ஆன்லைன் டிக்கெட் முன்பதிவு மற்றும் QR நுழைவுச் சீட்டு சேவை.",
          primaryCta: "டிக்கெட் பதிவு செய்க",
          secondaryCta: "WhatsApp தொடர்புக்கு",
          specs: [
            ["நிகழ்வுகள்", "இசை & ஒன்றுகூடல்கள்"],
            ["டிக்கெட்டுகள்", "தனித்துவமான QR எண்கள்"],
            ["முன்பதிவு", "விரைவான ஆன்லைன் பதிவு"],
          ],
        },
        advertising: {
          tabLabel: "E-அழைப்பிதழ்",
          title: "பிரத்யேக E-அழைப்பிதழ்கள்",
          category: "ஒரு நிகழ்வு · அளவற்ற விருந்தினர்கள் · தனி லிங்க்",
          tagline: "திருமணம், பிறந்தநாள் மற்றும் விருந்துகளுக்கான டிஜிட்டல் அழைப்பிதழ்கள்",
          description:
            "ஒவ்வொரு விருந்தினருக்கும் தனித்துவமான இணைப்புடன், புகைப்படங்கள் மற்றும் நேரடி RSVP வசதியுடன் கூடிய அழகிய டிஜிட்டல் அழைப்பிதழ்கள்.",
          primaryCta: "அழைப்பிதழ் உருவாக்க",
          secondaryCta: "மாதிரிகளைப் பார்க்க",
          specs: [
            ["விருந்தினர்கள்", "அளவற்ற & தனித்துவம்"],
            ["வடிவமைப்பு", "புகைப்படம் & வண்ணம்"],
            ["RSVP", "நேரடி வருகை கண்காணிப்பு"],
          ],
        },
      },
    },
    sections: {
      ecosystemEyebrow: "PRINT X ADS.LK · சேவைகள் & டிஜிட்டல் தீர்வுகள்",
      ecosystemHeading: "அச்சகத்தைத் தாண்டிய படைப்பாற்றல் அனுபவம்.",
      swipeHint: "அனைத்து சேவைகளையும் பார்க்க பக்கவாட்டில் ஸ்வைப் செய்க →",
      ecosystemCards: {
        "eco-print": {
          tag: "வணிக அச்சு சேவை",
          title: "வணிக அச்சு & பிராண்டிங்",
          subtitle: "பேனர்கள் · ஸ்டிக்கர்கள் · பெயர் பலகைகள்",
          text: "உங்கள் வணிகத்தை தனித்துவமாக்கும் பேனர்கள், ஸ்டிக்கர் கட்டிங், பெயர் பலகைகள், ஒளிப் பலகைகள், லேபிள்கள், விசிட்டிங் கார்டுகள் மற்றும் பிரேமிங்.",
          cta: "அச்சு சேவைகளைப் பார்க்க",
        },
        "eco-tuition": {
          tag: "கல்வி வகுப்புகளுக்கு",
          title: "டியூஷன் & கல்வி அச்சு சேவை",
          subtitle: "வகுப்பு அட்டைகள் · துண்டுப்பிரசுரங்கள் · அட்டைப் பக்கங்கள்",
          text: "இலங்கை முழுவதும் உள்ள டியூஷன் ஆசிரியர்கள் மற்றும் கல்வி நிறுவனங்களுக்கு மாணவர் அடையாள அட்டைகள், புத்தக அட்டைகள், சான்றிதழ்கள் மற்றும் பேனர்கள்.",
          cta: "டியூஷன் விலை பெற",
        },
        "eco-event": {
          tag: "நிகழ்வு & டிக்கெட்டுகள்",
          title: "ஆன்லைன் நிகழ்வு டிக்கெட் பதிவு",
          subtitle: "இசை நிகழ்ச்சிகள் · ஒன்றுகூடல்கள் · விழாக்கள்",
          text: "தனித்துவமான QR டிக்கெட்டுகள், விரைவான ஆன்லைன் முன்பதிவு, நுழைவுச் சரிபார்ப்பு மற்றும் WhatsApp மூலம் டிக்கெட் அனுப்புதல்.",
          cta: "டிக்கெட் சேவையைப் பார்க்க",
        },
        "eco-invite": {
          tag: "டிஜிட்டல் E-அழைப்பிதழ்",
          title: "திருமண & விழா E-அழைப்பிதழ்கள்",
          subtitle: "ஒரு நிகழ்வு · அளவற்ற விருந்தினர்கள்",
          text: "ஒவ்வொரு விருந்தினருக்கும் தனி பெயர் மற்றும் இணைப்புடன் புகைப்படங்கள், இடம் மற்றும் RSVP வசதியுடன் கூடிய ஆடம்பர E-அழைப்பிதழ்கள்.",
          cta: "E-அழைப்பிதழ் உருவாக்க",
        },
        "eco-1796407952083": {
          tag: "உங்கள் நினைவுகளை நிஜமாக்குங்கள்",
          title: "படைப்பாற்றல் அச்சு & தனிப்பயன் பரிசுகள்",
          subtitle: "புகைப்பட பிரேம்கள் · லேமினேட்டிங் · PVC அச்சு",
          text: "புகைப்பட அச்சிடல் & பெரிதாக்கல், தனிப்பயன் புகைப்பட பிரேம்கள், பிளெக்ஸ் பேனர்கள், போஸ்டர்கள், சான்றிதழ்கள், லேமினேட்டிங், வண்ண மற்றும் கருப்பு-வெள்ளை நகல்கள், PVC அச்சு & பரிசுப் பொருட்கள்.",
          cta: "பரிசு & அச்சு சேவைகள்",
        },
      },
      howEyebrow: "எப்படி செயல்படுகிறது",
      howHeading: "எளிய படிகளில் அச்சு, டிக்கெட்டுகள் அல்லது அழைப்பிதழ்கள்",
      howSubtitle: "விரைவான WhatsApp ஆர்டர்கள், நேரடி விலை மதிப்பீடு மற்றும் தரமான தயாரிப்பு.",
      steps: {
        "01": { t: "சேவையைத் தேர்ந்தெடுக்கவும்", d: "பேனர்கள், ஸ்டிக்கர்கள், பெயர் பலகைகள், PVC அட்டைகள், டிக்கெட்டுகள் அல்லது E-அழைப்பிதழ்களைத் தேர்ந்தெடுத்து LKR விலையைப் பார்க்கவும்." },
        "02": { t: "வடிவமைப்பைப் பதிவேற்றவும்", d: "உங்கள் கோப்பைப் பதிவேற்றவும், E-அழைப்பிதழ் ஸ்டுடியோவைப் பயன்படுத்தவும் அல்லது WhatsApp மூலம் அனுப்பவும்." },
        "03": { t: "சரிபார்த்து உறுதிப்படுத்தவும்", d: "அச்சிடுவதற்கு முன் உங்கள் மாதிரியை அங்கீகரிக்கவும் அல்லது டிஜிட்டல் அழைப்பிதழை நேரடியாகப் பார்க்கவும்." },
        "04": { t: "விரைவான டெலிவரி அல்லது QR", d: "உங்கள் அச்சுப் பொருட்களைப் பெறுங்கள், QR டிக்கெட்டுகளை வழங்குங்கள் அல்லது WhatsApp மூலம் அழைப்பிதழ்களைப் பகிருங்கள்." },
      },
      formatsEyebrow: "முழுமையான அச்சு சேவைகள்",
      formatsHeading: "எங்கள் அச்சு மற்றும் விளம்பர சேவைகள்",
      exploreAllProducts: "அனைத்து தயாரிப்புகளையும் பார்க்க →",
      formats: {
        banners: "பேனர்கள் (Banner)",
        stickers: "ஸ்டிக்கர் கட்டிங்",
        "name-boards": "பெயர் பலகைகள் (Name Boards)",
        "light-boards": "ஒளிப் பலகைகள் (Light Boards)",
        labels: "லேபிள்கள் (Labels)",
        certificates: "சான்றிதழ்கள் (Certificates)",
        leaflets: "துண்டுப்பிரசுரங்கள் (Leaflets)",
        "pvc-cards": "PVC அட்டை அச்சிடல்",
        photocopy: "போட்டோகாப்பி & பிரிண்ட் (B&W / Color)",
        framing: "புகைப்பட பிரேமிங் (Photo Framing)",
      },
      worksEyebrow: "எங்கள் சமீபத்திய படைப்புகள்",
      worksHeading: "எங்கள் அச்சகத்திலிருந்து புதிய படைப்புகள்",
      worksSubtitle: "PRINT X ADS.LK இல் உருவாக்கப்பட்ட பேனர்கள், ஸ்டிக்கர்கள், கல்விப் புத்தகங்கள் மற்றும் ஒளிப் பலகைகள்.",
      worksTitles: {
        "w-1": "வணிக & ஆஃப்செட் அச்சு",
        "w-2": "பேனர்கள் & வணிக பிராண்டிங்",
        "w-3": "நிகழ்வு டிக்கெட்டுகள் & பாஸ்கள்",
        "w-4": "ஆடம்பர அழைப்பிதழ்கள்",
        "w-5": "டியூஷன் வகுப்பு அச்சு பொருட்கள்",
        "w-6": "திருமண & விழா அட்டைகள்",
        "w-7": "ஸ்டிக்கர்கள் & தயாரிப்பு லேபிள்கள்",
        "w-8": "இசை நிகழ்ச்சி & விழா விளம்பரம்",
        "w-9": "சான்றிதழ்கள் & விருதுகள்",
        "w-10": "துண்டுப்பிரசுரங்கள் & அட்டைப் பக்கங்கள்",
        "w-11": "PVC அடையாள & QR அட்டைகள்",
        "w-12": "பெயர் & ஒளிப் பலகைகள்",
      },
      dragHint: "எந்த வரிசையையும் இழுத்துப் பார்க்கவும் ↔",
      close: "மூடு ✕",
    },
    circular: {
      viewServices: "சேவைகளைப் பார்க்க",
      supportWork: "எங்களை ஆதரிக்கவும்",
      slides: {
        "c-printing": {
          title: "PRINT X ADS.LK",
          subtitle: "பேனர் · ஸ்டிக்கர் · பலகைகள் · லேபிள் · PVC & பிரேமிங்",
        },
        "c-tuition": {
          title: "கல்வி வல்லுநர்கள்",
          subtitle: "கல்வி ஆசிரியர்கள் மற்றும் நிறுவனங்களை அன்புடன் வரவேற்கிறோம்",
        },
        "c-event": {
          title: "ஆன்லைன் டிக்கெட் பதிவு",
          subtitle: "இசை நிகழ்ச்சிகள், ஒன்றுகூடல்கள் & கொண்டாட்டங்கள்",
        },
        "c-advertising": {
          title: "பிரத்யேக E-அழைப்பிதழ்கள்",
          subtitle: "ஒரு நிகழ்வு · அளவற்ற விருந்தினர்கள் · தனித்துவமான அழைப்பிதழ்கள்",
        },
      },
    },
    printShop: {
      eyebrow: "அச்சு கடை",
      title: "அச்சு தயாரிப்புகள்",
      subtitle: "அளவு, நிறம், பொருள் மற்றும் பூச்சு ஆகியவற்றைத் தேர்ந்தெடுத்து நேரடி LKR விலையைப் பார்க்கவும்.",
      searchPlaceholder: "அச்சு தயாரிப்புகளைத் தேடுங்கள்...",
      allCategories: "அனைத்தும்",
      configure: "தேர்ந்தெடு →",
      from: "முதல்",
      min: "குறைந்தது",
      customQuotePrompt: "சிறப்பு அளவு அல்லது பெரிய மொத்த ஆர்டர் தேவையா? விலைப்பட்டியல் கேளுங்கள்.",
      requestCustomQuote: "விலை கேட்க →",
      sizeVariation: "அளவு (Size)",
      colorVariation: "நிறம் (Color)",
      material: "பொருள் (Material)",
      finish: "பூச்சு (Finish)",
      quantity: "எண்ணிக்கை (Quantity)",
      liveEstimate: "நேரடி விலை மதிப்பீடு",
      unitPrice: "ஒரு அலகின் விலை",
      subtotal: "கூட்டுத்தொகை",
      totalEst: "மொத்த விலை (மதிப்பீடு)",
      addToCart: "+ கூடையில் சேர்க்கவும்",
      orderWhatsapp: "WhatsApp மூலம் ஆர்டர் செய்க →",
      products: {
        coverpage: {
          name: "அட்டைப் பக்க அச்சிடல் (Cover Page Printing)",
          summary: "கல்வி வகுப்புப் புத்தகங்கள் மற்றும் நோட்டுப் புத்தகங்களுக்கான உயர்தர அட்டைப் பக்க அச்சிடல்.",
        },
        flyers: {
          name: "துண்டுப்பிரசுரங்கள் (Leaflets & Flyers)",
          summary: "வணிக விளம்பரங்கள், நிகழ்வுகள் மற்றும் டியூஷன் வகுப்புகளுக்கான தரமான துண்டுப்பிரசுரங்கள்.",
        },
        posters: {
          name: "போஸ்டர்கள் (Posters)",
          summary: "நிகழ்வு, விளம்பரம் மற்றும் காட்சி போஸ்டர்கள்.",
        },
        banners: {
          name: "பேனர் அச்சிடல் (Banner Printing)",
          summary: "வணிக விளம்பரங்கள், திறப்பு விழாக்கள் மற்றும் நிகழ்வுகளுக்கான உயர்தர பேனர்கள்.",
        },
        stickers: {
          name: "ஸ்டிக்கர் கட்டிங் & லேபிள்கள்",
          summary: "பாட்டில்கள், வாகனங்கள் மற்றும் பிராண்டிங்கிற்கான துல்லியமான ஸ்டிக்கர்கள் மற்றும் லேபிள்கள்.",
        },
        booklets: {
          name: "புத்தகங்கள் & குறிப்புகள் (Booklets & Notes)",
          summary: "டியூஷன் குறிப்புகள், பட்டியல்கள் மற்றும் புத்தக அச்சிடல்.",
        },
        "business-cards": {
          name: "விசிட்டிங் கார்டுகள் (Business Cards)",
          summary: "உயர்தர அட்டை மற்றும் நேர்த்தியான பூச்சுடன் கூடிய வணிக அட்டைகள்.",
        },
        "name-boards": {
          name: "பெயர் பலகைகள் (Name Boards)",
          summary: "கடைகள், அலுவலகங்கள் மற்றும் நிறுவனங்களுக்கான தனிப்பயன் பெயர் பலகைகள்.",
        },
        "light-boards": {
          name: "ஒளிப் பலகைகள் (Light Boards)",
          summary: "இரவும் பகலும் ஒளிரும் கவர்ச்சிகரமான LED ஒளிப் பலகைகள்.",
        },
        certificates: {
          name: "சான்றிதழ்கள் (Certificates)",
          summary: "பள்ளிகள், டியூஷன் நிறுவனங்கள் மற்றும் போட்டிகளுக்கான அழகான சான்றிதழ்கள்.",
        },
        "pvc-cards": {
          name: "PVC அட்டை அச்சிடல்",
          summary: "உறுப்பினர், பணியாளர் மற்றும் மாணவர் அடையாள PVC அட்டைகள்.",
        },
        "photocopy-printouts": {
          name: "போட்டோகாப்பி & பிரிண்ட் (B&W / Color)",
          summary: "விரைவான கருப்பு-வெள்ளை மற்றும் வண்ண ஆவண அச்சிடல்.",
        },
        "photo-framing": {
          name: "புகைப்பட பிரேமிங் (Photo Framing)",
          summary: "திருமணங்கள், உருவப்படங்கள் மற்றும் சான்றிதழ்களுக்கான அழகிய பிரேமிங்.",
        },
      },
    },
    pages: {
      events: {
        eyebrow: "நிகழ்வு டிக்கெட்டுகள்",
        title: "வரவிருக்கும் நிகழ்வுகள்",
        subtitle: "கணக்கு தேவையில்லை — எளிதாக டிக்கெட் பதிவு செய்யுங்கள். QR டிக்கெட்டுகள் மின்னஞ்சல் & WhatsApp மூலம் வரும்.",
      },
      invitations: {
        eyebrow: "டிஜிட்டல் E-அழைப்பிதழ்கள்",
        title: "உங்கள் திருமண அல்லது விழா E-அழைப்பிதழை உருவாக்குங்கள்",
        subtitle: "பெயர்கள், நேரம், புகைப்படங்கள் மற்றும் நேரடி RSVP அமைத்து WhatsApp மூலம் தனி லிங்க்களைப் பகிருங்கள்.",
      },
      contact: {
        eyebrow: "தொடர்புக்கு",
        title: "Print X உடன் பேசுங்கள்",
        subtitle: "விலைப் பட்டியல், மொத்த அச்சு, அழைப்பிதழ்கள் அல்லது நிகழ்வு கேள்விகளுக்கு.",
      },
      track: {
        eyebrow: "ஆர்டர் கண்காணிப்பு",
        title: "உங்கள் ஆர்டரைக் கண்காணிக்கவும்",
        subtitle: "நேரடி நிலையைச் சரிபார்க்க உங்கள் ஆர்டர் எண்ணை உள்ளிடவும்.",
      },
    },
    footer: {
      platform: "சேவைகள்",
      contact: "தொடர்பு",
      designStudio: "வடிவமைப்பு ஸ்டுடியோ",
      adminDashboard: "நிர்வாகப் பலகை",
      sendMessage: "செய்தி அனுப்பவும்",
      tagline: "இலங்கை முழுவதும் தரமான டிஜிட்டல் அச்சு, நிகழ்வு டிக்கெட் மற்றும் E-அழைப்பிதழ் சேவைகள் — கல்வி ஆசிரியர்களை அன்புடன் வரவேற்கிறோம்.",
      rights: "அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.",
      priceNote: "விலைகள் LKR இல். ஆன்லைன் விலைகள் உறுதிப்படுத்தப்படும் வரை மதிப்பீடுகளாகும்.",
    },
  },
};
