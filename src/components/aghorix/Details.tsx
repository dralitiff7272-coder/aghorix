import { ArrowRight } from "lucide-react";

import { Eyebrow, Mark } from "./brand";
import { SOFT_EDGE } from "./hooks";

const d = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as React.CSSProperties;

export function Manifesto() {
  return (
    <section id="story" className="relative overflow-hidden py-32 md:py-44">
      <div className="mx-auto grid max-w-[1440px] items-center gap-16 px-6 md:px-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <div data-reveal>
            <Eyebrow>The AGHORIX philosophy</Eyebrow>
          </div>
          <h2 className="mt-8 font-display text-[clamp(2.6rem,5.5vw,5rem)] font-light leading-[1]">
            <span data-reveal style={d(100)} className="block">
              TIME DOESN&apos;T WAIT.
            </span>
            <span data-reveal style={d(220)} className="text-gold-gradient block">
              NEITHER DO WE.
            </span>
          </h2>
          <div
            data-reveal
            style={d(340)}
            className="mt-10 max-w-lg space-y-1 text-base font-light leading-relaxed text-foreground/75 md:text-lg"
          >
            <p>Born from the pursuit of precision.</p>
            <p>Defined by the courage to be different.</p>
            <p>Built for those who move beyond ordinary.</p>
          </div>
          <a
            data-reveal
            style={d(460)}
            href="#craft"
            className="group mt-10 inline-flex items-center gap-4 text-[11px] uppercase tracking-[0.3em] text-gold-ink"
          >
            Our story
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1.5" />
          </a>
        </div>

        <div data-reveal="zoom" className="relative mx-auto aspect-square w-full max-w-md">
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,oklch(0.78_0.07_70/0.22),transparent_62%)]" />
          <div className="animate-orbit absolute inset-6 rounded-full border border-foreground/10" />
          <div className="animate-orbit-rev absolute inset-16 rounded-full border border-dashed border-gold/20" />
          <Mark className="absolute inset-0 m-auto h-3/5 w-3/5 text-[oklch(0.24_0.006_75)] light:text-foreground drop-shadow-[0_0_40px_oklch(0.78_0.07_70/0.25)]" />
        </div>
      </div>
    </section>
  );
}

const LEFT = [
  {
    t: "Sapphire Crystal",
    b: "Scratch-resistant sapphire, domed and anti-reflective on the inside, for depth without glare.",
  },
  {
    t: "Open-Worked Dial",
    b: "Bridges cut away by hand to show the escapement, the gear train and the balance at work.",
  },
  {
    t: "Case & Caseback",
    b: "316L stainless steel, brushed and polished in alternating facets. Exhibition back held by screws.",
  },
];
const RIGHT = [
  {
    t: "Indexes & Hands",
    b: "Diamond-cut applied indexes and luminous hands that stay legible from dusk to dawn.",
  },
  {
    t: "Movement",
    b: "Automatic and solar calibres, regulated before casing and checked again after.",
  },
  {
    t: "Straps & Bracelets",
    b: "Vulcanised rubber, Italian calfskin or solid links. Every piece is finished to the touch.",
  },
];

function Feature({
  t,
  b,
  align,
  delay,
}: {
  t: string;
  b: string;
  align: "left" | "right";
  delay: number;
}) {
  return (
    <div
      data-reveal={align === "left" ? "left" : "right"}
      style={d(delay)}
      className={align === "left" ? "lg:text-right" : ""}
    >
      <div className={`flex items-center gap-4 ${align === "left" ? "lg:flex-row-reverse" : ""}`}>
        <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
        <h3 className="text-xs font-medium uppercase tracking-[0.3em]">{t}</h3>
      </div>
      <p className="mt-3 text-sm font-light leading-relaxed text-muted-foreground">{b}</p>
    </div>
  );
}

export function Details() {
  return (
    <section
      id="details"
      className="relative overflow-hidden border-y border-foreground/5 bg-ink py-32 md:py-40"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <div className="text-center">
          <div data-reveal className="flex justify-center">
            <Eyebrow>Anatomy of a timepiece</Eyebrow>
          </div>
          <h2
            data-reveal
            style={d(120)}
            className="mt-6 font-display text-[clamp(2.8rem,6vw,5.5rem)] font-light tracking-[0.18em]"
          >
            DETAILS
          </h2>
        </div>

        <div className="mt-20 grid items-center gap-14 lg:grid-cols-[1fr_1.25fr_1fr] lg:gap-10">
          <div className="order-2 space-y-12 lg:order-1">
            {LEFT.map((f, i) => (
              <Feature key={f.t} {...f} align="left" delay={i * 140} />
            ))}
          </div>

          <div
            data-reveal="zoom"
            className="relative order-1 mx-auto aspect-[4/5] w-full max-w-lg lg:order-2"
          >
            <div className="absolute left-1/2 top-1/2 aspect-square w-[105%] -translate-x-1/2 -translate-y-1/2">
              <div className="animate-orbit absolute inset-0 rounded-full border border-foreground/[0.07]">
                <span className="absolute -left-1 top-1/2 h-2 w-2 rounded-full bg-gold" />
              </div>
              <div className="animate-orbit-rev absolute inset-[12%] rounded-full border border-dashed border-gold/20" />
              {[0, 30, 60, 90, 120, 150].map((deg) => (
                <span
                  key={deg}
                  className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-foreground/[0.05] to-transparent"
                  style={{ transform: `rotate(${deg}deg)` }}
                />
              ))}
            </div>
            <img
              src="/black-tonneau.jpg"
              alt="AGHORIX Obsidian Tonneau, open-worked dial"
              loading="lazy"
              className="soft-edge relative h-full w-full object-cover light:absolute light:inset-0 light:m-auto light:aspect-square light:h-auto light:w-[86%] light:rounded-full light:shadow-[0_50px_100px_-30px_rgb(0_0_0/0.5)]"
              style={SOFT_EDGE}
            />
          </div>

          <div className="order-3 space-y-12">
            {RIGHT.map((f, i) => (
              <Feature key={f.t} {...f} align="right" delay={i * 140} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
