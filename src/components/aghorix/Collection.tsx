import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./brand";
import { WATCHES, formatPrice, type Watch, type WatchFamily } from "./watches";

const FILTERS: (WatchFamily | null)[] = [null, "Automatic", "Classic", "Jewellery"];

type Props = {
  family: WatchFamily | null;
  onFamily: (f: WatchFamily | null) => void;
  onEnquire: (w: Watch | null) => void;
};

export function Collection({ family, onFamily, onEnquire }: Props) {
  const rail = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState<Watch | null>(null);
  const list = family ? WATCHES.filter((w) => w.family === family) : WATCHES;

  const updateProgress = () => {
    const el = rail.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setProgress(max > 0 ? el.scrollLeft / max : 1);
  };

  useEffect(() => {
    rail.current?.scrollTo({ left: 0, behavior: "smooth" });
    requestAnimationFrame(updateProgress);
  }, [family]);

  const nudge = (dir: 1 | -1) => {
    const el = rail.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section id="collection" className="relative scroll-mt-20 py-32 md:py-40">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
          <div>
            <div data-reveal>
              <Eyebrow>Eight signatures</Eyebrow>
            </div>
            <h2
              data-reveal
              className="mt-6 font-display text-[clamp(2.8rem,6vw,5.5rem)] font-light leading-[0.95]"
            >
              THE <span className="text-gold-gradient">COLLECTION</span>
            </h2>
            <p data-reveal className="mt-6 max-w-md font-light text-muted-foreground">
              A masterpiece for every ambition. Select a piece to see its details.
            </p>
          </div>

          <div data-reveal className="flex flex-wrap items-center gap-3">
            {FILTERS.map((f) => (
              <button
                key={f ?? "all"}
                onClick={() => onFamily(f)}
                className={cn(
                  "rounded-full border px-5 py-2.5 text-[10px] uppercase tracking-[0.28em] transition",
                  family === f
                    ? "border-gold bg-gold text-on-gold"
                    : "border-foreground/15 text-foreground/70 hover:border-gold/60 hover:text-foreground",
                )}
              >
                {f ?? "All"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        ref={rail}
        onScroll={updateProgress}
        className="no-scrollbar mt-16 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-6 pb-4 md:px-10 xl:px-[max(2.5rem,calc((100vw-1440px)/2+2.5rem))]"
      >
        {list.map((w, i) => (
          <article
            key={`${family}-${w.id}`}
            className="group w-[78vw] shrink-0 snap-start animate-in fade-in slide-in-from-bottom-6 duration-700 fill-mode-both sm:w-[340px]"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <button
              onClick={() => setActive(w)}
              className="relative block aspect-[4/5] w-full overflow-hidden bg-card light:rounded-[2rem] light:shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)]"
              aria-label={`View ${w.name}`}
            >
              <img
                src={w.image}
                alt={w.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.07]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-60 transition-opacity group-hover:opacity-90" />
              {w.badge && (
                <span className="absolute left-5 top-5 bg-gold px-3 py-1 text-[9px] font-medium uppercase tracking-[0.25em] text-on-gold">
                  {w.badge}
                </span>
              )}
              <span className="absolute bottom-5 right-5 grid h-11 w-11 translate-y-3 place-items-center rounded-full border border-white/40 bg-black/30 text-white opacity-0 backdrop-blur transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                <Plus className="h-4 w-4" />
              </span>
              <span className="absolute bottom-5 left-5 max-w-[70%] text-left font-display text-lg italic text-white/0 transition-colors duration-500 group-hover:text-white/90">
                {w.tagline}
              </span>
            </button>
            <div className="mt-5 flex items-baseline justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                  {w.family}
                </p>
                <h3 className="mt-1 font-display text-2xl">{w.name}</h3>
              </div>
              <p className="text-sm text-gold-ink">{formatPrice(w.price)}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="mx-auto mt-10 flex max-w-[1440px] items-center gap-8 px-6 md:px-10">
        <div className="relative h-px flex-1 bg-foreground/10">
          <div
            className="absolute inset-y-0 left-0 bg-gold transition-[width] duration-300"
            style={{ width: `${Math.max(12, progress * 100)}%` }}
          />
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => nudge(-1)}
            aria-label="Previous watches"
            className="grid h-12 w-12 place-items-center rounded-full border border-foreground/20 transition hover:border-gold hover:text-gold-ink"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => nudge(1)}
            aria-label="Next watches"
            className="grid h-12 w-12 place-items-center rounded-full border border-foreground/20 transition hover:border-gold hover:text-gold-ink"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <WatchDialog
        watch={active}
        onClose={() => setActive(null)}
        onEnquire={(w) => {
          setActive(null);
          onEnquire(w);
        }}
      />
    </section>
  );
}

function WatchDialog({
  watch,
  onClose,
  onEnquire,
}: {
  watch: Watch | null;
  onClose: () => void;
  onEnquire: (w: Watch) => void;
}) {
  return (
    <Dialog open={!!watch} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-5xl gap-0 overflow-y-auto border-foreground/10 bg-card p-0 sm:rounded-none">
        {watch && (
          <div className="grid md:grid-cols-2">
            <div className="relative aspect-[4/5] bg-ink md:aspect-auto">
              <img src={watch.image} alt={watch.name} className="h-full w-full object-cover" />
            </div>
            <div className="flex flex-col p-8 md:p-12">
              <p className="text-[10px] uppercase tracking-[0.35em] text-gold-ink">
                {watch.family} {watch.badge ? `· ${watch.badge}` : ""}
              </p>
              <DialogTitle className="mt-4 font-display text-4xl font-light md:text-5xl">
                {watch.name}
              </DialogTitle>
              <p className="mt-2 font-display text-xl italic text-gold-soft">{watch.tagline}</p>
              <DialogDescription className="mt-6 font-light leading-relaxed text-muted-foreground">
                {watch.description}
              </DialogDescription>

              <dl className="mt-8 divide-y divide-foreground/10 border-y border-foreground/10">
                {watch.specs.map((s) => (
                  <div key={s.label} className="flex justify-between gap-6 py-3.5 text-sm">
                    <dt className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
                      {s.label}
                    </dt>
                    <dd className="text-right font-light">{s.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-auto flex items-center justify-between gap-6 pt-10">
                <p className="font-display text-3xl text-gold-ink">{formatPrice(watch.price)}</p>
                <button
                  onClick={() => onEnquire(watch)}
                  className="group inline-flex items-center gap-3 bg-gold px-7 py-4 text-[11px] font-medium uppercase tracking-[0.25em] text-on-gold transition hover:bg-gold-soft"
                >
                  Enquire
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
