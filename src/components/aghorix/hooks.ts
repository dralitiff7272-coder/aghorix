import { useEffect, useState, type CSSProperties } from "react";

/** Fades a photo's studio backdrop into the page so the watch appears to float. */
export const SOFT_EDGE: CSSProperties = {
  maskImage: "radial-gradient(closest-side, black 58%, transparent 100%)",
  WebkitMaskImage: "radial-gradient(closest-side, black 58%, transparent 100%)",
};

/**
 * Fades in every [data-reveal] element as it scrolls into view.
 * Content stays visible without JS: the hidden start state only applies under .js-reveal.
 */
export function useScrollReveal() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("js-reveal");

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );

    const observeAll = () =>
      document.querySelectorAll("[data-reveal]:not(.is-visible)").forEach((el) => io.observe(el));
    observeAll();

    const mo = new MutationObserver(observeAll);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
}

/** Window scroll position, throttled to animation frames. */
export function useScrollY() {
  const [y, setY] = useState(0);
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setY(window.scrollY));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  return y;
}

/** Current time, ticking every second. Null until mounted so SSR and client markup match. */
export function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export type Theme = "dark" | "light";

/** Dark is the default; the choice is kept in localStorage and applied as a class on <html>. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    setTheme(document.documentElement.classList.contains("light") ? "light" : "dark");
  }, []);

  const toggle = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    document.documentElement.classList.toggle("light", next === "light");
    try {
      localStorage.setItem("agx-theme", next);
    } catch {
      // Private mode: the theme still switches, it just isn't remembered.
    }
    setTheme(next);
  };

  return { theme, toggle };
}
