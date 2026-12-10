import { cn } from "@/lib/utils";
import { WATCH_SHADOW, cutout } from "./Stage";
import { DEFAULT_CONTENT, SHOWCASE, showcaseWatch } from "./shop-content";

const d = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as React.CSSProperties;

const LEFT = [
  {
    t: "Crystal",
    b: "The glass over the dial. Sapphire resists scratches far better than mineral glass; every watch's details say which it has.",
  },
  {
    t: "Open-worked dial",
    b: "Parts of the dial are cut away so you can watch the wheels and balance of the movement at work. Also called a skeleton.",
  },
  {
    t: "Case",
    b: "The body of the watch, measured across in millimetres. Gold and rose tones are PVD: a hard colour coating bonded to the steel.",
  },
];
const RIGHT = [
  {
    t: "Markers & hands",
    b: "The hour markers and hands. Applied markers are separate pieces fixed onto the dial, so they catch the light as you move.",
  },
  {
    t: "Movement",
    b: "The engine. Automatic winds itself as you wear it; quartz runs on a battery; solar quartz recharges from any light.",
  },
  {
    t: "Strap & bracelet",
    b: "Rubber for sport, leather for dress, metal links for every day. Bracelets can be shortened to fit your wrist.",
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
      <div className={`flex items-center gap-3 ${align === "left" ? "lg:flex-row-reverse" : ""}`}>
        <span className="h-1.5 w-1.5 rounded-full bg-gold" />
        <h3 className="font-display text-2xl">{t}</h3>
      </div>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{b}</p>
    </div>
  );
}

export function Details() {
  const shown = showcaseWatch(SHOWCASE.details, DEFAULT_CONTENT.showcase.details);
  return (
    <section
      id="details"
      className="relative scroll-mt-16 overflow-hidden border-y border-foreground/5 bg-ink py-28 md:py-36"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <div className="text-center">
          <h2 data-reveal className="font-display text-[clamp(2.8rem,6vw,5.5rem)] leading-[0.95]">
            Anatomy of a watch.
          </h2>
          <p data-reveal style={d(120)} className="mx-auto mt-6 max-w-md text-muted-foreground">
            Six parts, explained, so every detail in our listings makes sense.
          </p>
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
              <div className="absolute inset-0 rounded-full border border-foreground/[0.07]">
                <span className="absolute -left-1 top-1/2 h-2 w-2 rounded-full bg-gold" />
              </div>
              <div className="absolute inset-[12%] rounded-full border border-dashed border-gold/20" />
              {[0, 30, 60, 90, 120, 150].map((deg) => (
                <span
                  key={deg}
                  className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-foreground/[0.05] to-transparent"
                  style={{ transform: `rotate(${deg}deg)` }}
                />
              ))}
            </div>
            <div className="absolute left-1/2 top-1/2 aspect-square w-[78%] -translate-x-1/2 -translate-y-1/2 stage-circle-silver rounded-full" />
            <img
              src={cutout(shown.image)}
              alt={`AG HORIX ${shown.name}`}
              loading="lazy"
              draggable={false}
              className={cn(
                "absolute left-1/2 top-1/2 h-[92%] w-auto -translate-x-1/2 -translate-y-1/2 select-none",
                WATCH_SHADOW,
              )}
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
