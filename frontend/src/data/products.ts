export type Option = {
  id: string;
  label: string;
  factor?: number;
  addPerUnitMinor?: number;
  priceMinor?: number; // Exact unit price in LKR minor units when this variation is selected
  hex?: string;
};

export type DiscountTier = {
  minQty: number;
  unitPriceMinor?: number; // Direct unit price in LKR minor units for this quantity tier
  discountPct?: number;
};

export type Product = {
  slug: string;
  name: string;
  category: "Business" | "Marketing" | "Large format" | "Stationery";
  summary: string;
  baseUnitMinor: number; // LKR in minor units (cents) per unit at the reference size
  minQty: number;
  quantities: number[];
  discountTiers?: DiscountTier[];
  specialDiscountMinQty?: number;
  sizes: Option[];
  colors?: Option[];
  sides?: Option[];
  materials: Option[];
  finishes: Option[];
  proofRequired: boolean;
  leadTime: string;
};

export const products: Product[] = [
  {
    slug: "business-cards",
    name: "Business cards",
    category: "Business",
    summary: "Premium stocks, crisp edges, consistent colour.",
    baseUnitMinor: 1800,
    minQty: 100,
    quantities: [100, 250, 500, 1000],
    sizes: [{ id: "std", label: "90 × 55 mm", factor: 1 }, { id: "sq", label: "65 × 65 mm", factor: 1.1 }],
    materials: [
      { id: "350g", label: "350gsm art card", factor: 1 },
      { id: "kraft", label: "Kraft board", factor: 1.2 },
      { id: "soft", label: "Soft-touch laminated", factor: 1.5 },
    ],
    finishes: [
      { id: "none", label: "No finish", addPerUnitMinor: 0 },
      { id: "matt", label: "Matt lamination", addPerUnitMinor: 300 },
      { id: "spot", label: "Spot UV", addPerUnitMinor: 800 },
    ],
    proofRequired: true,
    leadTime: "3 working days",
  },
  {
    slug: "flyers",
    name: "Leaflet Printing | අත් පත්‍රිකා",
    category: "Marketing",
    summary: "Quality promotional leaflets and flyers for advertisements, offers, events, and Tuition classes.",
    baseUnitMinor: 2500,
    minQty: 100,
    quantities: [100, 500, 1000, 5000],
    sizes: [
      { id: "a5", label: "A5", factor: 1 },
      { id: "a4", label: "A4", factor: 1.9 },
      { id: "dl", label: "DL", factor: 0.8 },
    ],
    materials: [
      { id: "130g", label: "130gsm gloss", factor: 1 },
      { id: "170g", label: "170gsm matt", factor: 1.25 },
    ],
    finishes: [{ id: "none", label: "No finish", addPerUnitMinor: 0 }, { id: "fold", label: "Single fold", addPerUnitMinor: 400 }],
    proofRequired: true,
    leadTime: "2–4 working days",
  },
  {
    slug: "posters",
    name: "Posters",
    category: "Marketing",
    summary: "Event, promotion and display posters.",
    baseUnitMinor: 18000,
    minQty: 1,
    quantities: [1, 10, 50, 100],
    sizes: [{ id: "a3", label: "A3", factor: 1 }, { id: "a2", label: "A2", factor: 1.9 }, { id: "a1", label: "A1", factor: 3.4 }],
    materials: [{ id: "170g", label: "170gsm silk", factor: 1 }, { id: "250g", label: "250gsm satin", factor: 1.35 }],
    finishes: [{ id: "none", label: "No finish", addPerUnitMinor: 0 }, { id: "lam", label: "Lamination", addPerUnitMinor: 6000 }],
    proofRequired: true,
    leadTime: "2 working days",
  },
  {
    slug: "banners",
    name: "Banner Printing | බැනර්",
    category: "Large format",
    summary: "Make your message stand out! Custom banners for business promotions, events, openings, and celebrations.",
    baseUnitMinor: 120000,
    minQty: 1,
    quantities: [1, 2, 5, 10],
    sizes: [
      { id: "2x4", label: "2 × 4 ft", factor: 1 },
      { id: "3x6", label: "3 × 6 ft", factor: 2.25 },
      { id: "4x8", label: "4 × 8 ft", factor: 4 },
    ],
    materials: [{ id: "pvc", label: "PVC flex 440gsm", factor: 1 }, { id: "mesh", label: "Mesh vinyl", factor: 1.3 }],
    finishes: [{ id: "hem", label: "Hem + eyelets", addPerUnitMinor: 0 }, { id: "pole", label: "Pole pockets", addPerUnitMinor: 25000 }],
    proofRequired: true,
    leadTime: "2–3 working days",
  },
  {
    slug: "stickers",
    name: "Sticker Cutting & Labels | ස්ටිකර් කටින් · ලේබල්",
    category: "Stationery",
    summary: "Creative stickers with precise cutting and custom product labels for bottles, jars, vehicles & branding.",
    baseUnitMinor: 900,
    minQty: 50,
    quantities: [50, 200, 500, 1000],
    sizes: [{ id: "50", label: "50 × 50 mm", factor: 1 }, { id: "75", label: "75 × 75 mm", factor: 1.8 }],
    materials: [{ id: "paper", label: "Gloss paper", factor: 1 }, { id: "vinyl", label: "Waterproof vinyl", factor: 1.6 }],
    finishes: [{ id: "kiss", label: "Kiss-cut", addPerUnitMinor: 0 }, { id: "die", label: "Die-cut", addPerUnitMinor: 250 }],
    proofRequired: true,
    leadTime: "3–4 working days",
  },
  {
    slug: "booklets",
    name: "Booklets & Tuition Notes",
    category: "Stationery",
    summary: "Tutorials, class notes and profile books — Tuition Professionals highly welcomed.",
    baseUnitMinor: 45000,
    minQty: 20,
    quantities: [20, 50, 100, 250],
    sizes: [{ id: "a5", label: "A5, 40 pages", factor: 1 }, { id: "a4", label: "A4, 40 pages", factor: 1.8 }],
    materials: [{ id: "80g", label: "80gsm bond", factor: 1 }, { id: "100g", label: "100gsm matt", factor: 1.2 }],
    finishes: [{ id: "stitch", label: "Saddle stitch", addPerUnitMinor: 0 }, { id: "perfect", label: "Perfect bound", addPerUnitMinor: 15000 }],
    proofRequired: true,
    leadTime: "5 working days",
  },
  {
    slug: "name-boards",
    name: "Name Boards | නාම පුවරු",
    category: "Large format",
    summary: "Give your business a professional identity with customized name boards for shops, offices & institutes.",
    baseUnitMinor: 350000,
    minQty: 1,
    quantities: [1, 2, 5],
    sizes: [
      { id: "2x1", label: "2 × 1 ft", factor: 1 },
      { id: "4x2", label: "4 × 2 ft", factor: 2.5 },
      { id: "6x3", label: "6 × 3 ft", factor: 4.5 },
    ],
    materials: [
      { id: "forex", label: "Forex / PVC Board", factor: 1 },
      { id: "acrylic", label: "Acrylic Board", factor: 1.6 },
    ],
    finishes: [
      { id: "std", label: "Standard Mount", addPerUnitMinor: 0 },
      { id: "lam", label: "UV Protective Coat", addPerUnitMinor: 50000 },
    ],
    proofRequired: true,
    leadTime: "3–5 working days",
  },
  {
    slug: "light-boards",
    name: "Light Boards | ලයිට් බෝඩ්",
    category: "Large format",
    summary: "Brighten your business presence with eye-catching illuminated LED signboards for day and night.",
    baseUnitMinor: 850000,
    minQty: 1,
    quantities: [1, 2, 3],
    sizes: [
      { id: "3x2", label: "3 × 2 ft LED Box", factor: 1 },
      { id: "5x2", label: "5 × 2.5 ft LED Box", factor: 1.9 },
      { id: "8x3", label: "8 × 3 ft Shopfront", factor: 3.2 },
    ],
    materials: [
      { id: "flex", label: "Backlit Flex + LED", factor: 1 },
      { id: "acrylic", label: "Acrylic Face + LED", factor: 1.5 },
    ],
    finishes: [
      { id: "single", label: "Single Sided", addPerUnitMinor: 0 },
      { id: "double", label: "Double Sided", addPerUnitMinor: 250000 },
    ],
    proofRequired: true,
    leadTime: "4–6 working days",
  },
  {
    slug: "certificates",
    name: "Certificates | සහතික පත්‍ර",
    category: "Stationery",
    summary: "Celebrate achievements beautifully for schools, tuition institutes, workshops, and competitions.",
    baseUnitMinor: 12000,
    minQty: 10,
    quantities: [10, 25, 50, 100, 250],
    sizes: [
      { id: "a4", label: "A4 Portrait / Landscape", factor: 1 },
      { id: "a3", label: "A3 Presentation", factor: 1.8 },
    ],
    materials: [
      { id: "250g", label: "250gsm Ivory Board", factor: 1 },
      { id: "300g", label: "300gsm Textured Card", factor: 1.3 },
    ],
    finishes: [
      { id: "none", label: "Standard Print", addPerUnitMinor: 0 },
      { id: "foil", label: "Gold Foil Seal", addPerUnitMinor: 4000 },
    ],
    proofRequired: true,
    leadTime: "2–3 working days",
  },
  {
    slug: "pvc-cards",
    name: "PVC Card Printing",
    category: "Business",
    summary: "Durable custom PVC cards for membership, staff ID, and Tuition student identification.",
    baseUnitMinor: 18000,
    minQty: 10,
    quantities: [10, 25, 50, 100, 500],
    sizes: [{ id: "cr80", label: "CR80 Standard ID", factor: 1 }],
    materials: [
      { id: "pvc", label: "Gloss White PVC", factor: 1 },
      { id: "qr", label: "PVC + QR / Barcode", factor: 1.2 },
    ],
    finishes: [
      { id: "single", label: "Single Side", addPerUnitMinor: 0 },
      { id: "double", label: "Double Side + Lanyard", addPerUnitMinor: 6000 },
    ],
    proofRequired: true,
    leadTime: "2–3 working days",
  },
  {
    slug: "photocopy-printouts",
    name: "Photocopy & Printouts (B&W / Color)",
    category: "Stationery",
    summary: "Fast and convenient B&W and Color document printing, assignments, notes, and office forms.",
    baseUnitMinor: 1500,
    minQty: 10,
    quantities: [10, 50, 100, 500, 1000],
    sizes: [
      { id: "a4", label: "A4", factor: 1 },
      { id: "a3", label: "A3", factor: 2 },
    ],
    materials: [
      { id: "bw", label: "80gsm Black & White", factor: 1 },
      { id: "color", label: "80gsm Full Color", factor: 3 },
    ],
    finishes: [
      { id: "loose", label: "Loose Sheets", addPerUnitMinor: 0 },
      { id: "staple", label: "Stapled / Spiral Bound", addPerUnitMinor: 1500 },
    ],
    proofRequired: false,
    leadTime: "Same day",
  },
  {
    slug: "photo-framing",
    name: "Photo Framing | ඡායාරූප රාමු",
    category: "Business",
    summary: "Preserve your special memories with beautiful framing for weddings, portraits, certificates & art.",
    baseUnitMinor: 160000,
    minQty: 1,
    quantities: [1, 2, 5, 10],
    sizes: [
      { id: "8x12", label: "8 × 12 in", factor: 1 },
      { id: "12x18", label: "12 × 18 in", factor: 1.75 },
      { id: "16x24", label: "16 × 24 in", factor: 2.6 },
    ],
    materials: [
      { id: "wood", label: "Classic Wood Frame + Glass", factor: 1 },
      { id: "gold", label: "Luxury Gold / Black Frame", factor: 1.3 },
    ],
    finishes: [
      { id: "matte", label: "Matte Photo Print", addPerUnitMinor: 0 },
      { id: "mount", label: "Mounted + Border", addPerUnitMinor: 35000 },
    ],
    proofRequired: true,
    leadTime: "2–3 working days",
  },
];

export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
