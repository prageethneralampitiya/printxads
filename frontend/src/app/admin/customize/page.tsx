"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/Button";
import { TextField } from "@/components/Field";
import {
  type WorkGalleryItem,
  DEFAULT_HOME_CONFIG,
  type HomeSiteConfig,
  loadHomeConfig,
  resetHomeConfig,
  saveHomeConfig,
} from "@/lib/home-config";
import {
  type CustomProduct,
  loadCustomProducts,
  resetCustomProducts,
  saveCustomProducts,
} from "@/lib/products-store";
import {
  type TrashedImageItem,
  deleteTrashedImageNow,
  listTrashedImages,
  recallTrashedImage,
  trashPreviousImage,
  uploadMediaFile,
} from "@/lib/storage-client";
import { ProductEditorModal } from "./ProductEditorModal";
import { ToastBanner } from "../AdminUi";

type TabId = "hero" | "circular" | "ecosystem" | "workflow" | "products" | "works" | "testimonials" | "shop";

export default function AdminCustomizePage() {
  const [config, setConfig] = useState<HomeSiteConfig>(DEFAULT_HOME_CONFIG);
  const [products, setProducts] = useState<CustomProduct[]>([]);
  const [activeTab, setActiveTab] = useState<TabId>("hero");
  const [editingProd, setEditingProd] = useState<{ index: number | null; product: CustomProduct | null } | null>(null);
  const [trashedImages, setTrashedImages] = useState<TrashedImageItem[]>([]);
  const [prevUrls, setPrevUrls] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" }>({ msg: "", type: "success" });

  useEffect(() => {
    setConfig(loadHomeConfig());
    setProducts(loadCustomProducts());
    void listTrashedImages().then(({ items }) => setTrashedImages(items));
  }, []);

  function handleSave() {
    try {
      saveHomeConfig(config);
      saveCustomProducts(products);
      setToast({ msg: "All home page & print shop changes saved! Open the live site to preview.", type: "success" });
    } catch {
      setToast({ msg: "Failed to save (an uploaded image may be too large for browser storage).", type: "error" });
    }
  }

  function handleResetAll() {
    setConfig(resetHomeConfig());
    setProducts(resetCustomProducts());
    setToast({ msg: "All text, products, and default images restored to defaults.", type: "success" });
  }

  async function handleImageUpload(
    file: File | undefined,
    onLoaded: (url: string) => void,
    meta?: { previousUrl?: string; label?: string; targetKey?: string },
  ) {
    if (!file) return;
    if (file.size > 10_000_000) {
      setToast({ msg: "Please choose an image under 10 MB.", type: "error" });
      return;
    }
    try {
      const { url, storage } = await uploadMediaFile(file, "site");
      if (meta?.previousUrl && meta.previousUrl !== url) {
        if (meta.targetKey) {
          setPrevUrls((prev) => ({ ...prev, [meta.targetKey!]: meta.previousUrl! }));
        }
        void trashPreviousImage(meta.previousUrl, meta.label || "Site Image", meta.targetKey).then(
          (items) => {
            if (items.length > 0) setTrashedImages(items);
          },
        );
      }
      onLoaded(url);
      if (storage === "r2") {
        setToast({ msg: "Image uploaded to Cloudflare R2! Previous image kept for 48h recovery.", type: "success" });
      }
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to upload image.",
        type: "error",
      });
    }
  }

  function getRecallUrl(targetKey: string): string | undefined {
    return (
      prevUrls[targetKey] ??
      trashedImages.find((t) => t.targetKey === targetKey)?.url
    );
  }

  async function handleRecallForTarget(
    targetKey: string,
    currentUrl: string,
    label: string,
    applyUrl: (restoredUrl: string) => void,
  ) {
    const recallUrl = getRecallUrl(targetKey);
    if (!recallUrl) return;
    const { items } = await recallTrashedImage({ url: recallUrl });
    setTrashedImages(items);
    if (currentUrl && currentUrl !== recallUrl) {
      setPrevUrls((prev) => ({ ...prev, [targetKey]: currentUrl }));
      void trashPreviousImage(currentUrl, label, targetKey).then((updated) => {
        if (updated.length > 0) setTrashedImages(updated);
      });
    } else {
      setPrevUrls((prev) => {
        const copy = { ...prev };
        delete copy[targetKey];
        return copy;
      });
    }
    applyUrl(recallUrl);
    setToast({ msg: `Recalled previous image for ${label}.`, type: "success" });
  }

  function addHeroSlide() {
    const id = `hero-${Date.now()}`;
    setConfig({
      ...config,
      heroSlides: [
        ...config.heroSlides,
        {
          id,
          tabLabel: "New Service",
          title: "Custom Print Service",
          sealLabel: "NEW",
          category: "Custom Studio Service",
          tagline: "Tailored to your brand",
          description: "Describe your new service here.",
          image: "/images/hero-main.jpg",
          primaryCtaLabel: "Explore",
          primaryCtaHref: "/print",
          secondaryCtaLabel: "Contact Us",
          secondaryCtaHref: "/contact",
          radialBg: "radial-gradient(circle at 75% 45%, #5b46f6 0%, #3d2ec9 36%, #141418 74%)",
          orbColor: "rgba(118, 98, 255, 0.30)",
          accentHex: "#7662ff",
          specs: [
            ["Quality", "300 DPI"],
            ["Delivery", "Islandwide"],
            ["Pricing", "LKR"],
          ],
        },
      ],
    });
  }

  function addCircularSlide() {
    setConfig({
      ...config,
      circularSlides: [
        ...config.circularSlides,
        {
          id: `circ-${Date.now()}`,
          title: "New Showcase Slide",
          subtitle: "Custom Studio Highlight",
          alt: "Custom studio highlight",
          image: "/images/print-craft.jpg",
          radialBg: "radial-gradient(circle at 72% 50%, #5b46f6 0%, #3d2ec9 38%, #161618 72%)",
          curvedOverlay: "rgba(118, 98, 255, 0.35)",
          arrowBg: "#4f3df5",
          activeColor: "#5b46f6",
        },
      ],
    });
  }

  function addEcosystemCard() {
    setConfig({
      ...config,
      ecosystemCards: [
        ...config.ecosystemCards,
        {
          id: `eco-${Date.now()}`,
          href: "/print",
          img: "/images/print-craft.jpg",
          tag: "New Service",
          title: "New Platform Card",
          subtitle: "Service subtitle",
          text: "Describe what this service offers to customers.",
          cta: "Learn more",
          glow: "rgba(91, 70, 246, 0.35)",
          dot: "#5b46f6",
        },
      ],
    });
  }

  function addFormatItem() {
    setConfig({
      ...config,
      formats: [
        ...config.formats,
        {
          id: `fmt-${Date.now()}`,
          label: "New Format",
          img: "/temp/booklets.svg",
        },
      ],
    });
  }

  function addTestimonialCard() {
    setConfig({
      ...config,
      testimonials: [
        ...(config.testimonials ?? []),
        {
          id: `t-${Date.now()}`,
          name: "Customer Name · City",
          comment: "Write the client review or comment shown on the auto-scrolling footer card.",
          badge: "Verified Client",
          imageUrl: "/images/hero-main.jpg",
        },
      ],
    });
  }

  function addStepItem() {
    const nextNum = String(config.steps.length + 1).padStart(2, "0");
    setConfig({
      ...config,
      steps: [
        ...config.steps,
        {
          n: nextNum,
          t: "New Step",
          d: "Describe this step in your workflow.",
        },
      ],
    });
  }

  function openNewProductModal() {
    setEditingProd({ index: null, product: null });
  }

  function handleSaveModalProduct(saved: CustomProduct) {
    let next: CustomProduct[];
    if (editingProd?.index === null || editingProd?.index === undefined) {
      next = [saved, ...products];
    } else {
      next = [...products];
      next[editingProd.index] = saved;
    }
    try {
      saveCustomProducts(next);
      setProducts(next);
      setEditingProd(null);
      setToast({
        msg: `"${saved.name}" saved to Print Shop catalog!`,
        type: "success",
      });
    } catch {
      setToast({
        msg: "Could not save product: browser storage is full. Try removing or using URLs for extra images.",
        type: "error",
      });
    }
  }

  return (
    <div className="max-w-6xl space-y-6">
      {toast.msg ? (
        <ToastBanner message={toast.msg} type={toast.type} onDismiss={() => setToast({ msg: "", type: "success" })} />
      ) : null}

      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-sm border border-line bg-paper p-5">
        <div>
          <h2 className="font-display text-2xl text-forest">Customize Website &amp; Add Items</h2>
          <p className="mt-1 text-sm text-muted">
            Add, edit, or remove slides, cards, formats, and Print Shop e-commerce products. Default images remain intact until replaced.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            target="_blank"
            className="rounded-sm border border-line px-4 py-2 text-xs font-semibold uppercase tracking-wider text-forest hover:bg-sage-soft"
          >
            Preview Home ↗
          </Link>
          <Link
            href="/print"
            target="_blank"
            className="rounded-sm border border-line px-4 py-2 text-xs font-semibold uppercase tracking-wider text-forest hover:bg-sage-soft"
          >
            Preview Shop ↗
          </Link>
          <Button type="button" variant="secondary" onClick={handleResetAll}>
            Reset Defaults
          </Button>
          <Button type="button" onClick={handleSave}>
            Save Changes
          </Button>
        </div>
      </div>

      {/* Seasonal Effect Control — December Snowfall ON / OFF */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-sm border border-line bg-paper px-5 py-4">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage-soft text-lg"
            aria-hidden="true"
          >
            ❄️
          </span>
          <div>
            <p className="text-sm font-semibold text-forest">December Snowfall Effect</p>
            <p className="text-xs text-muted">
              Toggle the gentle falling snow animation across the public website.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`font-mono text-xs font-bold uppercase tracking-wider ${
              config.snowEffectEnabled ? "text-emerald-700" : "text-muted"
            }`}
          >
            {config.snowEffectEnabled ? "ON" : "OFF"}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={config.snowEffectEnabled}
            aria-label="Toggle December Snowfall Effect"
            onClick={() => {
              const next: HomeSiteConfig = {
                ...config,
                snowEffectEnabled: !config.snowEffectEnabled,
              };
              setConfig(next);
              saveHomeConfig(next);
              setToast({
                msg: next.snowEffectEnabled
                  ? "December snowfall effect turned ON for the live website."
                  : "December snowfall effect turned OFF.",
                type: "success",
              });
            }}
            className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
              config.snowEffectEnabled
                ? "border-forest bg-forest"
                : "border-line bg-sage-soft"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                config.snowEffectEnabled ? "translate-x-7" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-line pb-3">
        {(
          [
            ["hero", "1. Upper Rotating Hero"],
            ["circular", "2. Circular Scroll Slider"],
            ["ecosystem", "3. Ecosystem Cards"],
            ["workflow", "4. Workflow & Formats"],
            ["products", "5. Print Shop Products"],
            ["works", "6. Our Works Gallery"],
            ["testimonials", "7. Footer Comment Cards"],
            ["shop", "8. Brand & Shop Info"],
          ] as [TabId, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`rounded-sm px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
              activeTab === id
                ? "bg-forest text-white"
                : "border border-line bg-paper text-muted hover:text-forest"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: UPPER ROTATING HERO */}
      {activeTab === "hero" && (
        <div className="space-y-6">
          <div className="grid gap-4 rounded-sm border border-line bg-paper p-5 sm:grid-cols-2">
            <div>
              <label htmlFor="hero-speed" className="block text-xs font-semibold uppercase tracking-wider text-forest">
                Auto-Change Speed: {(config.heroIntervalMs / 1000).toFixed(1)}s per slide
              </label>
              <input
                id="hero-speed"
                type="range"
                min={1500}
                max={6000}
                step={200}
                value={config.heroIntervalMs}
                onChange={(e) => setConfig({ ...config, heroIntervalMs: Number(e.target.value) })}
                className="mt-3 w-full accent-forest"
              />
              <p className="mt-1 text-xs text-muted">Recommended: 2.4s – 3.2s</p>
            </div>
            <TextField
              label="Top Eyebrow Text"
              name="heroEyebrow"
              value={config.heroEyebrow}
              onChange={(e) => setConfig({ ...config, heroEyebrow: (e.target as HTMLInputElement).value })}
            />
          </div>

          <div className="flex justify-end">
            <Button type="button" variant="secondary" onClick={addHeroSlide}>
              + Add Hero Slide
            </Button>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {config.heroSlides.map((slide, idx) => {
              const defaultImg = DEFAULT_HOME_CONFIG.heroSlides[idx]?.image ?? "/images/hero-main.jpg";
              return (
                <div key={slide.id} className="space-y-3 rounded-sm border border-line bg-paper p-5">
                  <div className="flex items-center justify-between border-b border-line pb-2">
                    <span className="font-mono text-xs font-bold uppercase text-forest">
                      Hero Slide #{idx + 1}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...config.heroSlides];
                          next[idx] = { ...slide, image: defaultImg };
                          setConfig({ ...config, heroSlides: next });
                        }}
                        className="text-xs text-muted underline hover:text-forest"
                      >
                        Restore Default Image
                      </button>
                      {config.heroSlides.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfig({
                              ...config,
                              heroSlides: config.heroSlides.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-xs text-danger hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={slide.image || defaultImg}
                      alt={slide.title}
                      className="h-16 w-24 shrink-0 rounded-sm border border-line object-cover"
                    />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handleImageUpload(
                          e.target.files?.[0],
                          (url) => {
                            const next = [...config.heroSlides];
                            next[idx] = { ...slide, image: url };
                            setConfig({ ...config, heroSlides: next });
                          },
                          {
                            previousUrl: slide.image,
                            label: `Hero Slide: ${slide.title}`,
                            targetKey: `hero:${slide.id}`,
                          },
                        )
                      }
                      className="block w-full text-xs text-muted file:mr-3 file:rounded-sm file:border-0 file:bg-sage-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest"
                    />
                    {getRecallUrl(`hero:${slide.id}`) && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleRecallForTarget(
                            `hero:${slide.id}`,
                            slide.image,
                            `Hero Slide: ${slide.title}`,
                            (url) => {
                              const next = [...config.heroSlides];
                              next[idx] = { ...slide, image: url };
                              setConfig({ ...config, heroSlides: next });
                            },
                          )
                        }
                        className="mt-1 rounded-sm border border-amber-400 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        ↩ Recall Previous (48h)
                      </button>
                    )}
                  </div>
                  <TextField
                    label="Card Image URL"
                    name={`h-img-${idx}`}
                    value={slide.image || defaultImg}
                    onChange={(e) => {
                      const next = [...config.heroSlides];
                      next[idx] = { ...slide, image: (e.target as HTMLInputElement).value };
                      setConfig({ ...config, heroSlides: next });
                    }}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <TextField
                      label="Tab Label"
                      name={`h-tab-${idx}`}
                      value={slide.tabLabel}
                      onChange={(e) => {
                        const next = [...config.heroSlides];
                        next[idx] = { ...slide, tabLabel: (e.target as HTMLInputElement).value };
                        setConfig({ ...config, heroSlides: next });
                      }}
                    />
                    <TextField
                      label="Seal Center Word"
                      name={`h-seal-${idx}`}
                      value={slide.sealLabel}
                      onChange={(e) => {
                        const next = [...config.heroSlides];
                        next[idx] = { ...slide, sealLabel: (e.target as HTMLInputElement).value };
                        setConfig({ ...config, heroSlides: next });
                      }}
                    />
                  </div>
                  <TextField
                    label="Main Rotating Headline"
                    name={`h-title-${idx}`}
                    value={slide.title}
                    onChange={(e) => {
                      const next = [...config.heroSlides];
                      next[idx] = { ...slide, title: (e.target as HTMLInputElement).value };
                      setConfig({ ...config, heroSlides: next });
                    }}
                  />
                  <TextField
                    label="Category Badge"
                    name={`h-cat-${idx}`}
                    value={slide.category}
                    onChange={(e) => {
                      const next = [...config.heroSlides];
                      next[idx] = { ...slide, category: (e.target as HTMLInputElement).value };
                      setConfig({ ...config, heroSlides: next });
                    }}
                  />
                  <TextField
                    label="Seal Tagline"
                    name={`h-tag-${idx}`}
                    value={slide.tagline}
                    onChange={(e) => {
                      const next = [...config.heroSlides];
                      next[idx] = { ...slide, tagline: (e.target as HTMLInputElement).value };
                      setConfig({ ...config, heroSlides: next });
                    }}
                  />
                  <div>
                    <label className="block text-xs font-medium text-forest">Description</label>
                    <textarea
                      rows={3}
                      value={slide.description}
                      onChange={(e) => {
                        const next = [...config.heroSlides];
                        next[idx] = { ...slide, description: e.target.value };
                        setConfig({ ...config, heroSlides: next });
                      }}
                      className="mt-1.5 w-full rounded-sm border border-line bg-ivory px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                    />
                  </div>

                  {/* CTA Buttons */}
                  <div className="space-y-2 border-t border-line pt-3">
                    <p className="font-mono text-[11px] font-bold uppercase text-forest">
                      Hero Action Buttons
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <TextField
                        label="Primary Button Text"
                        name={`h-pbtn-lbl-${idx}`}
                        value={slide.primaryCtaLabel}
                        onChange={(e) => {
                          const next = [...config.heroSlides];
                          next[idx] = { ...slide, primaryCtaLabel: (e.target as HTMLInputElement).value };
                          setConfig({ ...config, heroSlides: next });
                        }}
                      />
                      <TextField
                        label="Primary Button Link"
                        name={`h-pbtn-href-${idx}`}
                        value={slide.primaryCtaHref}
                        onChange={(e) => {
                          const next = [...config.heroSlides];
                          next[idx] = { ...slide, primaryCtaHref: (e.target as HTMLInputElement).value };
                          setConfig({ ...config, heroSlides: next });
                        }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <TextField
                        label="Secondary Button Text"
                        name={`h-sbtn-lbl-${idx}`}
                        value={slide.secondaryCtaLabel}
                        onChange={(e) => {
                          const next = [...config.heroSlides];
                          next[idx] = { ...slide, secondaryCtaLabel: (e.target as HTMLInputElement).value };
                          setConfig({ ...config, heroSlides: next });
                        }}
                      />
                      <TextField
                        label="Secondary Button Link"
                        name={`h-sbtn-href-${idx}`}
                        value={slide.secondaryCtaHref}
                        onChange={(e) => {
                          const next = [...config.heroSlides];
                          next[idx] = { ...slide, secondaryCtaHref: (e.target as HTMLInputElement).value };
                          setConfig({ ...config, heroSlides: next });
                        }}
                      />
                    </div>
                  </div>

                  {/* Bottom 3 Stats / Specs */}
                  <div className="space-y-2 border-t border-line pt-3">
                    <p className="font-mono text-[11px] font-bold uppercase text-forest">
                      Bottom Highlights (3 Columns)
                    </p>
                    {[0, 1, 2].map((specIdx) => {
                      const pair = slide.specs[specIdx] ?? ["", ""];
                      return (
                        <div key={specIdx} className="grid grid-cols-2 gap-3">
                          <TextField
                            label={`Highlight #${specIdx + 1} Label`}
                            name={`h-spec-lbl-${idx}-${specIdx}`}
                            value={pair[0]}
                            onChange={(e) => {
                              const nextSpecs: [string, string][] = [...slide.specs];
                              nextSpecs[specIdx] = [(e.target as HTMLInputElement).value, pair[1]];
                              const next = [...config.heroSlides];
                              next[idx] = { ...slide, specs: nextSpecs };
                              setConfig({ ...config, heroSlides: next });
                            }}
                          />
                          <TextField
                            label={`Highlight #${specIdx + 1} Value`}
                            name={`h-spec-val-${idx}-${specIdx}`}
                            value={pair[1]}
                            onChange={(e) => {
                              const nextSpecs: [string, string][] = [...slide.specs];
                              nextSpecs[specIdx] = [pair[0], (e.target as HTMLInputElement).value];
                              const next = [...config.heroSlides];
                              next[idx] = { ...slide, specs: nextSpecs };
                              setConfig({ ...config, heroSlides: next });
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CIRCULAR SCROLL SLIDER */}
      {activeTab === "circular" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button type="button" variant="secondary" onClick={addCircularSlide}>
              + Add Circular Slide
            </Button>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {config.circularSlides.map((slide, idx) => {
              const defaultImg = DEFAULT_HOME_CONFIG.circularSlides[idx]?.image ?? "/images/print-craft.jpg";
              return (
                <div key={slide.id} className="space-y-4 rounded-sm border border-line bg-paper p-5">
                  <div className="flex items-center justify-between border-b border-line pb-2">
                    <span className="font-mono text-xs font-bold uppercase text-forest">
                      Circular Slide #{idx + 1}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...config.circularSlides];
                          next[idx] = { ...slide, image: defaultImg };
                          setConfig({ ...config, circularSlides: next });
                        }}
                        className="text-xs text-muted underline hover:text-forest"
                      >
                        Restore Default Image
                      </button>
                      {config.circularSlides.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfig({
                              ...config,
                              circularSlides: config.circularSlides.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-xs text-danger hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={slide.image}
                      alt={slide.alt}
                      className="h-20 w-20 shrink-0 rounded-full border border-line object-cover"
                    />
                    <div className="flex-1 space-y-2">
                      <label className="block text-xs font-medium text-forest">Upload Custom Image</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          handleImageUpload(
                            e.target.files?.[0],
                            (url) => {
                              const next = [...config.circularSlides];
                              next[idx] = { ...slide, image: url };
                              setConfig({ ...config, circularSlides: next });
                            },
                            {
                              previousUrl: slide.image,
                              label: `Circular Slide: ${slide.title}`,
                              targetKey: `circular:${slide.id}`,
                            },
                          )
                        }
                        className="block w-full text-xs text-muted file:mr-3 file:rounded-sm file:border-0 file:bg-sage-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest"
                      />
                      {getRecallUrl(`circular:${slide.id}`) && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleRecallForTarget(
                              `circular:${slide.id}`,
                              slide.image,
                              `Circular Slide: ${slide.title}`,
                              (url) => {
                                const next = [...config.circularSlides];
                                next[idx] = { ...slide, image: url };
                                setConfig({ ...config, circularSlides: next });
                              },
                            )
                          }
                          className="mt-1 rounded-sm border border-amber-400 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          ↩ Recall Previous (48h)
                        </button>
                      )}
                    </div>
                  </div>

                  <TextField
                    label="Or Image URL"
                    name={`c-img-${idx}`}
                    value={slide.image}
                    onChange={(e) => {
                      const next = [...config.circularSlides];
                      next[idx] = { ...slide, image: (e.target as HTMLInputElement).value };
                      setConfig({ ...config, circularSlides: next });
                    }}
                  />
                  <TextField
                    label="Slide Title"
                    name={`c-title-${idx}`}
                    value={slide.title}
                    onChange={(e) => {
                      const next = [...config.circularSlides];
                      next[idx] = { ...slide, title: (e.target as HTMLInputElement).value };
                      setConfig({ ...config, circularSlides: next });
                    }}
                  />
                  <TextField
                    label="Slide Subtitle"
                    name={`c-sub-${idx}`}
                    value={slide.subtitle}
                    onChange={(e) => {
                      const next = [...config.circularSlides];
                      next[idx] = { ...slide, subtitle: (e.target as HTMLInputElement).value };
                      setConfig({ ...config, circularSlides: next });
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: ECOSYSTEM CARDS */}
      {activeTab === "ecosystem" && (
        <div className="space-y-5">
          <div className="grid gap-4 rounded-sm border border-line bg-paper p-5 sm:grid-cols-2">
            <TextField
              label="Section Eyebrow"
              name="eco-eyebrow"
              value={config.ecosystemEyebrow}
              onChange={(e) => setConfig({ ...config, ecosystemEyebrow: (e.target as HTMLInputElement).value })}
            />
            <TextField
              label="Section Heading"
              name="eco-heading"
              value={config.ecosystemHeading}
              onChange={(e) => setConfig({ ...config, ecosystemHeading: (e.target as HTMLInputElement).value })}
            />
          </div>

          <div className="flex justify-end">
            <Button type="button" variant="secondary" onClick={addEcosystemCard}>
              + Add Ecosystem Card
            </Button>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {config.ecosystemCards.map((card, idx) => {
              const defaultImg = DEFAULT_HOME_CONFIG.ecosystemCards[idx]?.img ?? "/images/print-craft.jpg";
              return (
                <div key={card.id} className="space-y-3 rounded-sm border border-line bg-paper p-5">
                  <div className="flex items-center justify-between border-b border-line pb-2">
                    <span className="font-mono text-xs font-bold uppercase text-forest">
                      Ecosystem Card #{idx + 1}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...config.ecosystemCards];
                          next[idx] = { ...card, img: defaultImg };
                          setConfig({ ...config, ecosystemCards: next });
                        }}
                        className="text-xs text-muted underline hover:text-forest"
                      >
                        Restore Default Image
                      </button>
                      {config.ecosystemCards.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfig({
                              ...config,
                              ecosystemCards: config.ecosystemCards.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-xs text-danger hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.img}
                      alt={card.title}
                      className="h-16 w-24 shrink-0 rounded-sm border border-line object-cover"
                    />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handleImageUpload(
                          e.target.files?.[0],
                          (url) => {
                            const next = [...config.ecosystemCards];
                            next[idx] = { ...card, img: url };
                            setConfig({ ...config, ecosystemCards: next });
                          },
                          {
                            previousUrl: card.img,
                            label: `Ecosystem Card: ${card.title}`,
                            targetKey: `eco:${card.id}`,
                          },
                        )
                      }
                      className="block w-full text-xs text-muted file:mr-3 file:rounded-sm file:border-0 file:bg-sage-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest"
                    />
                    {getRecallUrl(`eco:${card.id}`) && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleRecallForTarget(
                            `eco:${card.id}`,
                            card.img,
                            `Ecosystem Card: ${card.title}`,
                            (url) => {
                              const next = [...config.ecosystemCards];
                              next[idx] = { ...card, img: url };
                              setConfig({ ...config, ecosystemCards: next });
                            },
                          )
                        }
                        className="mt-1 rounded-sm border border-amber-400 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        ↩ Recall Previous (48h)
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <TextField
                      label="Tag"
                      name={`eco-tag-${idx}`}
                      value={card.tag}
                      onChange={(e) => {
                        const next = [...config.ecosystemCards];
                        next[idx] = { ...card, tag: (e.target as HTMLInputElement).value };
                        setConfig({ ...config, ecosystemCards: next });
                      }}
                    />
                    <TextField
                      label="CTA Label"
                      name={`eco-cta-${idx}`}
                      value={card.cta}
                      onChange={(e) => {
                        const next = [...config.ecosystemCards];
                        next[idx] = { ...card, cta: (e.target as HTMLInputElement).value };
                        setConfig({ ...config, ecosystemCards: next });
                      }}
                    />
                  </div>
                  <TextField
                    label="Title"
                    name={`eco-title-${idx}`}
                    value={card.title}
                    onChange={(e) => {
                      const next = [...config.ecosystemCards];
                      next[idx] = { ...card, title: (e.target as HTMLInputElement).value };
                      setConfig({ ...config, ecosystemCards: next });
                    }}
                  />
                  <TextField
                    label="Subtitle"
                    name={`eco-sub-${idx}`}
                    value={card.subtitle}
                    onChange={(e) => {
                      const next = [...config.ecosystemCards];
                      next[idx] = { ...card, subtitle: (e.target as HTMLInputElement).value };
                      setConfig({ ...config, ecosystemCards: next });
                    }}
                  />
                  <div>
                    <label className="block text-xs font-medium text-forest">Description</label>
                    <textarea
                      rows={2}
                      value={card.text}
                      onChange={(e) => {
                        const next = [...config.ecosystemCards];
                        next[idx] = { ...card, text: e.target.value };
                        setConfig({ ...config, ecosystemCards: next });
                      }}
                      className="mt-1.5 w-full rounded-sm border border-line bg-ivory px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: WORKFLOW & FORMATS */}
      {activeTab === "workflow" && (
        <div className="space-y-6">
          <div className="space-y-4 rounded-sm border border-line bg-paper p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg text-forest">How It Works Steps</h3>
              <Button type="button" variant="secondary" onClick={addStepItem}>
                + Add Step
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Heading"
                name="how-heading"
                value={config.howHeading}
                onChange={(e) => setConfig({ ...config, howHeading: (e.target as HTMLInputElement).value })}
              />
              <TextField
                label="Subtitle"
                name="how-sub"
                value={config.howSubtitle}
                onChange={(e) => setConfig({ ...config, howSubtitle: (e.target as HTMLInputElement).value })}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {config.steps.map((step, idx) => (
                <div key={step.n + idx} className="space-y-2 rounded-sm border border-line p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-forest">Step {step.n}</span>
                    {config.steps.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfig({ ...config, steps: config.steps.filter((_, i) => i !== idx) })
                        }
                        className="text-xs text-danger hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <TextField
                    label="Step Title"
                    name={`step-t-${idx}`}
                    value={step.t}
                    onChange={(e) => {
                      const next = [...config.steps];
                      next[idx] = { ...step, t: (e.target as HTMLInputElement).value };
                      setConfig({ ...config, steps: next });
                    }}
                  />
                  <TextField
                    label="Step Description"
                    name={`step-d-${idx}`}
                    value={step.d}
                    onChange={(e) => {
                      const next = [...config.steps];
                      next[idx] = { ...step, d: (e.target as HTMLInputElement).value };
                      setConfig({ ...config, steps: next });
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 rounded-sm border border-line bg-paper p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg text-forest">Print &amp; Pass Formats (Marquee)</h3>
              <Button type="button" variant="secondary" onClick={addFormatItem}>
                + Add Format Item
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
              {config.formats.map((fmt, idx) => {
                const defaultImg = DEFAULT_HOME_CONFIG.formats[idx]?.img ?? "/temp/booklets.svg";
                return (
                  <div key={fmt.id} className="space-y-3 rounded-sm border border-line p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={fmt.img} alt={fmt.label} className="h-24 w-full rounded-sm border border-line object-cover" />
                    <TextField
                      label="Format Label"
                      name={`fmt-l-${idx}`}
                      value={fmt.label}
                      onChange={(e) => {
                        const next = [...config.formats];
                        next[idx] = { ...fmt, label: (e.target as HTMLInputElement).value };
                        setConfig({ ...config, formats: next });
                      }}
                    />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handleImageUpload(
                          e.target.files?.[0],
                          (url) => {
                            const next = [...config.formats];
                            next[idx] = { ...fmt, img: url };
                            setConfig({ ...config, formats: next });
                          },
                          {
                            previousUrl: fmt.img,
                            label: `Format Card: ${fmt.label}`,
                            targetKey: `fmt:${fmt.id}`,
                          },
                        )
                      }
                      className="block w-full text-[11px] text-muted file:mr-2 file:rounded-sm file:border-0 file:bg-sage-soft file:px-2 file:py-1 file:text-[11px] file:font-semibold file:text-forest"
                    />
                    {getRecallUrl(`fmt:${fmt.id}`) && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleRecallForTarget(
                            `fmt:${fmt.id}`,
                            fmt.img,
                            `Format Card: ${fmt.label}`,
                            (url) => {
                              const next = [...config.formats];
                              next[idx] = { ...fmt, img: url };
                              setConfig({ ...config, formats: next });
                            },
                          )
                        }
                        className="rounded-sm border border-amber-400 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        ↩ Recall (48h)
                      </button>
                    )}
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...config.formats];
                          next[idx] = { ...fmt, img: defaultImg };
                          setConfig({ ...config, formats: next });
                        }}
                        className="text-[11px] text-muted underline hover:text-forest"
                      >
                        Restore Default
                      </button>
                      {config.formats.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfig({ ...config, formats: config.formats.filter((_, i) => i !== idx) })
                          }
                          className="text-[11px] text-danger hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: PRINT SHOP E-COMMERCE PRODUCTS */}
      {activeTab === "products" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-sm border border-line bg-paper p-5">
            <div>
              <h3 className="font-display text-lg text-forest">Print Shop E-Commerce Products</h3>
              <p className="text-xs text-muted">
                Create custom print products with your own name, details, media, size variations, and color variations.
              </p>
            </div>
            <Button type="button" onClick={openNewProductModal}>
              + Add Custom Print Product
            </Button>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {products.map((prod, idx) => {
              const fallbackSvg = `/temp/${prod.slug}.svg`;
              const displayImg = prod.customImage || fallbackSvg;
              return (
                <div key={prod.slug + idx} className="space-y-3 rounded-sm border border-line bg-paper p-5">
                  <div className="flex items-center justify-between border-b border-line pb-2">
                    <span className="font-mono text-xs font-bold text-forest">/{prod.slug}</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setEditingProd({ index: idx, product: prod })}
                        className="text-xs font-semibold text-forest underline hover:text-accent"
                      >
                        Edit Variations &amp; Details
                      </button>
                      {products.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = products.filter((_, i) => i !== idx);
                            setProducts(next);
                            saveCustomProducts(next);
                          }}
                          className="text-xs text-danger hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={displayImg}
                      alt={prod.name}
                      className="h-16 w-24 shrink-0 rounded-sm border border-line bg-sage-soft object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate font-display text-base font-bold text-forest">{prod.name}</h4>
                      <p className="truncate text-xs text-muted">{prod.summary}</p>
                      <p className="mt-1 font-mono text-[11px] text-forest/75">
                        {prod.category} · From LKR {Math.round(prod.baseUnitMinor / 100)}/unit · {prod.sizes.length} sizes · {(prod.colors?.length ?? 0)} colors · {(prod.images?.length ?? 0) + (prod.customImage ? 1 : 0)} photos
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 6: OUR WORKS 3-ROW GALLERY */}
      {activeTab === "works" && (
        <div className="space-y-6">
          <div className="grid gap-4 rounded-sm border border-line bg-paper p-5 sm:grid-cols-3">
            <TextField
              label="Section Eyebrow"
              name="works-eyebrow"
              value={config.worksEyebrow}
              onChange={(e) =>
                setConfig({ ...config, worksEyebrow: (e.target as HTMLInputElement).value })
              }
            />
            <TextField
              label="Section Heading"
              name="works-heading"
              value={config.worksHeading}
              onChange={(e) =>
                setConfig({ ...config, worksHeading: (e.target as HTMLInputElement).value })
              }
            />
            <TextField
              label="Section Subtitle"
              name="works-subtitle"
              value={config.worksSubtitle}
              onChange={(e) =>
                setConfig({ ...config, worksSubtitle: (e.target as HTMLInputElement).value })
              }
            />
          </div>

          {([
            [1, "Row 1 — Moves Right →"],
            [2, "Row 2 (Middle) — Moves Left ← (Opposite)"],
            [3, "Row 3 — Moves Right →"],
          ] as [1 | 2 | 3, string][]).map(([rowNum, rowTitle]) => {
            const rowItems = (config.worksGallery ?? []).filter((w) => w.row === rowNum);
            return (
              <div key={rowNum} className="space-y-4 rounded-sm border border-line bg-paper p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
                  <div>
                    <h3 className="font-display text-lg text-forest">{rowTitle}</h3>
                    <p className="text-xs text-muted">
                      {rowItems.length} photo(s) · Rounded cards, auto-moving continuously + draggable manually.
                    </p>
                  </div>
                  <label className="cursor-pointer rounded-sm bg-forest px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-forest/90">
                    + Upload Photos to Row {rowNum}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={async (e) => {
                        const files = e.target.files;
                        if (!files || files.length === 0) return;
                        const added: WorkGalleryItem[] = [];
                        for (const f of Array.from(files)) {
                          try {
                            const { url } = await uploadMediaFile(f, "works");
                            added.push({
                              id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                              img: url,
                              title: f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
                              row: rowNum,
                            });
                          } catch {
                            // skip failed
                          }
                        }
                        if (added.length > 0) {
                          setConfig((prev) => ({
                            ...prev,
                            worksGallery: [...(prev.worksGallery ?? []), ...added],
                          }));
                          setToast({
                            msg: `Uploaded ${added.length} work photo(s) to Row ${rowNum}! Click "Save All Changes" to publish.`,
                            type: "success",
                          });
                        }
                      }}
                    />
                  </label>
                </div>

                {rowItems.length === 0 ? (
                  <p className="text-xs text-muted">No photos in Row {rowNum} yet. Upload photos above.</p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {rowItems.map((item) => (
                      <div key={item.id} className="space-y-2 rounded-sm border border-line bg-ivory/60 p-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.img}
                          alt={item.title || "Work photo"}
                          className="aspect-[16/10] w-full rounded-xl border border-line object-cover"
                        />
                        <input
                          value={item.title}
                          placeholder="Work title / caption"
                          onChange={(e) => {
                            const next = (config.worksGallery ?? []).map((w) =>
                              w.id === item.id ? { ...w, title: e.target.value } : w,
                            );
                            setConfig({ ...config, worksGallery: next });
                          }}
                          className="w-full rounded-sm border border-line bg-paper px-2.5 py-1 text-xs text-ink"
                        />
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <select
                            value={item.row}
                            onChange={(e) => {
                              const nextRow = Number(e.target.value) as 1 | 2 | 3;
                              const next = (config.worksGallery ?? []).map((w) =>
                                w.id === item.id ? { ...w, row: nextRow } : w,
                              );
                              setConfig({ ...config, worksGallery: next });
                            }}
                            aria-label="Move to row"
                            className="rounded-sm border border-line bg-paper px-2 py-1 text-xs text-ink"
                          >
                            <option value={1}>Row 1 (→)</option>
                            <option value={2}>Row 2 (←)</option>
                            <option value={3}>Row 3 (→)</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              void trashPreviousImage(item.img, `Our Works: ${item.title || "Photo"}`).then(
                                (items) => {
                                  if (items.length > 0) setTrashedImages(items);
                                },
                              );
                              setConfig({
                                ...config,
                                worksGallery: (config.worksGallery ?? []).filter((w) => w.id !== item.id),
                              });
                            }}
                            className="text-danger hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 7: BRAND LOGO & SHOP INFO */}
      {activeTab === "shop" && (
        <div className="space-y-6 rounded-sm border border-line bg-paper p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
            <div>
              <h3 className="font-display text-lg text-forest">Brand Logo &amp; Shop Details</h3>
              <p className="text-xs text-muted">
                Updates the header logo, footer, contact page, and WhatsApp order links across the entire site.
              </p>
            </div>
            {config.shop.logoUrl && (
              <button
                type="button"
                onClick={() => setConfig({ ...config, shop: { ...config.shop, logoUrl: "" } })}
                className="text-xs text-muted underline hover:text-forest"
              >
                Restore Default Text Logo
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-5 rounded-sm border border-line bg-ivory/60 p-4">
            {config.shop.logoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={config.shop.logoUrl}
                alt="Custom logo preview"
                className="h-14 max-w-[180px] rounded-sm border border-line bg-[#161618] p-2 object-contain"
              />
            ) : (
              <div className="flex h-14 items-center rounded-sm bg-[#161618] px-5 font-display text-lg tracking-[0.18em] text-white">
                {config.shop.brandName}
              </div>
            )}
            <div className="flex-1 space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-forest">
                Upload Custom Logo (PNG, SVG, WEBP)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) =>
                  handleImageUpload(
                    e.target.files?.[0],
                    (url) =>
                      setConfig({ ...config, shop: { ...config.shop, logoUrl: url } }),
                    {
                      previousUrl: config.shop.logoUrl,
                      label: "Brand Logo",
                      targetKey: "shop:logo",
                    },
                  )
                }
                className="block w-full text-xs text-muted file:mr-3 file:rounded-sm file:border-0 file:bg-forest file:px-3 py-1.5 file:text-xs file:font-semibold file:text-white"
              />
              {getRecallUrl("shop:logo") && (
                <button
                  type="button"
                  onClick={() =>
                    void handleRecallForTarget(
                      "shop:logo",
                      config.shop.logoUrl,
                      "Brand Logo",
                      (url) => setConfig({ ...config, shop: { ...config.shop, logoUrl: url } }),
                    )
                  }
                  className="mt-1 rounded-sm border border-amber-400 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  ↩ Recall Previous Logo (48h)
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Brand Name"
              name="shop-brand"
              value={config.shop.brandName}
              onChange={(e) =>
                setConfig({
                  ...config,
                  shop: { ...config.shop, brandName: (e.target as HTMLInputElement).value },
                })
              }
            />
            <TextField
              label="Logo Image URL (optional)"
              name="shop-logo-url"
              placeholder="https://... or leave blank for text logo"
              value={config.shop.logoUrl}
              onChange={(e) =>
                setConfig({
                  ...config,
                  shop: { ...config.shop, logoUrl: (e.target as HTMLInputElement).value },
                })
              }
            />
            <TextField
              label="Phone Number"
              name="shop-phone"
              value={config.shop.phone}
              onChange={(e) =>
                setConfig({
                  ...config,
                  shop: { ...config.shop, phone: (e.target as HTMLInputElement).value },
                })
              }
            />
            <TextField
              label="WhatsApp Number (digits only, e.g. 94771234567)"
              name="shop-wa"
              value={config.shop.whatsappNumber}
              onChange={(e) =>
                setConfig({
                  ...config,
                  shop: { ...config.shop, whatsappNumber: (e.target as HTMLInputElement).value },
                })
              }
            />
            <TextField
              label="Email Address"
              name="shop-email"
              type="email"
              value={config.shop.email}
              onChange={(e) =>
                setConfig({
                  ...config,
                  shop: { ...config.shop, email: (e.target as HTMLInputElement).value },
                })
              }
            />
            <TextField
              label="Opening Hours"
              name="shop-hours"
              value={config.shop.hours}
              onChange={(e) =>
                setConfig({
                  ...config,
                  shop: { ...config.shop, hours: (e.target as HTMLInputElement).value },
                })
              }
            />
          </div>

          <TextField
            label="Shop Address"
            name="shop-address"
            value={config.shop.address}
            onChange={(e) =>
              setConfig({
                ...config,
                shop: { ...config.shop, address: (e.target as HTMLInputElement).value },
              })
            }
          />

          <div>
            <label className="block text-xs font-medium text-forest">Footer Brand Tagline</label>
            <textarea
              rows={2}
              value={config.shop.tagline}
              onChange={(e) =>
                setConfig({
                  ...config,
                  shop: { ...config.shop, tagline: e.target.value },
                })
              }
              className="mt-1.5 w-full rounded-sm border border-line bg-ivory px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* 48-Hour Replaced Image Recovery Bin */}
      {trashedImages.length > 0 && (
        <div className="space-y-4 rounded-sm border border-amber-300 bg-amber-50/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-forest">
                Recently Replaced Images (48-Hour Recovery Bin)
              </h3>
              <p className="text-xs text-muted">
                Old R2 images are kept for 48 hours so you can recall them, then automatically deleted from your Cloudflare R2 storage to save space.
              </p>
            </div>
            <span className="rounded-full bg-amber-200/70 px-3 py-1 font-mono text-[11px] font-semibold text-amber-900">
              {trashedImages.length} waiting for auto-delete
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {trashedImages.map((item) => {
              const msLeft = Math.max(0, new Date(item.expiresAt).getTime() - Date.now());
              const hrsLeft = Math.floor(msLeft / (1000 * 60 * 60));
              const minsLeft = Math.floor((msLeft % (1000 * 60 * 60)) / (1000 * 60));
              return (
                <div key={item.id} className="flex items-center gap-3 rounded-sm border border-line bg-paper p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt={item.label}
                    className="h-14 w-16 shrink-0 rounded-sm border border-line object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-forest">{item.label}</p>
                    <p className="font-mono text-[10px] text-amber-700">
                      Deletes in {hrsLeft}h {minsLeft}m
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const { items } = await recallTrashedImage({ id: item.id });
                          setTrashedImages(items);
                          if (typeof navigator !== "undefined" && navigator.clipboard) {
                            void navigator.clipboard.writeText(item.url);
                          }
                          setToast({
                            msg: `Recalled "${item.label}" from 48h trash & copied URL to clipboard.`,
                            type: "success",
                          });
                        }}
                        className="rounded-sm border border-amber-400 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        ↩ Recall &amp; Copy URL
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const items = await deleteTrashedImageNow(item.id);
                          setTrashedImages(items);
                          setToast({ msg: "Permanently deleted from R2 storage.", type: "success" });
                        }}
                        className="text-[11px] text-danger hover:underline"
                      >
                        Delete Now
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === "testimonials" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-line bg-paper p-5">
            <div>
              <h3 className="font-display text-xl text-forest">
                Footer Auto-Scrolling Comment Cards
              </h3>
              <p className="mt-1 text-xs text-muted">
                These cards with circular photos scroll automatically in the site footer. Only admins can add or edit them.
              </p>
            </div>
            <Button type="button" onClick={addTestimonialCard}>
              + Add Comment Card
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {(config.testimonials ?? []).map((item, idx) => (
              <div
                key={item.id}
                className="space-y-3 rounded-sm border border-line bg-paper p-4"
              >
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl || "/images/hero-main.jpg"}
                      alt={item.name}
                      className="h-11 w-11 rounded-full border border-line object-cover"
                    />
                    <span className="text-xs font-semibold uppercase tracking-wider text-forest">
                      Card #{idx + 1}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        testimonials: (config.testimonials ?? []).filter((x) => x.id !== item.id),
                      })
                    }
                    className="text-xs font-medium text-danger hover:underline"
                  >
                    Remove
                  </button>
                </div>

                <TextField
                  label="Client Name / Title"
                  name={`testimonial-name-${item.id}`}
                  value={item.name}
                  onChange={(e) => {
                    const next = [...(config.testimonials ?? [])];
                    next[idx] = { ...item, name: e.target.value };
                    setConfig({ ...config, testimonials: next });
                  }}
                />

                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">
                    Comment / Review
                  </label>
                  <textarea
                    rows={3}
                    value={item.comment}
                    onChange={(e) => {
                      const next = [...(config.testimonials ?? [])];
                      next[idx] = { ...item, comment: e.target.value };
                      setConfig({ ...config, testimonials: next });
                    }}
                    className="w-full rounded-sm border border-line bg-white px-3 py-2 text-sm text-forest"
                  />
                </div>

                <TextField
                  label="Bottom Pill Label"
                  name={`testimonial-badge-${item.id}`}
                  value={item.badge}
                  onChange={(e) => {
                    const next = [...(config.testimonials ?? [])];
                    next[idx] = { ...item, badge: e.target.value };
                    setConfig({ ...config, testimonials: next });
                  }}
                />

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-forest">
                    Circular Image (Upload or URL)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const uploaded = await uploadMediaFile(file, "media");
                        const next = [...(config.testimonials ?? [])];
                        next[idx] = { ...item, imageUrl: uploaded.url };
                        setConfig({ ...config, testimonials: next });
                        setToast({ msg: "Card image uploaded! Click Save Changes to publish.", type: "success" });
                      } catch (err) {
                        setToast({
                          msg: err instanceof Error ? err.message : "Upload failed.",
                          type: "error",
                        });
                      }
                    }}
                    className="block w-full text-xs text-muted file:mr-3 file:rounded-sm file:border-0 file:bg-forest file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                  />
                  <input
                    type="url"
                    value={item.imageUrl}
                    onChange={(e) => {
                      const next = [...(config.testimonials ?? [])];
                      next[idx] = { ...item, imageUrl: e.target.value };
                      setConfig({ ...config, testimonials: next });
                    }}
                    placeholder="/images/hero-main.jpg or https://..."
                    className="w-full rounded-sm border border-line bg-white px-3 py-1.5 text-xs text-forest"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {editingProd && (
        <ProductEditorModal
          initialProduct={editingProd.product}
          isNew={editingProd.index === null}
          onSave={handleSaveModalProduct}
          onClose={() => setEditingProd(null)}
        />
      )}
    </div>
  );
}
