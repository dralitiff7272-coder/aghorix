import { useEffect, useRef, useState } from "react";
import { ArrowRight, Instagram, PackageSearch } from "lucide-react";

import { cn } from "@/lib/utils";
import { Logo, Monogram } from "./brand";
import { useInView, useNow } from "./hooks";
import { PaymentMark } from "./Assurance";
import {
  ANNOUNCEMENTS,
  DEFAULT_CONTENT,
  PAYMENT_METHOD,
  SHOWCASE,
  showcaseWatch,
} from "./shop-content";
import { shop } from "./store";
import { GmailIcon, INSTAGRAM_BG, WHATSAPP_BG, WhatsAppIcon } from "./social";
import { TONE_MUTED, TONE_TEXT, WATCH_SHADOW, WatchStage, cutout, toneFor } from "./Stage";
import {
  ADDRESS,
  ENQUIRY_EMAIL,
  INSTAGRAM_URL,
  MAP_URL,
  TAGLINE_SECONDARY,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
  whatsappUrl,
} from "./watches";

const CHAPTERS = [
  {
    n: "01",
    k: "Choose",
    t: "We keep only a few.",
    b: "We look at far more watches than we ever stock. A piece makes the cut only if its case, dial and finish hold up in the hand, not just in a photo.",
    img: "/rectangular-blue.jpg",
  },
  {
    n: "02",
    k: "Check",
    t: "Checked in Lahore.",
    b: "Before a watch is packed, we wind or power it, set it, time it and look it over, so the one that reaches you runs the day it arrives.",
    img: "/skeleton-editorial.jpg",
  },
  {
    n: "03",
    k: "Fit",
    t: "Sized to your wrist.",
    b: "Send us your wrist size on WhatsApp and we adjust the bracelet before dispatch. Not sure of it? The size guide shows how to measure in a minute.",
    img: "/crystal-silver.jpg",
  },
  {
    n: "04",
    k: "Deliver",
    t: "Paid at your door.",
    b: "Free delivery across Pakistan, Cash on Delivery, and seven days to exchange it if it isn't right. We confirm every order with you first.",
    img: "/gold-black.jpg",
  },
];

/** Sticky image on the left crossfades as each chapter on the right scrolls past the middle. */
export function Story() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset["idx"]));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section id="story" className="relative scroll-mt-16 bg-ink">
      <div className="mx-auto max-w-[1440px] px-6 pt-28 md:px-10 md:pt-36">
        <h2
          data-reveal
          className="max-w-3xl font-display text-[clamp(2.6rem,5.5vw,5rem)] leading-[1]"
        >
          How we choose your watch.
        </h2>
      </div>

      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 md:px-10 lg:grid-cols-2 lg:gap-20">
        <div className="sticky top-0 hidden h-screen items-center pt-16 lg:flex">
          {/* Height is capped to the viewport so the panel never spills over the heading above. */}
          <div className="relative aspect-[4/5] h-[min(calc(100vh-9rem),720px)] max-w-full overflow-hidden rounded-3xl">
            {CHAPTERS.map((c, i) => (
              <WatchStage
                key={c.img}
                src={c.img}
                tone={toneFor(i)}
                className={cn(
                  "absolute inset-0 transition-opacity duration-[1.2s] ease-out",
                  active === i ? "opacity-100" : "opacity-0",
                )}
                imgClassName={cn(
                  "top-[45%] h-[66%] transition-[scale] duration-[1.2s] ease-out-expo",
                  active === i ? "scale-100" : "scale-90",
                )}
              />
            ))}
            <div className="absolute bottom-8 left-8 right-8 flex items-end justify-between">
              <p className={cn("transition-colors duration-700", TONE_TEXT[toneFor(active)])}>
                <span className={cn("block font-mono text-xs", TONE_MUTED[toneFor(active)])}>
                  Step {CHAPTERS[active]?.n} of 0{CHAPTERS.length}
                </span>
                <span className="mt-1 block font-display text-4xl italic">
                  {CHAPTERS[active]?.k}
                </span>
              </p>
              <div className="mb-3 flex gap-2">
                {CHAPTERS.map((c, i) => (
                  <span
                    key={c.n}
                    className={cn(
                      "h-px transition-all duration-500",
                      toneFor(active) === "charcoal"
                        ? active === i
                          ? "w-10 bg-white"
                          : "w-4 bg-white/35"
                        : active === i
                          ? "w-10 bg-[var(--on-stage)]"
                          : "w-4 bg-[var(--on-stage)]/30",
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="pb-20 pt-8 lg:py-[18vh]">
          {CHAPTERS.map((c, i) => (
            <div
              key={c.n}
              ref={(el) => {
                refs.current[i] = el;
              }}
              data-idx={i}
              className={cn(
                "flex flex-col justify-center py-10 transition-opacity duration-700 lg:min-h-[62vh] lg:py-0",
                active === i ? "lg:opacity-100" : "lg:opacity-30",
              )}
            >
              <WatchStage
                src={c.img}
                tone={toneFor(i)}
                className="mb-8 aspect-[4/3] rounded-3xl lg:hidden"
                imgClassName="h-[80%]"
              >
                <span className="absolute bottom-4 left-4 rounded-full bg-badge px-3 py-1 font-mono text-xs text-white">
                  {c.k}
                </span>
              </WatchStage>
              <h3 className="font-display text-4xl text-balance md:text-5xl">{c.t}</h3>
              <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground md:text-lg">
                {c.b}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Clock({ now }: { now: Date | null }) {
  const s = now ? now.getSeconds() : 0;
  const m = now ? now.getMinutes() + s / 60 : 10;
  const h = now ? (now.getHours() % 12) + m / 60 : 10;
  const hand = (deg: number) => ({ transform: `rotate(${deg}deg)` });
  const pad = (n: number) => String(n).padStart(2, "0");
  const hhmm = now ? `${pad(now.getHours())}:${pad(now.getMinutes())}` : "--:--";
  const ss = now ? pad(now.getSeconds()) : "--";
  const dateLabel = now
    ? now
        .toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" })
        .replace(",", "")
    : " ";

  return (
    <div className="relative mx-auto aspect-square w-64 md:w-80" aria-hidden="true">
      <div className="absolute inset-0 rounded-full border border-foreground/10 bg-[radial-gradient(circle_at_35%_30%,var(--surface),var(--ink)_72%)] shadow-[0_40px_90px_-30px_rgb(0_0_0/0.65)]" />
      {Array.from({ length: 60 }, (_, i) => (
        <span key={i} className="absolute inset-0" style={{ transform: `rotate(${i * 6}deg)` }}>
          <span
            className={cn(
              "absolute left-1/2 top-3 -translate-x-1/2",
              i % 5 === 0 ? "h-4 w-[2px] bg-gold" : "h-2 w-px bg-foreground/25",
            )}
          />
        </span>
      ))}
      <Monogram className="absolute left-1/2 top-[22%] h-6 -translate-x-1/2 opacity-80 md:h-7" />

      {/* Digital complication window, set into the lower dial beneath the hands. */}
      <div className="absolute left-1/2 top-[62%] -translate-x-1/2 text-center">
        <div className="px-3 py-1.5 md:px-4 md:py-2">
          <p className="flex items-baseline justify-center gap-1 font-mono tabular-nums leading-none text-foreground light:text-foreground/90">
            <span className="text-lg tracking-[0.12em] md:text-2xl">{hhmm}</span>
            <span className="text-[10px] text-gold-ink light:text-gold md:text-xs">{ss}</span>
          </p>
        </div>
        <p className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.25em] text-muted-foreground md:text-[9px]">
          {dateLabel}
        </p>
      </div>

      <span className="absolute inset-0 transition-transform duration-700" style={hand(h * 30)}>
        <span className="absolute bottom-1/2 left-1/2 h-[26%] w-[3px] -translate-x-1/2 rounded-full bg-foreground" />
      </span>
      <span className="absolute inset-0 transition-transform duration-700" style={hand(m * 6)}>
        <span className="absolute bottom-1/2 left-1/2 h-[38%] w-[2px] -translate-x-1/2 rounded-full bg-foreground" />
      </span>
      <span
        className={cn("absolute inset-0", s !== 0 && "transition-transform duration-300 ease-out")}
        style={hand(s * 6)}
      >
        <span className="absolute bottom-[42%] left-1/2 h-[44%] w-px -translate-x-1/2 bg-gold" />
      </span>
      <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold bg-ink" />
    </div>
  );
}

export function Finale() {
  const timeRef = useRef<HTMLDivElement>(null);
  // The clock only ticks while it is near the screen.
  const now = useNow(useInView(timeRef));
  const digits = now
    ? now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : "--:--:--";

  return (
    <section className="relative overflow-hidden">
      {/* Every second: the page's one living detail */}
      <div
        ref={timeRef}
        id="time"
        className="mx-auto grid scroll-mt-16 max-w-[1440px] items-center gap-16 px-6 py-28 md:px-10 md:py-36 lg:grid-cols-2"
      >
        <div>
          <h2 className="font-display text-[clamp(3rem,7vw,6rem)] leading-[0.94]">
            <span data-reveal className="block">
              Make every
            </span>
            <span data-reveal className="block">
              second count.
            </span>
          </h2>
          <p data-reveal className="mt-10 flex items-center gap-4 text-sm text-muted-foreground">
            <span className="h-px w-10 bg-gold/60" />
            Your time, now
            <span className="font-mono text-base text-foreground tabular-nums">{digits}</span>
          </p>
        </div>
        <div data-reveal="zoom">
          <Clock now={now} />
        </div>
      </div>

      {/* Represent band: the last word is the way to buy */}
      <div className="relative overflow-hidden border-t border-foreground/10">
        <div
          aria-hidden="true"
          className="absolute right-[-12vw] top-1/2 hidden aspect-square h-[130%] -translate-y-1/2 stage-circle-silver rounded-full md:block"
        />
        <img
          src={cutout(showcaseWatch(SHOWCASE.story, DEFAULT_CONTENT.showcase.story).image)}
          alt=""
          loading="lazy"
          draggable={false}
          data-reveal="zoom"
          className={cn(
            "absolute right-[12vw] top-1/2 hidden h-[78%] w-auto -translate-y-1/2 select-none md:block lg:right-[16vw]",
            WATCH_SHADOW,
          )}
        />
        <div className="relative mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <h2 className="font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[1.02]">
            <span data-reveal className="block">
              Not just what you wear.
            </span>
            <span data-reveal className="block italic text-gold-ink">
              What you represent.
            </span>
          </h2>
          <div data-reveal className="mt-12 flex flex-wrap items-center gap-3">
            <a
              href="#collection"
              className="group inline-flex h-13 items-center gap-4 rounded-full bg-gold pl-7 pr-1.5 text-sm font-medium text-on-gold shadow-[0_14px_32px_-14px_rgb(0_0_0/0.6)] transition-colors hover:bg-gold-soft"
            >
              Shop the collection
              <span className="grid h-10 w-10 place-items-center rounded-full bg-on-gold/10 transition-transform duration-500 ease-out-expo group-hover:translate-x-1">
                <ArrowRight className="h-4 w-4" />
              </span>
            </a>
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "inline-flex h-13 items-center gap-2 rounded-full px-6 text-sm font-semibold transition-colors",
                WHATSAPP_BG,
              )}
            >
              <WhatsAppIcon className="h-5 w-5" />
              Ask on WhatsApp
            </a>
          </div>
          <ul
            data-reveal
            className="mt-8 flex max-w-xl flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground"
          >
            {ANNOUNCEMENTS.map((a) => (
              <li key={a} className="flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-gold" />
                {a}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const updatesUrl = () =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Hi AG HORIX, please send me new releases and offers on WhatsApp.",
  )}`;

export function Footer({ home = true }: { home?: boolean }) {
  const head = "text-sm font-medium text-foreground";
  const item = "text-sm font-light text-muted-foreground transition hover:text-gold-ink";
  const brandPill =
    "inline-flex h-12 items-center gap-2.5 rounded-full px-5 text-sm font-semibold text-white shadow-[0_10px_28px_-10px_rgb(0_0_0/0.55)] transition duration-300 hover:-translate-y-0.5";

  return (
    <footer
      id="contact"
      className="relative scroll-mt-16 overflow-hidden border-t border-foreground/10 bg-ink"
    >
      <div className="relative mx-auto grid max-w-[1440px] gap-14 px-6 py-20 md:px-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.7fr_0.9fr_1fr_1.2fr]">
        <div>
          <Logo className="h-24" />
          <p className="mt-6 font-display text-xl italic text-muted-foreground">
            Wear the hour. <span className="text-foreground">Hear the moment.</span>
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="AG HORIX on Instagram"
              className={cn(brandPill, INSTAGRAM_BG)}
            >
              <Instagram className="h-5 w-5" />
              Instagram
            </a>
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with AG HORIX on WhatsApp"
              className={cn(brandPill, WHATSAPP_BG)}
            >
              <WhatsAppIcon className="h-5 w-5" />
              WhatsApp
            </a>
            <a
              href={`mailto:${ENQUIRY_EMAIL}`}
              aria-label="Email AG HORIX"
              className={cn(brandPill, "bg-chip text-on-chip")}
            >
              <GmailIcon className="h-5 w-5" />
              Email
            </a>
          </div>
        </div>
        <div>
          <p className={head}>Explore</p>
          <ul className="mt-6 space-y-3">
            {[
              ["#top", "Home"],
              ["#collection", "Collection"],
              ["#story", "Our Story"],
              ["#details", "Details"],
              ["#faq", "FAQ"],
            ].map(([h, l]) => (
              <li key={h}>
                <a href={home ? h : `/${h}`} className={item}>
                  {l}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className={head}>Help</p>
          <a
            href="/track"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-gold px-5 text-sm font-medium text-on-gold transition-colors hover:bg-gold-soft"
          >
            <PackageSearch className="h-4 w-4" />
            Track your order
          </a>
          <ul className="mt-6 space-y-3">
            {(
              [
                ["shipping", "Shipping & Delivery"],
                ["exchange", "Exchange & Returns"],
                ["warranty", "Warranty"],
                ["privacy", "Privacy Policy"],
                ["terms", "Terms & Conditions"],
              ] as const
            ).map(([k, l]) => (
              <li key={k}>
                <button onClick={() => shop.openPolicy(k)} className={item}>
                  {l}
                </button>
              </li>
            ))}
            <li>
              <button onClick={() => shop.open("sizeGuide")} className={item}>
                Size guide
              </button>
            </li>
          </ul>
        </div>
        <div>
          <p className={head}>Visit us</p>
          <address className="mt-6 space-y-3 not-italic">
            <a href={MAP_URL} target="_blank" rel="noopener noreferrer" className={`${item} block`}>
              {ADDRESS}
            </a>
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className={`${item} block font-mono tabular-nums`}
            >
              {WHATSAPP_DISPLAY}
            </a>
            <a href={`mailto:${ENQUIRY_EMAIL}`} className={`${item} block`}>
              {ENQUIRY_EMAIL}
            </a>
          </address>
        </div>
        <div>
          <p className={head}>Join our journey</p>
          <p className="mt-6 text-sm font-light text-muted-foreground">
            New releases and offers, sent on WhatsApp a few times a year.
          </p>
          <a
            href={updatesUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full border border-foreground/20 px-5 text-sm transition hover:border-gold hover:text-gold-ink"
          >
            <WhatsAppIcon className="h-4 w-4" />
            Get updates on WhatsApp
          </a>
        </div>
      </div>
      <div className="relative border-t border-foreground/10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-3 px-6 py-6 text-xs text-muted-foreground md:flex-row md:px-10">
          <p>© {new Date().getFullYear()} AG HORIX. All rights reserved.</p>
          <p className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-foreground/12 bg-foreground/[0.03] py-1 pl-1 pr-3 text-foreground light:text-foreground/90">
              <PaymentMark className="h-6 w-6" />
              {PAYMENT_METHOD}
            </span>
          </p>
          <p>{TAGLINE_SECONDARY}</p>
        </div>
        <div className="border-t border-foreground/10">
          <p className="mx-auto max-w-[1440px] px-6 pb-24 pt-4 text-center text-xs text-muted-foreground md:px-10 md:pb-4">
            Website designed &amp; developed by{" "}
            <span className="font-medium text-foreground">Ali Atif</span>
            <span aria-hidden="true"> · </span>
            <a
              href="mailto:aliatifsial007@gmail.com?subject=Website%20enquiry"
              className="underline decoration-foreground/30 underline-offset-4 transition-colors hover:text-foreground"
            >
              aliatifsial007@gmail.com
            </a>
            <span aria-hidden="true"> · </span>
            <a
              href="https://wa.me/923096787272?text=Hi%20Ali%2C%20I%20saw%20your%20work%20on%20AG%20HORIX"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp Ali Atif on 0309 6787272"
              className="inline-flex items-center gap-1 underline decoration-foreground/30 underline-offset-4 transition-colors hover:text-foreground"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 text-[#1fa855]" />
              0309 6787272
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
