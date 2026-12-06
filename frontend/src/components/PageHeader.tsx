"use client";

import { UI_COPY, useLang } from "@/lib/i18n";

export function PageHeader({
  eyebrow,
  title,
  children,
  i18nSection,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
  i18nSection?: "printShop" | "events" | "invitations" | "contact" | "track";
}) {
  const [lang] = useLang();
  const tr =
    lang !== "en" && i18nSection
      ? i18nSection === "printShop"
        ? UI_COPY[lang].printShop
        : UI_COPY[lang].pages[i18nSection]
      : undefined;

  const displayEyebrow = tr?.eyebrow || eyebrow;
  const displayTitle = tr?.title || title;
  const displaySubtitle = tr?.subtitle || children;

  return (
    <section className="bg-radial-stage relative overflow-hidden border-b border-white/10 text-white">
      {/* Curved circular accent overlay matching the Circular Slider theme */}
      <div
        className="pointer-events-none absolute -top-[25%] -right-[10%] h-[150%] w-[52%] rounded-full"
        style={{ background: "rgba(118, 98, 255, 0.28)" }}
        aria-hidden="true"
      />
      <div className="container-x relative z-10 py-14 md:py-20">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-white/90 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[#a799ff]" aria-hidden="true" />
          {displayEyebrow}
        </span>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-tight tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.35)] md:text-5xl">
          {displayTitle}
        </h1>
        {displaySubtitle ? <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80 md:text-lg">{displaySubtitle}</p> : null}
      </div>
    </section>
  );
}
