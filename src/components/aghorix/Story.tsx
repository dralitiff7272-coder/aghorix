import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { Eyebrow, Mark, Wordmark } from "./brand";
import { useNow } from "./hooks";
import { ENQUIRY_EMAIL } from "./watches";

const CHAPTERS = [
  {
    n: "01",
    k: "Design",
    t: "It begins with a line.",
    b: "Every AGHORIX starts as a pencil sketch: a case profile, a lug angle, the curve of a hand. We redraw until nothing can be taken away.",
    img: "/rectangular-blue.jpg",
  },
  {
    n: "02",
    k: "Movement",
    t: "A heart that keeps its word.",
    b: "Automatic, solar or quartz, every calibre is chosen for reliability first, then opened up so you can watch it work.",
    img: "/skeleton-editorial.jpg",
  },
  {
    n: "03",
    k: "Finishing",
    t: "Light, shaped by hand.",
    b: "Brushed flanks, polished bevels, hand-set stones. Each surface is finished to catch light differently as your wrist turns.",
    img: "/crystal-silver.jpg",
  },
  {
    n: "04",
    k: "Trial",
    t: "Then we try to break it.",
    b: "Pressure, temperature and accuracy checks on every piece before it leaves us. Only then does it earn the A.",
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
    <section id="craft" className="relative bg-ink">
      <div className="mx-auto max-w-[1440px] px-6 pt-32 md:px-10 md:pt-40">
        <div data-reveal>
          <Eyebrow>Craftsmanship</Eyebrow>
        </div>
        <h2
          data-reveal
          className="mt-6 max-w-3xl font-display text-[clamp(2.6rem,5.5vw,5rem)] font-light leading-[1]"
        >
          EVERY DETAIL HAS A <span className="text-gold-gradient">PURPOSE.</span>
        </h2>
      </div>

      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 md:px-10 lg:grid-cols-2 lg:gap-20">
        <div className="sticky top-0 hidden h-screen items-center lg:flex">
          <div className="relative aspect-[4/5] w-full max-w-xl overflow-hidden bg-card light:rounded-[2rem]">
            {CHAPTERS.map((c, i) => (
              <img
                key={c.img}
                src={c.img}
                alt=""
                loading="lazy"
                className={cn(
                  "absolute inset-0 h-full w-full object-cover transition-all duration-[1.2s] ease-out",
                  active === i ? "scale-100 opacity-100" : "scale-110 opacity-0",
                )}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 flex items-end justify-between">
              <span className="font-display text-8xl font-light leading-none text-white/90">
                {CHAPTERS[active]?.n}
              </span>
              <div className="mb-3 flex gap-2">
                {CHAPTERS.map((c, i) => (
                  <span
                    key={c.n}
                    className={cn(
                      "h-px transition-all duration-500",
                      active === i ? "w-10 bg-gold" : "w-4 bg-white/30",
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="py-16 lg:py-[30vh]">
          {CHAPTERS.map((c, i) => (
            <div
              key={c.n}
              ref={(el) => {
                refs.current[i] = el;
              }}
              data-idx={i}
              className={cn(
                "flex min-h-[70vh] flex-col justify-center transition-opacity duration-700 lg:min-h-[80vh]",
                active === i ? "lg:opacity-100" : "lg:opacity-30",
              )}
            >
              <img
                src={c.img}
                alt=""
                loading="lazy"
                className="mb-10 aspect-[4/3] w-full object-cover lg:hidden"
              />
              <p className="flex items-center gap-4 text-[11px] uppercase tracking-[0.35em] text-gold-ink">
                <span className="font-display text-2xl tracking-normal">{c.n}</span>
                <span className="h-px w-10 bg-gold/60" />
                {c.k}
              </p>
              <h3 className="mt-6 font-display text-4xl font-light md:text-5xl">{c.t}</h3>
              <p className="mt-6 max-w-md text-base font-light leading-relaxed text-muted-foreground md:text-lg">
                {c.b}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const WORDS = ["Precision", "Discipline", "Craft", "Legacy", "Courage", "Time"];

function Clock() {
  const now = useNow();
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
      <div className="absolute inset-0 rounded-full border border-foreground/10 bg-[radial-gradient(circle_at_35%_30%,oklch(0.24_0.006_75),oklch(0.12_0.004_75)_70%)] light:bg-[radial-gradient(circle_at_35%_30%,white,oklch(0.93_0_0)_75%)] shadow-[0_40px_120px_-30px_oklch(0.78_0.07_70/0.35)]" />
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
      <Mark className="absolute left-1/2 top-[24%] h-7 w-7 -translate-x-1/2 text-foreground/80" />

      {/* Digital complication window, set into the lower dial beneath the hands. */}
      <div className="absolute left-1/2 top-[62%] -translate-x-1/2 text-center">
        <div className="rounded-lg border border-foreground/10 bg-[oklch(0.13_0_0)] px-3 py-1.5 shadow-[inset_0_2px_6px_rgb(0_0_0/0.8),0_1px_0_rgb(255_255_255/0.08)] md:px-4 md:py-2">
          <p className="flex items-baseline justify-center gap-1 font-sans font-light tabular-nums leading-none text-white">
            <span className="text-lg tracking-[0.12em] md:text-2xl">{hhmm}</span>
            <span className="text-[10px] text-gold md:text-xs">{ss}</span>
          </p>
        </div>
        <p className="mt-1.5 text-[8px] uppercase tracking-[0.35em] text-muted-foreground md:text-[9px]">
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

export function Finale({ onEnquire }: { onEnquire: () => void }) {
  const now = useNow();
  const digits = now
    ? now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : "--:--:--";

  return (
    <section className="relative overflow-hidden">
      {/* Represent band */}
      <div className="relative">
        <img
          src="/violet-dial.jpg"
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover object-[50%_40%] opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/30" />
        <div className="relative mx-auto max-w-[1440px] px-6 py-32 md:px-10 md:py-44">
          <h2 className="font-display text-[clamp(2.4rem,5vw,4.5rem)] font-light leading-[1.02]">
            <span data-reveal className="block">
              NOT JUST WHAT YOU WEAR.
            </span>
            <span data-reveal className="text-gold-gradient block">
              WHAT YOU REPRESENT.
            </span>
          </h2>
          <button
            data-reveal
            onClick={onEnquire}
            className="group mt-12 inline-flex items-center gap-4 rounded-full bg-gold px-8 py-4 text-[11px] font-medium uppercase tracking-[0.25em] text-on-gold transition hover:bg-gold-soft"
          >
            Find your AGHORIX
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </div>

      {/* Marquee */}
      <div className="overflow-hidden border-y border-foreground/10 py-6">
        <div className="flex w-max animate-[marquee_40s_linear_infinite] gap-14 motion-reduce:animate-none">
          {[...WORDS, ...WORDS, ...WORDS, ...WORDS].map((w, i) => (
            <span
              key={i}
              className="flex items-center gap-14 font-display text-3xl font-light italic text-foreground/40 md:text-5xl"
            >
              {w}
              <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
            </span>
          ))}
        </div>
      </div>

      {/* Every second */}
      <div
        id="time"
        className="mx-auto grid scroll-mt-16 max-w-[1440px] items-center gap-16 px-6 py-32 md:px-10 md:py-40 lg:grid-cols-2"
      >
        <div>
          <h2 className="font-display text-[clamp(3rem,7vw,6.5rem)] font-light leading-[0.92]">
            <span data-reveal className="block">
              MAKE EVERY
            </span>
            <span data-reveal className="block">
              SECOND
            </span>
            <span data-reveal className="text-gold-gradient block">
              COUNT.
            </span>
          </h2>
          <p
            data-reveal
            className="mt-10 flex items-center gap-4 text-[11px] uppercase tracking-[0.35em] text-muted-foreground"
          >
            <span className="h-px w-10 bg-gold/60" />
            Your time, now
            <span className="font-sans text-base tracking-[0.2em] text-foreground tabular-nums">
              {digits}
            </span>
          </p>
        </div>
        <div data-reveal="zoom">
          <Clock />
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const [email, setEmail] = useState("");
  const subscribe = (e: React.FormEvent) => {
    e.preventDefault();
    window.location.href = `mailto:${ENQUIRY_EMAIL}?subject=${encodeURIComponent(
      "Join the AGHORIX journey",
    )}&body=${encodeURIComponent(`Please add ${email} to AGHORIX updates.`)}`;
  };

  const head = "text-[10px] font-medium uppercase tracking-[0.35em] text-foreground";
  const item = "text-sm font-light text-muted-foreground transition hover:text-gold-ink";

  return (
    <footer className="relative overflow-hidden border-t border-foreground/10 bg-ink">
      <Mark className="pointer-events-none absolute -bottom-16 -right-10 h-80 w-80 text-foreground/[0.03]" />
      <div className="relative mx-auto grid max-w-[1440px] gap-14 px-6 py-20 md:px-10 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
        <div>
          <Wordmark />
          <p className="mt-6 text-[11px] uppercase tracking-[0.35em] text-muted-foreground">
            Time is yours. <span className="text-foreground">Make it count.</span>
          </p>
        </div>
        <div>
          <p className={head}>Explore</p>
          <ul className="mt-6 space-y-3">
            {[
              ["#top", "Home"],
              ["#collection", "Collection"],
              ["#story", "Our Story"],
              ["#craft", "Craftsmanship"],
            ].map(([h, l]) => (
              <li key={h}>
                <a href={h} className={item}>
                  {l}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className={head}>Client care</p>
          <ul className="mt-6 space-y-3">
            {["Shipping & Returns", "Warranty", "Care guide", "Contact us"].map((l) => (
              <li key={l}>
                <a
                  href={`mailto:${ENQUIRY_EMAIL}?subject=${encodeURIComponent(l)}`}
                  className={item}
                >
                  {l}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className={head}>Join our journey</p>
          <p className="mt-6 text-sm font-light text-muted-foreground">
            New releases and private previews, a few times a year.
          </p>
          <form
            onSubmit={subscribe}
            className="mt-6 flex border-b border-foreground/20 focus-within:border-gold"
          >
            <label htmlFor="footer-email" className="sr-only">
              Email address
            </label>
            <input
              id="footer-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="flex-1 bg-transparent py-3 text-sm placeholder:text-muted-foreground/60 focus:outline-none"
            />
            <button type="submit" aria-label="Subscribe" className="px-2 text-gold-ink">
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
      <div className="relative border-t border-foreground/10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-3 px-6 py-6 text-xs text-muted-foreground md:flex-row md:px-10">
          <p>© {new Date().getFullYear()} AGHORIX. All rights reserved.</p>
          <p>Engineered beyond time.</p>
        </div>
      </div>
    </footer>
  );
}
