import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  ENQUIRY_EMAIL,
  WATCHES,
  WHATSAPP_NUMBER,
  formatPrice,
  type CollectionFilter,
  type Watch,
} from "./watches";
import { GmailIcon, SocialIcons, WHATSAPP_BG, WhatsAppIcon } from "./social";
import { TONE_TEXT, WatchStage, WATCH_SHADOW, cutout, type Tone } from "./Stage";
import { DEFAULT_CONTENT, HERO_ORDER, SHOWCASE, showcaseWatch } from "./shop-content";

/** The hero's watches, in the order set on the admin panel's Site content page. */
const heroSlides = () => {
  const out = HERO_ORDER.map((id) => WATCHES.find((w) => w.id === id && !w.hidden)).filter(
    (w): w is Watch => !!w,
  );
  return out.length >= 3 ? out : WATCHES.filter((w) => !w.hidden);
};
const AUTOPLAY_MS = 3000;

const orderUrl = (w: Watch) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hi AG HORIX, I'd like to order the ${w.name} (${formatPrice(w.price)}). Is it available?`,
  )}`;

/**
 * Showcase hero: three real watches on a split peach / grey / charcoal stage.
 * The centre piece is the featured one; arrows, swipe, keys and autoplay rotate the line-up.
 * Autoplay stops for good once the visitor takes control, and can be paused at any time.
 */
export function Hero({ onView }: { onView: (w: Watch, from?: Element | null) => void }) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const touchX = useRef<number | null>(null);
  const SLIDES = heroSlides();
  const n = SLIDES.length;
  const step = useCallback((dir: 1 | -1) => setActive((a) => (a + dir + n) % n), [n]);
  /** A deliberate move by the visitor: change slide and hand them control. */
  const go = (dir: 1 | -1) => {
    setPlaying(false);
    step(dir);
  };

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing || hovered) return;
    const id = window.setTimeout(() => step(1), AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [active, playing, hovered, step]);

  const current = SLIDES[active]!;
  /** On phones the button sits on the always-dark field, from tablets up on the stage circle. */
  const pause = (onField: boolean) => (
    <button
      type="button"
      onClick={() => setPlaying((p) => !p)}
      aria-label={playing ? "Pause the slideshow" : "Play the slideshow"}
      className={cn(
        "grid h-11 w-11 place-items-center rounded-full border border-current/30 transition hover:border-current",
        onField ? "text-white" : "text-[var(--on-stage)]",
      )}
    >
      {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
    </button>
  );

  return (
    <section
      id="top"
      aria-roledescription="carousel"
      aria-label="Featured AG HORIX watches"
      className="relative isolate h-[100svh] min-h-[680px] overflow-hidden bg-hero-field text-white"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        const end = e.changedTouches[0]?.clientX;
        touchX.current = null;
        if (start == null || end == null || Math.abs(end - start) < 40) return;
        go(end < start ? 1 : -1);
      }}
    >
      {/* Stage: two matching circles, peach in the light theme and silver-graphite in the dark. */}
      <div
        aria-hidden="true"
        className="hero-circle stage-circle-warm absolute top-1/2 rounded-full"
        style={{ left: "calc(37% - var(--hero-d))" }}
      />
      <div
        aria-hidden="true"
        className="hero-circle stage-circle-cool absolute top-1/2 rounded-full"
        style={{ right: "calc(37% - var(--hero-d))" }}
      />

      {/* Soft spotlight so dark straps keep their edge against the dark field. */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-[44%] aspect-square h-[85%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,oklch(0.5_0_0/0.55),transparent)]"
      />

      {/* Watches */}
      <div className="absolute inset-x-0 top-[16%] bottom-[42%] md:top-[14%] md:bottom-[30%]">
        {SLIDES.map((w, i) => {
          let off = i - active;
          if (off > n / 2) off -= n;
          if (off < -n / 2) off += n;
          const visible = Math.abs(off) <= 1;
          return (
            <button
              key={w.id}
              type="button"
              tabIndex={visible ? 0 : -1}
              aria-hidden={!visible}
              aria-label={off === 0 ? `View ${w.name}` : `Show ${w.name}`}
              onClick={(e) =>
                off === 0 ? onView(w, e.currentTarget.querySelector("img")) : go(off < 0 ? -1 : 1)
              }
              className={cn(
                "hero-slide absolute left-1/2 top-0 h-full w-max outline-none",
                off === 0 ? "z-30" : "z-20",
                !visible && "pointer-events-none",
              )}
              style={{
                transform: `translateX(calc(-50% + ${off} * var(--hero-gap))) scale(${off === 0 ? 1 : 0.78})`,
                opacity: visible ? 1 : 0,
              }}
            >
              <img
                src={cutout(w.image)}
                alt={off === 0 ? w.name : ""}
                draggable={false}
                fetchPriority={Math.abs(off) <= 1 ? "high" : "low"}
                className={cn("h-full w-auto max-w-none select-none object-contain", WATCH_SHADOW)}
              />
            </button>
          );
        })}
      </div>

      {/* Arrows, each led by a hairline as in the reference layout */}
      <div className="absolute inset-x-3 top-[37%] z-40 flex -translate-y-1/2 items-center justify-between md:inset-x-[6%] md:top-[44%]">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous watch"
          className="group flex items-center gap-4 p-1"
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--on-stage)] text-[var(--stage-peach)] transition-transform duration-500 ease-out-expo group-hover:-translate-x-1">
            <ChevronLeft className="h-5 w-5" />
          </span>
          <span className="hidden h-px w-24 bg-[var(--on-stage)]/60 transition-all duration-500 ease-out-expo group-hover:w-32 lg:block" />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next watch"
          className="group flex items-center gap-4 p-1"
        >
          <span className="hidden h-px w-24 bg-[var(--on-stage)]/60 transition-all duration-500 ease-out-expo group-hover:w-32 lg:block" />
          <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--on-stage)] text-[var(--stage-peach)] transition-transform duration-500 ease-out-expo group-hover:translate-x-1">
            <ChevronRight className="h-5 w-5" />
          </span>
        </button>
      </div>

      {/* Title, price and the two ways to buy */}
      <div className="absolute inset-x-0 bottom-[9%] z-40 px-6 text-center md:bottom-[7%]">
        <h2
          key={current.id}
          aria-live={playing ? "off" : "polite"}
          className="hero-title font-sans text-[clamp(1.6rem,3.4vw,2.75rem)] font-bold uppercase leading-none tracking-[-0.01em] text-hero-peach light:text-white"
        >
          {current.name}
        </h2>
        <p
          key={`${current.id}-t`}
          className="hero-title mt-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/85"
          style={{ animationDelay: "80ms" }}
        >
          {current.tagline}
          <span className="mx-2 text-white/40">·</span>
          <span className="font-mono tracking-normal text-white">{formatPrice(current.price)}</span>
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <a
            href="#collection"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-gold px-6 text-sm font-medium text-on-gold transition-colors hover:bg-gold-soft"
          >
            Shop the collection
          </a>
          <a
            href={orderUrl(current)}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex h-12 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors",
              WHATSAPP_BG,
            )}
          >
            <WhatsAppIcon className="h-5 w-5" />
            <span className="sm:hidden">Order</span>
            <span className="hidden sm:inline">Order on WhatsApp</span>
          </a>
        </div>
        <div className="mt-3 flex items-center justify-center gap-2">
          <span className="sm:hidden">{pause(true)}</span>
          <button
            type="button"
            onClick={() => onView(current)}
            className="group inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-white/80 underline decoration-white/30 underline-offset-[6px] transition hover:text-white"
          >
            View details
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* Brand line, bottom left on wide screens */}
      <h1 className="absolute bottom-[calc(7%+4.5rem)] left-[6%] z-40 hidden max-w-[15rem] font-display text-2xl leading-tight text-hero-peach light:text-[var(--on-stage)] xl:block">
        <span className="sr-only">AG HORIX: watches for men and women in Pakistan. </span>
        Wear the hour.
        <br />
        Hear the moment.
        <span className="sr-only"> AG HORIX watches, Lahore.</span>
      </h1>
      <h1 className="sr-only xl:hidden">
        AG HORIX: watches for men and women in Pakistan. Wear the hour. Hear the moment.
      </h1>

      {/* Pause and counter, bottom left from tablets up (on phones the pause sits by the title) */}
      <div className="absolute bottom-[7%] left-6 z-40 hidden items-center gap-3 text-[var(--on-stage)] sm:flex md:left-[6%]">
        {pause(false)}
        <p className="font-mono text-sm">
          <span className="tabular text-base font-medium">
            {String(active + 1).padStart(3, "0")}
          </span>
          <span className="opacity-60"> / {String(n).padStart(3, "0")}</span>
        </p>
      </div>

      {/* Social, bottom right */}
      <nav
        aria-label="AG HORIX social"
        className="absolute bottom-[7%] right-6 z-40 hidden items-center gap-3 lg:flex md:right-[6%]"
      >
        <SocialIcons />
        <a
          href={`mailto:${ENQUIRY_EMAIL}`}
          aria-label="Email AG HORIX"
          className="grid h-10 w-10 place-items-center rounded-full bg-chip shadow-[0_8px_24px_-8px_rgb(0_0_0/0.5)] transition-transform duration-300 hover:-translate-y-0.5 hover:scale-105"
        >
          <GmailIcon className="h-5 w-5" />
        </a>
      </nav>
    </section>
  );
}

/** Tiles differ in width but share a height, so their circles are sized from the height
 *  (capped by the width on narrow phones) and come out the same on every tile. */
const TILE_DISC = "w-[min(86cqw,80cqh)]";

type Tile = {
  family: CollectionFilter;
  title: string;
  sub: string;
  tone: Tone;
  images: string[];
};

/** The three cards, with the watches and titles chosen in the admin panel (Site text → Showcase). */
function tiles(): Tile[] {
  const d = DEFAULT_CONTENT.showcase;
  const every = [...new Set(SHOWCASE.every)]
    .map((id) => WATCHES.find((w) => w.id === id && !w.hidden)?.image)
    .filter((x): x is string => !!x);
  return [
    {
      family: "Automatic",
      title: SHOWCASE.automatic.title || d.automatic.title,
      sub: "Automatic",
      tone: "charcoal",
      images: [showcaseWatch(SHOWCASE.automatic.watch, d.automatic.watch).image],
    },
    {
      family: "Jewellery",
      title: SHOWCASE.jewellery.title || d.jewellery.title,
      sub: "Jewellery",
      tone: "grey",
      images: [showcaseWatch(SHOWCASE.jewellery.watch, d.jewellery.watch).image],
    },
    {
      family: null,
      title: "Every",
      sub: "watch",
      tone: "charcoal",
      images: every.length ? every : d.every.map((id) => showcaseWatch(id, id).image),
    },
  ];
}

/** Three lines into the collection; each opens it already filtered. */
export function SeriesTiles({ onPick }: { onPick: (f: CollectionFilter) => void }) {
  return (
    <section
      id="series"
      aria-label="Shop by line"
      className="relative scroll-mt-20 px-6 pb-8 pt-16 md:px-10 md:pt-24"
    >
      <div className="mx-auto grid max-w-[1440px] gap-4 md:grid-cols-[1.25fr_1fr_1fr] md:gap-5">
        {tiles().map((t, i) => {
          const lift =
            "transition-transform duration-[1.4s] ease-out-expo group-hover:-translate-y-[calc(50%+10px)]";
          const label = (
            <>
              <div className="absolute inset-x-7 top-7 flex items-start justify-end">
                <span
                  className={cn(
                    "grid h-11 w-11 place-items-center rounded-full transition duration-500 ease-out-expo group-hover:rotate-45",
                    t.tone === "charcoal" ? "bg-chip text-on-chip" : "bg-badge text-white",
                  )}
                >
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
              <div className={cn("absolute inset-x-7 bottom-7", TONE_TEXT[t.tone])}>
                <p className="font-display text-4xl leading-none md:text-5xl">{t.title}</p>
                <p
                  className={cn(
                    "mt-1 font-display text-4xl italic leading-none md:text-5xl",
                    t.tone === "charcoal" ? "text-gold-ink light:text-announce" : "opacity-60",
                  )}
                >
                  {t.sub}
                </p>
              </div>
            </>
          );
          return (
            <button
              key={i}
              onClick={() => onPick(t.family)}
              data-reveal
              style={{ "--reveal-delay": `${i * 120}ms` } as React.CSSProperties}
              className="group relative h-[24rem] overflow-hidden rounded-3xl text-left md:h-[min(64vh,600px)]"
            >
              {t.images.length === 1 ? (
                <WatchStage
                  src={t.images[0]!}
                  tone={t.tone}
                  className="absolute inset-0 [container-type:size]"
                  discClassName={TILE_DISC}
                  imgClassName={cn("top-[40%] h-[50%] md:top-[44%] md:h-[60%]", lift)}
                >
                  {label}
                </WatchStage>
              ) : (
                <WatchStage
                  src={t.images[1]!}
                  tone={t.tone}
                  className="absolute inset-0 [container-type:size]"
                  discClassName={TILE_DISC}
                  imgClassName={cn("top-[40%] z-10 h-[46%] md:top-[44%] md:h-[56%]", lift)}
                >
                  {t.images
                    .filter((_, k) => k !== 1)
                    .map((src, k) => (
                      <img
                        key={src}
                        src={cutout(src)}
                        alt=""
                        loading="lazy"
                        draggable={false}
                        className={cn(
                          "absolute top-[40%] h-[40%] w-auto md:top-[44%] md:h-[48%] -translate-y-1/2 select-none object-contain transition-transform duration-[1.4s] ease-out-expo",
                          WATCH_SHADOW,
                          k === 0
                            ? "left-[8%] group-hover:-translate-x-2"
                            : "right-[8%] group-hover:translate-x-2",
                        )}
                      />
                    ))}
                  {label}
                </WatchStage>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
