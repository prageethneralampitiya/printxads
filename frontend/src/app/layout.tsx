import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "@fontsource-variable/manrope";
import "@fontsource-variable/inter";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./globals.css";
import { CursorGlow } from "@/components/CursorGlow";
import { Header } from "@/components/Header";
import { SnowfallEffect } from "@/components/SnowfallEffect";
import { Footer } from "@/components/Footer";
import { HomeConfigProvider } from "@/components/HomeConfigProvider";
import type { HomeSiteConfig } from "@/lib/home-config";
import { getJsonFromR2 } from "@/lib/r2";

export const metadata: Metadata = {
  metadataBase: new URL("https://printxads.lk"),
  title: {
    default: "PRINT X ADS.LK — Printing, Online Event Tickets & E-Invitations in Sri Lanka",
    template: "%s · PRINT X ADS.LK",
  },
  description:
    "PRINT X ADS.LK is Sri Lanka's creative printing and digital solutions studio: Banners (බැනර්), Sticker Cutting (ස්ටිකර් කටින්), Name & Light Boards, Labels, Certificates, Leaflets, PVC Cards, Photocopy, Photo Framing, Online Event Ticket Booking & Custom Wedding E-Invitations.",
  keywords: [
    "PRINT X ADS.LK",
    "Print X Sri Lanka",
    "digital printing Sri Lanka",
    "banner printing Sri Lanka",
    "බැනර්",
    "බැනර් printing",
    "sticker cutting Sri Lanka",
    "vehicle wrap stickers Sri Lanka",
    "ස්ටිකර් කටින්",
    "name boards Sri Lanka",
    "නාම පුවරු",
    "3D LED light boards Sri Lanka",
    "light boards Sri Lanka",
    "ලයිට් බෝඩ්",
    "label printing Sri Lanka",
    "waterproof product labels Sri Lanka",
    "ලේබල්",
    "visiting cards Sri Lanka",
    "business cards Sri Lanka",
    "photo framing Sri Lanka",
    "ඡායාරූප රාමු",
    "document printing Sri Lanka",
    "cover page printing Sri Lanka",
    "graphic design Sri Lanka",
    "leaflet printing Sri Lanka",
    "අත් පත්‍රිකා",
    "tuition class printing Sri Lanka",
    "PVC card printing Sri Lanka",
    "online event ticket booking Sri Lanka",
    "wedding e-invitations Sri Lanka",
  ],
  alternates: {
    canonical: "/",
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
  openGraph: {
    type: "website",
    locale: "en_LK",
    url: "https://printxads.lk",
    siteName: "PRINT X ADS.LK",
    title: "PRINT X ADS.LK — Printing, Event Tickets & Wedding E-Invitations",
    description:
      "Banners, sticker cutting, name & light boards, leaflets, PVC cards, photo framing, online event ticketing & unlimited custom wedding e-invitations in Sri Lanka.",
    images: [
      {
        url: "/images/hero-main.jpg",
        width: 1200,
        height: 630,
        alt: "PRINT X ADS.LK — Creative Printing & Digital Solutions",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PRINT X ADS.LK — Printing, Event Tickets & E-Invitations",
    description:
      "Quality printing, tuition class materials, online event ticketing & custom e-invitations in Sri Lanka.",
    images: ["/images/hero-main.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};
export const viewport: Viewport = { themeColor: "#121216", width: "device-width", initialScale: 1 };

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "LocalBusiness",
      "@id": "https://printxads.lk/#business",
      name: "PRINT X ADS.LK",
      alternateName: "Print X Sri Lanka",
      url: "https://printxads.lk",
      logo: "https://printxads.lk/images/hero-main.jpg",
      telephone: "+94701434949",
      email: "hello@printxads.lk",
      image: "https://printxads.lk/images/hero-main.jpg",
      priceRange: "LKR",
      areaServed: {
        "@type": "Country",
        name: "Sri Lanka",
      },
      availableLanguage: ["English", "Sinhala", "Tamil"],
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
          opens: "09:00",
          closes: "18:30",
        },
      ],
      address: {
        "@type": "PostalAddress",
        addressCountry: "LK",
        addressLocality: "Sri Lanka",
      },
      contactPoint: {
        "@type": "ContactPoint",
        telephone: "+94701434949",
        contactType: "customer service",
        availableLanguage: ["English", "Sinhala", "Tamil"],
      },
      sameAs: ["https://wa.me/94701434949"],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "PRINT X ADS.LK Digital Printing & Creative Services",
        itemListElement: [
          { "@type": "Offer", itemOffered: { "@type": "Service", name: "Banner & Sticker Printing (Banners, Name Boards, 3D Light Boards, Vehicle Stickers)" } },
          { "@type": "Offer", itemOffered: { "@type": "Service", name: "Label Printing (Waterproof Bottle, Jar & Product Labels)" } },
          { "@type": "Offer", itemOffered: { "@type": "Service", name: "Photo Framing & Wall Posters" } },
          { "@type": "Offer", itemOffered: { "@type": "Service", name: "Visiting Cards & PVC ID Cards" } },
          { "@type": "Offer", itemOffered: { "@type": "Service", name: "Printed Invitations & Wedding E-Invitations" } },
          { "@type": "Offer", itemOffered: { "@type": "Service", name: "Document Printing, Photocopy, Leaflets & Tuition Booklets" } },
          { "@type": "Offer", itemOffered: { "@type": "Service", name: "Cover Pages" } },
          { "@type": "Offer", itemOffered: { "@type": "Service", name: "Graphic Designs" } },
        ],
      },
      description:
        "Creative digital printing, banners, sticker cutting, name & light boards, label printing, certificates, leaflets, visiting cards, PVC cards, photocopy, photo framing, cover pages, graphic designs, online event ticket booking, and custom wedding e-invitations in Sri Lanka.",
    },
    {
      "@type": "WebSite",
      "@id": "https://printxads.lk/#website",
      url: "https://printxads.lk",
      name: "PRINT X ADS.LK",
      publisher: { "@id": "https://printxads.lk/#business" },
      potentialAction: {
        "@type": "SearchAction",
        target: "https://printxads.lk/print?q={search_term_string}",
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "FAQPage",
      "@id": "https://printxads.lk/#faq",
      mainEntity: [
        {
          "@type": "Question",
          name: "What digital printing services does PRINT X ADS.LK offer in Sri Lanka?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "PRINT X ADS.LK specializes in Banner & Sticker Printing, 3D LED Light Boards, Shop Name Boards, Waterproof Label Printing, Photo Framing, Visiting & PVC Cards, Wedding Invitations, Document Printing, Cover Pages, and Graphic Designs across Sri Lanka.",
          },
        },
        {
          "@type": "Question",
          name: "How can I place a custom printing order or get a quotation?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "You can configure your print product online at printxads.lk/print for instant LKR pricing or message our team directly on WhatsApp at +94 70 143 4949.",
          },
        },
        {
          "@type": "Question",
          name: "Do you offer delivery across Sri Lanka?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes, we deliver custom printed banners, stickers, labels, visiting cards, frames, and stationery islandwide across Sri Lanka, with pickup also available.",
          },
        },
      ],
    },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const hdrs = await headers(); // opts into dynamic rendering so the CSP nonce applies to framework scripts
  const nonce = hdrs.get("x-nonce") ?? undefined;
  const initialHomeConfig = await getJsonFromR2<Partial<HomeSiteConfig>>("config/home.json");
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col" suppressHydrationWarning>
        <script
          type="application/ld+json"
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-forest focus:px-4 focus:py-2 focus:text-ivory">
          Skip to content
        </a>
        <HomeConfigProvider initialRemoteConfig={initialHomeConfig}>
          <CursorGlow />
          <SnowfallEffect />
          <Header />
          <main id="main" className="flex-1">{children}</main>
          <Footer />
        </HomeConfigProvider>
      </body>
    </html>
  );
}
