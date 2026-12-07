import { useState } from "react";
import { Menu, Moon, Sun } from "lucide-react";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Wordmark } from "./brand";
import { useTheme } from "./hooks";

const LEFT = [
  { href: "#collection", label: "Watches" },
  { href: "#details", label: "Details" },
];
const RIGHT = [
  { href: "#story", label: "Our Story" },
  { href: "#craft", label: "Craft" },
];

export function Header({ scrolled, onEnquire }: { scrolled: boolean; onEnquire: () => void }) {
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const link =
    "relative text-[11px] uppercase tracking-[0.3em] text-foreground/75 transition-colors hover:text-foreground after:absolute after:-bottom-1.5 after:left-0 after:h-px after:w-0 after:bg-gold after:transition-all hover:after:w-full";

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-500",
        scrolled
          ? "border-b border-foreground/10 bg-background/75 py-3 backdrop-blur-xl"
          : "border-b border-transparent py-6",
      )}
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-6 md:px-10">
        <div className="flex items-center gap-10">
          <button
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="text-foreground/80 transition hover:text-gold-ink lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <nav className="hidden items-center gap-10 lg:flex">
            {LEFT.map((l) => (
              <a key={l.href} href={l.href} className={link}>
                {l.label}
              </a>
            ))}
          </nav>
        </div>

        <a href="#top" aria-label="AGHORIX home">
          <Wordmark />
        </a>

        <div className="flex items-center justify-end gap-5 lg:gap-10">
          <nav className="hidden items-center gap-10 lg:flex">
            {RIGHT.map((l) => (
              <a key={l.href} href={l.href} className={link}>
                {l.label}
              </a>
            ))}
          </nav>
          <button
            onClick={toggle}
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            title={theme === "light" ? "Dark theme" : "Light theme"}
            className="grid h-9 w-9 place-items-center rounded-full border border-foreground/15 text-foreground/80 transition hover:border-gold hover:text-gold-ink"
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <button
            onClick={onEnquire}
            className="hidden border border-gold/60 px-5 py-2.5 text-[10px] uppercase tracking-[0.3em] text-gold-ink transition hover:bg-gold hover:text-on-gold light:rounded-full light:border-foreground light:bg-foreground light:text-background light:hover:border-gold sm:inline-block"
          >
            Enquire
          </button>
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-[85vw] max-w-sm border-foreground/10 bg-ink">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="mt-10">
            <Wordmark />
          </div>
          <nav className="mt-14 flex flex-col gap-7">
            {[...LEFT, ...RIGHT].map((l, i) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="flex items-baseline gap-4 font-display text-3xl font-light text-foreground transition hover:text-gold-ink"
              >
                <span className="text-xs text-gold-ink">0{i + 1}</span>
                {l.label}
              </a>
            ))}
          </nav>
          <button
            onClick={() => {
              setOpen(false);
              onEnquire();
            }}
            className="mt-14 w-full bg-gold py-4 text-xs uppercase tracking-[0.3em] text-on-gold"
          >
            Private enquiry
          </button>
        </SheetContent>
      </Sheet>
    </header>
  );
}
