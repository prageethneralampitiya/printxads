"use client";

import Link from "next/link";
import { Placeholder } from "@/components/Placeholder";
import { Reveal } from "@/components/Reveal";
import { useHomeConfig } from "@/lib/home-config";

export function HomeSections() {
  const config = useHomeConfig();

  return (
    <>
      {/* Four Core Platforms Showcase */}
      <section className="container-x py-20 md:py-28" aria-labelledby="services-h">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#a799ff]">
              <span className="h-2 w-2 rounded-full bg-[#5b46f6] shadow-[0_0_10px_#5b46f6]" />
              {config.ecosystemEyebrow}
            </p>
            <h2 id="services-h" className="mt-2 font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
              {config.ecosystemHeading}
            </h2>
          </div>
          <Link
            href="/studio"
            className="rounded-full border border-[#6d4aff] px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-white transition-all hover:bg-[#5b46f6] hover:shadow-[0_0_24px_rgba(91,70,246,0.45)]"
          >
            Launch Interactive Studio
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {config.ecosystemCards.map((s, i) => (
            <Reveal
              key={s.id}
              delay={i * 70}
              className="glass-panel glow-card group flex flex-col overflow-hidden rounded-2xl"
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
              <div className="flex flex-1 flex-col p-6">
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
          ))}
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
              {config.howEyebrow}
            </p>
            <h2 id="how-h" className="mt-2 font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
              {config.howHeading}
            </h2>
            <p className="mt-3 text-white/70">{config.howSubtitle}</p>
          </div>
          <ol className="space-y-4">
            {config.steps.map((s, i) => (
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
            ))}
          </ol>
        </div>
      </section>

      {/* Print & Pass Formats — Seamless Horizontal Auto-Scroll */}
      <section className="py-20 md:py-28 overflow-hidden" aria-labelledby="work-h">
        <div className="container-x flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#2dd4bf]">
              {config.formatsEyebrow}
            </p>
            <h2 id="work-h" className="mt-2 font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
              {config.formatsHeading}
            </h2>
          </div>
          <Link href="/print" className="text-xs font-semibold uppercase tracking-widest text-[#a799ff] hover:text-white">
            Explore all products →
          </Link>
        </div>

        <div className="marquee-viewport marquee-mask mt-10 w-full overflow-hidden py-3">
          <div className="marquee-track gap-5 pr-5">
            {[...config.formats, ...config.formats, ...config.formats, ...config.formats].map((f, i) => (
              <Link
                key={`${f.id}-${i}`}
                href="/print"
                aria-hidden={i >= config.formats.length}
                tabIndex={i >= config.formats.length ? -1 : undefined}
                className="glass-panel glow-card group w-56 shrink-0 overflow-hidden rounded-2xl p-3 sm:w-64"
              >
                <Placeholder
                  src={f.img}
                  label={f.label}
                  className="aspect-square rounded-xl border-white/10 bg-[#1a1a22] transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <p className="mt-3 px-1 text-sm font-semibold text-white">{f.label}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
