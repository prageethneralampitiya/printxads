"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Placeholder } from "@/components/Placeholder";
import { Reveal } from "@/components/Reveal";
import { useHomeConfig } from "@/lib/home-config";
import { UI_COPY, useLang } from "@/lib/i18n";
import { useCustomProducts } from "@/lib/products-store";

export function HomeSections() {
  const config = useHomeConfig();
  const products = useCustomProducts();
  const [lang] = useLang();
  const tr = UI_COPY[lang].sections;
  const prodTr = UI_COPY[lang].printShop.products;

  // Combine live Print Shop products + any custom format cards so newly added products always appear
  const formatStripItems = useMemo(() => {
    const productItems = products.map((p) => {
      const tName = (lang !== "en" && prodTr[p.slug]?.name) || p.name;
      return {
        id: `prod-${p.slug}`,
        href: `/print/${p.slug}`,
        label: tName,
        img: p.customImage || p.images?.[0] || `/temp/${p.slug}.svg`,
      };
    });
    const productSlugs = new Set(products.map((p) => p.slug.toLowerCase()));
    const extraFormats = config.formats
      .filter((f) => !productSlugs.has(f.id.toLowerCase()))
      .map((f) => ({
        id: `fmt-${f.id}`,
        href: "/print",
        label: (lang !== "en" && tr.formats[f.id]) || f.label,
        img: f.img,
      }));
    const combined = [...productItems, ...extraFormats];
    return combined.length > 0 ? combined : productItems;
  }, [products, config.formats, lang, prodTr, tr.formats]);

  const ecosystemEyebrow = (lang !== "en" && tr.ecosystemEyebrow) || config.ecosystemEyebrow;
  const ecosystemHeading = (lang !== "en" && tr.ecosystemHeading) || config.ecosystemHeading;
  const howEyebrow = (lang !== "en" && tr.howEyebrow) || config.howEyebrow;
  const howHeading = (lang !== "en" && tr.howHeading) || config.howHeading;
  const howSubtitle = (lang !== "en" && tr.howSubtitle) || config.howSubtitle;
  const formatsEyebrow = (lang !== "en" && tr.formatsEyebrow) || config.formatsEyebrow;
  const formatsHeading = (lang !== "en" && tr.formatsHeading) || config.formatsHeading;

  return (
    <>
      {/* Four Core Platforms Showcase */}
      <section className="container-x py-20 md:py-28" aria-labelledby="services-h">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#a799ff]">
              <span className="h-2 w-2 rounded-full bg-[#5b46f6] shadow-[0_0_10px_#5b46f6]" />
              {ecosystemEyebrow}
            </p>
            <h2 id="services-h" className="mt-2 font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
              {ecosystemHeading}
            </h2>
          </div>
        </div>

        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.18em] text-white/45 sm:hidden">
          {tr.swipeHint}
        </p>

        <div
          className={`mt-4 flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 -mx-5 px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:mt-10 sm:grid sm:overflow-visible sm:px-0 sm:pb-0 sm:grid-cols-2 md:grid-cols-3 ${
            config.ecosystemCards.length >= 5 ? "lg:grid-cols-5" : "sm:gap-6 lg:grid-cols-4"
          }`}
        >
          {config.ecosystemCards.map((rawCard, i) => {
            const cTr =
              lang !== "en"
                ? tr.ecosystemCards[rawCard.id] ??
                  (rawCard.title.toLowerCase().includes("creative printing") ||
                  rawCard.title.toLowerCase().includes("personal gifts")
                    ? tr.ecosystemCards["eco-1796407952083"]
                    : undefined)
                : undefined;
            const s = cTr
              ? {
                  ...rawCard,
                  tag: cTr.tag,
                  title: cTr.title,
                  subtitle: cTr.subtitle,
                  text: cTr.text,
                  cta: rawCard.cta ? cTr.cta : "",
                }
              : rawCard;
            return (
            <Reveal
              key={s.id}
              delay={i * 70}
              className="glass-panel glow-card group flex w-[80vw] max-w-[300px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl sm:w-auto sm:max-w-none"
            >
              <div className="relative overflow-hidden">
                <Placeholder
                  src={s.img}
                  label={s.title}
                  className="aspect-[16/10] border-0 border-b border-white/10 transition-transform duration-500 group-hover:scale-105"
                />
                <span
                  className="pointer-events-none absolute -bottom-10 -right-10 h-28 w-28 rounded-full blur-2xl transition-opacity duration-500 opacity-50 group-hover:opacity-90"
                  style={{ backgroundColor: s.glow }}
                  aria-hidden="true"
                />
              </div>
              <div className={`flex flex-1 flex-col ${config.ecosystemCards.length >= 5 ? "p-4 xl:p-5" : "p-6"}`}>
                <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: s.dot }} />
                  {s.tag}
                </p>
                <h3 className="mt-2 font-display text-xl font-bold text-white">{s.title}</h3>
                <p className="mt-1 text-xs text-white/60">{s.subtitle}</p>
                <p className="mt-3 flex-1 text-xs leading-relaxed text-white/75">{s.text}</p>
                {s.cta?.trim() && (
                  <Link
                    href={s.href}
                    className="mt-5 inline-flex items-center gap-1.5 self-start text-xs font-semibold uppercase tracking-wider text-[#a799ff] transition-colors group-hover:text-white"
                  >
                    <span>{s.cta}</span>
                    <span className="transition-transform group-hover:translate-x-1">→</span>
                  </Link>
                )}
              </div>
            </Reveal>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="relative overflow-hidden border-y border-white/10 bg-[#16161a]" aria-labelledby="how-h">
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full blur-[130px] opacity-20"
          style={{ backgroundColor: "#5b46f6" }}
          aria-hidden="true"
        />
        <div className="container-x relative z-10 grid gap-10 py-20 md:grid-cols-[1fr_2fr] md:py-28">
          <div className="md:sticky md:top-28 md:self-start">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#a799ff]">
              {howEyebrow}
            </p>
            <h2 id="how-h" className="mt-2 font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
              {howHeading}
            </h2>
            <p className="mt-3 text-white/70">{howSubtitle}</p>
          </div>
          <ol className="space-y-4">
            {config.steps.map((rawStep, i) => {
              const sTr = lang !== "en" ? tr.steps[rawStep.n] : undefined;
              const s = sTr ? { ...rawStep, t: sTr.t, d: sTr.d } : rawStep;
              return (
              <Reveal
                as="li"
                key={s.n}
                delay={i * 60}
                className="glass-panel glow-card flex items-start gap-6 rounded-2xl p-6"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#5b46f6]/20 font-mono text-sm font-bold text-[#a799ff] ring-1 ring-[#5b46f6]/40">
                  {s.n}
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-white">{s.t}</h3>
                  <p className="mt-1 text-sm text-white/70">{s.d}</p>
                </div>
              </Reveal>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Print & Pass Formats — Seamless Horizontal Auto-Scroll */}
      <section className="py-20 md:py-28 overflow-hidden" aria-labelledby="work-h">
        <div className="container-x flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#2dd4bf]">
              {formatsEyebrow}
            </p>
            <h2 id="work-h" className="mt-2 font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
              {formatsHeading}
            </h2>
          </div>
          <Link href="/print" className="text-xs font-semibold uppercase tracking-widest text-[#a799ff] hover:text-white">
            {tr.exploreAllProducts}
          </Link>
        </div>

        <div className="marquee-viewport marquee-mask mt-10 w-full overflow-hidden py-3">
          <div className="marquee-track gap-5 pr-5">
            {[...formatStripItems, ...formatStripItems, ...formatStripItems, ...formatStripItems].map((item, i) => (
              <Link
                key={`${item.id}-${i}`}
                href={item.href}
                aria-hidden={i >= formatStripItems.length}
                tabIndex={i >= formatStripItems.length ? -1 : undefined}
                className="glass-panel glow-card group w-56 shrink-0 overflow-hidden rounded-2xl p-3 sm:w-64"
              >
                <Placeholder
                  src={item.img}
                  label={item.label}
                  className="aspect-square rounded-xl border-white/10 bg-[#1a1a22] transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <p className="mt-3 px-1 text-sm font-semibold text-white">{item.label}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
