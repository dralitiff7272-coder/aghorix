import { useEffect, useRef, useState, type CSSProperties } from "react";

import { Monogram } from "./brand";

/**
 * Opening sequence: a watch dial assembles, the seconds hand sweeps one chronograph lap, and
 * the hands settle at 10:10 before the dial lifts away to reveal the page.
 *
 * Whether it plays is decided before first paint by the theme script in __root.tsx, which adds
 * `intro-play` and `intro-hold` to <html> on every full page load (never with reduced motion,
 * or with ?intro=0 for screenshots). Without those classes the overlay is display:none, so
 * in-site navigation and visitors without JavaScript never see it. The animation itself is CSS,
 * so it starts with the server-rendered HTML instead of waiting for hydration.
 */

const MIN_MS = 2100; // long enough for the hands to land
const MAX_MS = 3600; // never hold a visitor longer than this, ready or not
const OUT_MS = 700;

const BEZEL = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];

export function Intro() {
  const [phase, setPhase] = useState<"play" | "out" | "done">("play");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains("intro-play")) {
      setPhase("done");
      return;
    }
    let cancelled = false;
    const loaded = new Promise<void>((resolve) => {
      if (document.readyState === "complete") resolve();
      else window.addEventListener("load", () => resolve(), { once: true });
    });
    const ready = Promise.all([loaded, document.fonts?.ready ?? Promise.resolve()]);
    // Time from when the dial actually started drawing, not from navigation: on a slow
    // connection the CSS (and so the animation) arrives well after the visitor does.
    // The overlay's own failsafe animation started with it; its startTime shares
    // performance.now()'s clock.
    const started = ref.current?.getAnimations()[0]?.startTime;
    const start = typeof started === "number" ? started : performance.now();
    const wait = (ms: number) =>
      new Promise<void>((r) => setTimeout(r, Math.max(0, start + ms - performance.now())));

    let outTimer: ReturnType<typeof setTimeout> | undefined;
    void Promise.race([Promise.all([ready, wait(MIN_MS)]), wait(MAX_MS)]).then(() => {
      if (cancelled) return;
      html.classList.remove("intro-hold"); // the hero's entrance plays as the dial lifts
      setPhase("out");
      outTimer = setTimeout(() => {
        html.classList.remove("intro-play");
        setPhase("done");
      }, OUT_MS);
    });

    // Only stop the timers: React may run this effect twice on start-up, and the second run
    // must still find the intro-play class to carry on the sequence.
    return () => {
      cancelled = true;
      clearTimeout(outTimer);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div ref={ref} className={`intro${phase === "out" ? " is-out" : ""}`} aria-hidden="true">
      <div className="intro-stack">
        <div className="intro-dial">
          <svg viewBox="-24 -24 248 248" className="h-full w-full overflow-visible">
            {/* Bezel ring and the chronograph lap that fills it */}
            <circle cx="100" cy="100" r="97" className="intro-ring" />
            <circle
              cx="100"
              cy="100"
              r="97"
              pathLength={1}
              className="intro-lap"
              transform="rotate(-90 100 100)"
            />

            {/* Bezel numerals click round into place */}
            <g className="intro-bezel">
              {BEZEL.map((n, i) => {
                const a = ((i + 1) * 30 * Math.PI) / 180;
                return (
                  <text
                    key={n}
                    x={(100 + 111 * Math.sin(a)).toFixed(2)}
                    y={(100 - 111 * Math.cos(a)).toFixed(2)}
                    className={`intro-num${n === 60 ? " is-top" : ""}`}
                  >
                    {String(n).padStart(2, "0")}
                  </text>
                );
              })}
            </g>

            {/* Minute track, drawn clockwise */}
            {Array.from({ length: 60 }, (_, i) => {
              const hour = i % 5 === 0;
              return (
                <line
                  key={i}
                  x1="100"
                  y1="12"
                  x2="100"
                  y2={hour ? (i === 0 ? 30 : 26) : 18}
                  transform={`rotate(${i * 6} 100 100)`}
                  className={`intro-tick${hour ? " is-hour" : ""}${i === 0 ? " is-top" : ""}`}
                  style={{ "--i": i } as CSSProperties}
                />
              );
            })}

            {/* Hands: hour and minute spin to 10:10; the seconds hand runs one lap */}
            <line x1="100" y1="108" x2="100" y2="56" className="intro-hand intro-hour" />
            <line x1="100" y1="110" x2="100" y2="30" className="intro-hand intro-minute" />
            <g className="intro-hand intro-second">
              <line x1="100" y1="124" x2="100" y2="16" />
              <circle cx="100" cy="118" r="3" />
            </g>
            <circle cx="100" cy="100" r="4.5" className="intro-cap" />
            <circle cx="100" cy="100" r="1.6" className="intro-pin" />
          </svg>
          <Monogram className="intro-mark" />
        </div>

        <div className="intro-type">
          <p className="intro-name font-display">AG HORIX</p>
          <p className="intro-tag font-display italic">Wear the hour. Hear the moment.</p>
        </div>
      </div>
    </div>
  );
}
