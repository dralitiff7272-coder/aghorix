import { useEffect, useState } from "react";
import { Heart, Menu, Moon, PackageSearch, Search, ShoppingBag, Sun } from "lucide-react";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Wordmark } from "./brand";
import { useTheme } from "./hooks";
import { ANNOUNCEMENTS } from "./shop-content";
import { shop, useShop } from "./store";
import type { CollectionFilter } from "./watches";

/** Thin offer bar above the navigation; on small screens the offers rotate. */
function AnnouncementBar() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % ANNOUNCEMENTS.length), 3500);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="bg-announce text-on-announce">
      <p className="mx-auto hidden max-w-[1440px] items-center justify-center gap-4 px-6 py-1 text-[12px] font-medium md:flex">
        {ANNOUNCEMENTS.map((a, k) => (
          <span key={a} className="flex items-center gap-4">
            {k > 0 && <span className="h-1 w-1 rounded-full bg-current opacity-50" />}
            {a}
          </span>
        ))}
      </p>
      <p
        key={i}
        aria-live="off"
        className="animate-in fade-in px-6 py-1 text-center text-[12px] font-medium duration-500 md:hidden"
      >
        {ANNOUNCEMENTS[i]}
      </p>
    </div>
  );
}

function CountBadge({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gold px-1 font-mono text-[10px] font-medium text-on-gold">
      {n}
    </span>
  );
}

type NavItem = { label: string; href: string; filter?: CollectionFilter };

const NAV: NavItem[] = [
  { label: "Home", href: "#top" },
  { label: "Men", href: "#collection", filter: "Men" },
  { label: "Women", href: "#collection", filter: "Women" },
  { label: "New Arrivals", href: "#collection", filter: "New" },
  { label: "Best Sellers", href: "#collection", filter: "Bestseller" },
  { label: "Contact Us", href: "#contact" },
];

export function Header({
  scrolled,
  onPick,
  home = true,
}: {
  scrolled: boolean;
  /** False on other pages: section links then lead back to the home page. */
  home?: boolean;
  /** Filters the collection and scrolls to it. */
  onPick: (f: CollectionFilter) => void;
}) {
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const cartCount = useShop((s) => s.cart.reduce((n, l) => n + l.qty, 0));
  const wishCount = useShop((s) => s.wishlist.length);
  const iconBtn =
    "relative grid h-10 w-10 shrink-0 place-items-center rounded-full min-[400px]:h-11 min-[400px]:w-11 md:h-10 md:w-10 text-foreground light:text-foreground/90 transition hover:bg-foreground/5 hover:text-foreground";

  const at = (href: string) => (home ? href : `/${href}`);
  const go = (item: NavItem) => (e: React.MouseEvent) => {
    const fromMenu = open;
    setOpen(false);
    if (item.filter !== undefined) {
      e.preventDefault();
      const f = item.filter;
      // Let the mobile sheet release its scroll lock before scrolling to the collection.
      if (fromMenu) window.setTimeout(() => onPick(f), 350);
      else onPick(f);
    }
  };

  const link =
    "relative whitespace-nowrap text-[13px] text-foreground light:text-foreground/90 transition-colors duration-300 hover:text-foreground after:absolute after:-bottom-1.5 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-500 after:ease-out-expo hover:after:scale-x-100";

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 text-foreground transition-[background-color,border-color] duration-500",
        scrolled
          ? "border-b border-foreground/10 bg-background/80 backdrop-blur-xl backdrop-saturate-150"
          : // Over the hero: a dark bar in the dark theme, a solid grey bar in the light theme.
            "header-top border-b border-white/5 bg-header-bar backdrop-blur-xl light:border-black/10 light:bg-[var(--header-bar-light)]",
      )}
    >
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-500 ease-out-expo",
          scrolled ? "grid-rows-[0fr]" : "grid-rows-[1fr]",
        )}
      >
        <div className="overflow-hidden">
          <AnnouncementBar />
        </div>
      </div>
      <div
        className={cn(
          "mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 transition-[padding] duration-500 sm:gap-4 sm:px-5 md:px-10",
          scrolled ? "py-1.5" : "py-2",
        )}
      >
        <a href={home ? "#top" : "/"} aria-label="AG HORIX home" className="shrink-0">
          {/* Below 380px only the monogram fits beside Track order, search, wishlist, cart, menu. */}
          <Wordmark nameClassName="max-[379px]:hidden" />
        </a>

        <div className="flex items-center gap-0.5 sm:gap-1.5 xl:gap-2">
          <nav aria-label="Main" className="mr-4 hidden items-center gap-7 xl:flex">
            {NAV.map((item) => (
              <a key={item.label} href={at(item.href)} onClick={go(item)} className={link}>
                {item.label}
              </a>
            ))}
          </nav>
          {/* Always in view, so customers can find their order without scrolling to the footer. */}
          <a
            href="/track"
            aria-label="Track your order"
            title="Track your order"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-full bg-gold text-[13px] font-medium text-on-gold transition min-[400px]:h-11 min-[400px]:w-11 sm:mr-1 sm:w-auto sm:border sm:border-foreground/20 sm:bg-transparent sm:px-4 sm:text-foreground sm:hover:border-gold sm:hover:text-gold-ink md:h-10"
          >
            <PackageSearch className="h-[18px] w-[18px]" />
            <span className="hidden sm:inline">Track order</span>
          </a>
          <button
            onClick={() => shop.open("search")}
            aria-label="Search watches"
            className={iconBtn}
          >
            <Search className="h-[18px] w-[18px]" />
          </button>
          <button
            onClick={() => shop.open("wishlist")}
            aria-label={`Wishlist, ${wishCount} saved`}
            className={iconBtn}
          >
            <Heart className="h-[18px] w-[18px]" />
            <CountBadge n={wishCount} />
          </button>
          <button
            onClick={() => shop.open("cart")}
            aria-label={`Cart, ${cartCount} items`}
            className={iconBtn}
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
            <CountBadge n={cartCount} />
          </button>
          <button
            onClick={toggle}
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            title={theme === "light" ? "Dark theme" : "Light theme"}
            className="hidden h-11 w-11 shrink-0 place-items-center rounded-full border md:h-10 md:w-10 border-foreground/15 sm:grid text-foreground light:text-foreground/90 transition hover:border-gold hover:text-gold-ink"
          >
            {/* Chosen by CSS so the right icon shows from the first paint. */}
            <Moon className="hidden h-4 w-4 light:block" />
            <Sun className="h-4 w-4 light:hidden" />
          </button>
          <button
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="-mr-2 grid h-10 w-10 shrink-0 place-items-center text-foreground light:text-foreground/90 transition hover:text-gold-ink min-[400px]:h-11 min-[400px]:w-11 xl:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-[86vw] max-w-sm border-foreground/10 bg-ink">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="mt-10">
            <Wordmark />
          </div>
          <button
            onClick={toggle}
            className="mt-10 inline-flex h-11 items-center gap-3 rounded-full border border-foreground/15 px-5 text-sm text-foreground light:text-foreground/85 transition hover:border-gold hover:text-gold-ink"
          >
            {/* Chosen by CSS so the right icon shows from the first paint. */}
            <Moon className="hidden h-4 w-4 light:block" />
            <Sun className="h-4 w-4 light:hidden" />
            {theme === "light" ? "Dark theme" : "Light theme"}
          </button>
          <nav aria-label="Mobile" className="mt-10 flex flex-col gap-7">
            {NAV.map((item) => (
              <a
                key={item.label}
                href={at(item.href)}
                onClick={go(item)}
                className="font-display text-3xl text-foreground transition hover:text-gold-ink"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <a
            href="/track"
            className="mt-10 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gold px-6 text-sm font-medium text-on-gold transition-colors hover:bg-gold-soft"
          >
            <PackageSearch className="h-4 w-4" />
            Track your order
          </a>
        </SheetContent>
      </Sheet>
    </header>
  );
}
