import { ArrowRight, Play } from "lucide-react";

import { Eyebrow } from "./brand";
import { SOFT_EDGE } from "./hooks";
import type { WatchFamily } from "./watches";

const fade = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as React.CSSProperties;

export function Hero({ scrollY }: { scrollY: number }) {
  const p = Math.min(scrollY, 900);

  return (
    <section
      id="top"
      className="grain relative h-[100svh] max-h-[1080px] min-h-[680px] overflow-hidden bg-ink"
    >
      {/* Atmosphere */}
      <div className="pointer-events-none absolute inset-0 light:hidden bg-[radial-gradient(ellipse_60%_70%_at_70%_45%,oklch(0.3_0.02_70/0.55),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-background to-transparent" />

      {/* Watch + eclipse ring */}
      <div
        className="absolute right-[-18%] top-[8%] h-[92%] w-[95%] sm:right-[-8%] sm:w-[70%] lg:right-[-2%] lg:top-[4%] lg:w-[58%]"
        style={{ transform: `translateY(${p * 0.22}px) scale(${1 + p * 0.0002})` }}
      >
        <div className="absolute left-1/2 top-1/2 aspect-square w-[86%] -translate-x-1/2 -translate-y-1/2">
          <div className="animate-orbit absolute inset-0 rounded-full border border-gold/25">
            <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-gold-soft shadow-[0_0_24px_6px_oklch(0.86_0.05_75/0.7)]" />
          </div>
          <div className="animate-orbit-rev absolute inset-[9%] rounded-full border border-dashed border-foreground/10" />
          <div className="absolute inset-[-4%] rounded-full bg-[conic-gradient(from_200deg,transparent_0deg,oklch(0.82_0.07_70/0.45)_40deg,transparent_90deg)] opacity-70 blur-[2px] [mask:radial-gradient(circle,transparent_69%,black_70%,black_71%,transparent_72%)]" />
        </div>
        <img
          src="/skeleton-editorial.jpg"
          alt="AGHORIX Chronos Skeletal automatic watch"
          fetchPriority="high"
          className="soft-edge animate-float relative h-full w-full object-contain brightness-[0.92] contrast-[1.08] light:absolute light:inset-0 light:m-auto light:aspect-square light:h-auto light:w-[74%] light:rounded-full light:object-cover light:shadow-[0_60px_120px_-30px_rgb(0_0_0/0.55)]"
          style={SOFT_EDGE}
        />
      </div>

      {/* Copy */}
      <div
        className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-center px-6 pb-28 pt-32 md:px-10"
        style={{ opacity: 1 - p / 700, transform: `translateY(${p * -0.12}px)` }}
      >
        <div data-reveal style={fade(100)}>
          <Eyebrow>Collection MMXXVI</Eyebrow>
        </div>
        <h1 className="mt-8 font-display font-light leading-[0.92] tracking-[0.02em]">
          <span data-reveal style={fade(200)} className="block text-[clamp(3rem,8vw,7.25rem)]">
            ENGINEERED
          </span>
          <span
            data-reveal
            style={fade(350)}
            className="text-gold-gradient block text-[clamp(3rem,8vw,7.25rem)]"
          >
            BEYOND TIME.
          </span>
        </h1>
        <p
          data-reveal
          style={fade(500)}
          className="mt-8 max-w-md text-base font-light text-foreground/80 md:text-lg"
        >
          Precision is not an accident. It is a discipline.
        </p>
        <div data-reveal style={fade(650)} className="mt-12 flex flex-wrap items-center gap-8">
          <a
            href="#collection"
            className="group inline-flex items-center gap-4 rounded-full bg-gold px-8 py-4 text-[11px] font-medium uppercase tracking-[0.25em] text-on-gold shadow-[0_10px_40px_-10px_oklch(0.78_0.07_70/0.7)] transition hover:bg-gold-soft"
          >
            Explore the collection
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </a>
          <a
            href="#story"
            className="group inline-flex items-center gap-4 text-[11px] uppercase tracking-[0.25em] text-foreground"
          >
            Discover AGHORIX
            <span className="grid h-10 w-10 place-items-center rounded-full border border-foreground/30 transition group-hover:border-gold group-hover:text-gold-ink">
              <Play className="h-3.5 w-3.5 fill-current" />
            </span>
          </a>
        </div>
      </div>

      <a
        href="#series"
        className="absolute bottom-20 left-6 z-10 hidden items-center gap-4 text-[10px] uppercase tracking-[0.3em] text-foreground/70 md:left-10 md:flex"
      >
        <span className="relative h-9 w-5 rounded-full border border-foreground/40">
          <span className="animate-scroll-dot absolute left-1/2 top-1.5 h-1.5 w-0.5 -translate-x-1/2 rounded-full bg-gold" />
        </span>
        Scroll to explore
      </a>
    </section>
  );
}

const TILES: { family: WatchFamily | null; title: string; sub: string; images: string[] }[] = [
  { family: "Automatic", title: "Obsidian", sub: "Automatic.", images: ["/black-tonneau.jpg"] },
  { family: "Jewellery", title: "Lumière", sub: "Jewellery.", images: ["/violet-dial.jpg"] },
  {
    family: null,
    title: "All",
    sub: "Watches.",
    images: ["/gold-black.jpg", "/blue-elegance.jpg", "/crystal-silver.jpg"],
  },
];

/** Three tiles that overlap the bottom of the hero and jump into a filtered collection. */
export function SeriesTiles({ onPick }: { onPick: (f: WatchFamily | null) => void }) {
  return (
    <section id="series" className="relative z-20 -mt-6 px-6 md:-mt-10 md:px-10">
      <div className="mx-auto grid max-w-[1440px] gap-4 md:grid-cols-3 md:gap-5">
        {TILES.map((t, i) => (
          <button
            key={t.title}
            onClick={() => onPick(t.family)}
            data-reveal
            style={fade(i * 140)}
            className="group relative aspect-[4/3] overflow-hidden bg-card text-left shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)] light:rounded-[2rem] md:aspect-[5/4]"
          >
            {t.images.length === 1 ? (
              <img
                src={t.images[0]}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover object-[50%_45%] transition-transform duration-[1.4s] ease-out group-hover:scale-110"
              />
            ) : (
              <div className="absolute inset-0 flex">
                {t.images.map((src, k) => (
                  <img
                    key={src}
                    src={src}
                    alt=""
                    loading="lazy"
                    className="h-full w-1/3 object-cover transition-transform duration-[1.4s] ease-out group-hover:scale-110"
                    style={{ transitionDelay: `${k * 80}ms` }}
                  />
                ))}
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/20 to-transparent" />
            <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_22px,oklch(1_0_0/0.025)_22px_23px)]" />
            <div className="absolute left-8 top-8 text-white">
              <p className="font-display text-3xl font-light leading-tight">{t.title}</p>
              <p className="font-display text-3xl font-light italic leading-tight text-gold-soft">
                {t.sub}
              </p>
            </div>
            <span className="absolute bottom-8 left-8 flex items-center gap-3 text-[10px] uppercase tracking-[0.3em] text-white/80">
              <span className="h-px w-8 bg-white/80 transition-all duration-500 group-hover:w-16 group-hover:bg-gold" />
              Discover
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
