import { useEffect, useState } from "react";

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

/**
 * True once the page is scrolled past `px`. Re-renders only when that answer flips,
 * not on every scroll frame, so the page stays still while the visitor scrolls.
 */
export function useScrolledPast(px: number) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setPast(window.scrollY > px));
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", check);
    };
  }, [px]);
  return past;
}

/*
 * One shared one-second ticker for every live clock on the page. It runs only while
 * something on screen is listening and the tab is visible.
 */
const tickers = new Set<(d: Date) => void>();
let tickId = 0;
function syncTicker() {
  const want = tickers.size > 0 && document.visibilityState === "visible";
  if (want && !tickId) {
    tickId = window.setInterval(() => {
      const d = new Date();
      tickers.forEach((t) => t(d));
    }, 1000);
  } else if (!want && tickId) {
    window.clearInterval(tickId);
    tickId = 0;
  }
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", syncTicker);

/**
 * Current time, ticking every second while `active`. Null until mounted so server and
 * client markup match.
 */
export function useNow(active = true) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    if (!active) return;
    tickers.add(setNow);
    syncTicker();
    return () => {
      tickers.delete(setNow);
      syncTicker();
    };
  }, [active]);
  return now;
}

/** True while the element is on (or near) the screen. */
export function useInView<T extends Element>(ref: React.RefObject<T | null>, margin = "200px") {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(!!e?.isIntersecting), {
      rootMargin: margin,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return inView;
}
export type Theme = "dark" | "light";

/** Light is the default; the choice is kept in localStorage and applied as a class on <html>. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    setTheme(document.documentElement.classList.contains("light") ? "light" : "dark");
  }, []);

  const toggle = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    document.documentElement.classList.toggle("light", next === "light");
    // The browser bar on phones follows the page.
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", next === "light" ? "#e9e7e4" : "#2f2f2f");
    try {
      localStorage.setItem("agx-theme", next);
    } catch {
      // Private mode: the theme still switches, it just isn't remembered.
    }
    setTheme(next);
  };

  return { theme, toggle };
}
