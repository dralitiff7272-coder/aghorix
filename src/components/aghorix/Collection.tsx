import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Banknote,
  Heart,
  Plus,
  Ruler,
  Share2,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { notifyWhenBack } from "@/lib/shop.functions";
import { DELIVERY_ESTIMATE, fitVerdict } from "./shop-content";
import { WHATSAPP_BG, WhatsAppIcon } from "./social";
import { TONE_BG, WatchStage, cutout, toneFor, type Tone } from "./Stage";
import { shop, useShop } from "./store";
import { WATCH_VT, openWatch } from "./transitions";
import {
  FILTER_LABEL,
  WATCHES,
  WHATSAPP_NUMBER,
  formatPrice,
  matchesFilter,
  type CollectionFilter,
  type Watch,
} from "./watches";

/** The everyday ways in; a style filter picked elsewhere joins them while active. */
const FILTERS: CollectionFilter[] = [null, "Men", "Women", "New", "Bestseller"];

type Sort = "featured" | "price-asc" | "price-desc" | "newest";
const SORTS: { v: Sort; l: string }[] = [
  { v: "featured", l: "Featured" },
  { v: "price-asc", l: "Price: low to high" },
  { v: "price-desc", l: "Price: high to low" },
  { v: "newest", l: "Newest first" },
];

const toneOf = (w: Watch) => toneFor(WATCHES.indexOf(w));
const badgeLabel = (b: NonNullable<Watch["badge"]>) =>
  b === "New" ? "New arrival" : b === "Bestseller" ? "Best seller" : b;
/** The label on a watch's photo: "Sold out" wins over its badge. */
const stageLabel = (w: Watch) => (w.soldOut ? "Sold out" : w.badge ? badgeLabel(w.badge) : null);

/** Heart toggle used on cards and in the watch dialog. */
export function WishButton({ w, className }: { w: Watch; className?: string }) {
  const on = useShop((s) => s.wishlist.includes(w.id));
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        shop.toggleWish(w.id);
        toast(on ? `Removed ${w.name} from your wishlist` : `Saved ${w.name} to your wishlist`);
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${w.name} from wishlist` : `Save ${w.name} to wishlist`}
      className={cn(
        "grid h-11 w-11 place-items-center rounded-full bg-chip/90 text-on-chip shadow-md transition hover:scale-105",
        className,
      )}
    >
      <Heart className={cn("h-4 w-4", on && "fill-[#e0245e] text-[#e0245e]")} />
    </button>
  );
}

export const addToCart = (w: Watch) => {
  if (w.soldOut || w.hidden) {
    toast.error(`${w.name} is sold out right now.`, {
      description: "Message us on WhatsApp and we'll tell you when it's back.",
    });
    return;
  }
  shop.addToCart(w.id);
  toast.success(`${w.name} added to your cart`, {
    action: { label: "View cart", onClick: () => shop.open("cart") },
  });
};

type Props = {
  family: CollectionFilter;
  onFamily: (f: CollectionFilter) => void;
};

export function Collection({ family, onFamily }: Props) {
  const [sort, setSort] = useState<Sort>("featured");

  const list = useMemo(() => {
    const out = WATCHES.filter((w) => !w.hidden && matchesFilter(w, family));
    if (sort === "price-asc") out.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") out.sort((a, b) => b.price - a.price);
    if (sort === "newest")
      out.sort((a, b) => Number(b.badge === "New") - Number(a.badge === "New"));
    return out;
  }, [family, sort]);

  const chips = FILTERS.includes(family) ? FILTERS : [...FILTERS, family];

  return (
    <section id="collection" className="relative scroll-mt-28 py-24 md:py-32">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <h2
              data-reveal
              className="font-display text-[clamp(2.75rem,6vw,5.5rem)] leading-[0.95]"
            >
              The collection
            </h2>
            <p data-reveal className="mt-5 max-w-md text-muted-foreground">
              Watches for men and women, every one with its price in Pakistan. Tap a watch for
              details, sizes and delivery.
            </p>
          </div>

          <div data-reveal className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Filter the collection" className="flex flex-wrap gap-2">
              {chips.map((f) => (
                <button
                  key={f ?? "all"}
                  onClick={() => onFamily(f)}
                  aria-pressed={family === f}
                  className={cn(
                    "inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-[13px] transition-colors duration-300",
                    family === f
                      ? "border-gold bg-gold text-on-gold"
                      : "border-foreground/15 text-foreground light:text-foreground/90 hover:border-foreground/40 hover:text-foreground",
                  )}
                >
                  {f ? FILTER_LABEL[f] : "All"}
                  {f !== null && !FILTERS.includes(f) && <X className="h-3 w-3" aria-hidden />}
                </button>
              ))}
            </div>
            <label className="ml-auto lg:ml-2">
              <span className="sr-only">Sort the collection</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="h-11 cursor-pointer rounded-full border border-foreground/15 bg-foreground/[0.03] px-4 pr-8 text-[13px] text-foreground focus:border-gold focus:outline-none"
              >
                {SORTS.map((s) => (
                  <option key={s.v} value={s.v} className="bg-background">
                    {s.l}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {list.length === 0 ? (
          <div className="mt-14">
            <p className="rounded-3xl border border-dashed border-foreground/15 px-6 py-16 text-center text-muted-foreground">
              No watch in this selection yet.{" "}
              <button
                onClick={() => onFamily(null)}
                className="text-gold-ink underline underline-offset-4"
              >
                See every watch
              </button>
            </p>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4 lg:gap-y-14">
            {list.map((w, i) => (
              <article
                key={w.id}
                className="group min-w-0 animate-in fade-in slide-in-from-bottom-6 duration-700 fill-mode-both motion-reduce:animate-none"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="relative">
                  <button
                    onClick={(e) => openWatch(w.id, e.currentTarget)}
                    className="relative block aspect-[4/5] w-full overflow-hidden rounded-2xl md:rounded-3xl"
                    aria-label={`View ${w.name}`}
                  >
                    <WatchStage
                      src={w.image}
                      alt={w.name}
                      tone={toneOf(w)}
                      className="absolute inset-0"
                      imgClassName="transition-[scale] duration-[1.4s] ease-out-expo group-hover:scale-[1.06]"
                    >
                      {stageLabel(w) && (
                        <span className="absolute left-3 top-3 rounded-full bg-badge px-2.5 py-1 font-mono text-[11px] text-white md:left-4 md:top-4 md:px-3 md:text-xs">
                          {stageLabel(w)}
                        </span>
                      )}
                    </WatchStage>
                  </button>
                  <WishButton w={w} className="absolute right-2 top-2 md:right-3 md:top-3" />
                </div>
                <div className="mt-4 flex items-start justify-between gap-2 px-0.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs text-muted-foreground">
                      {w.family} · {w.gender}
                    </p>
                    <h3 className="mt-1 font-display text-lg leading-tight md:text-2xl">
                      {w.name}
                    </h3>
                    <p className="mt-1 font-mono text-sm tabular-nums text-foreground">
                      {formatPrice(w.price)}
                    </p>
                  </div>
                  <button
                    onClick={() => addToCart(w)}
                    aria-label={`Add ${w.name} to cart`}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold text-on-gold transition hover:bg-gold-soft xl:inline-flex xl:w-auto xl:gap-1.5 xl:px-4 xl:text-xs xl:font-medium"
                  >
                    <Plus className="h-4 w-4" />
                    <span className="hidden xl:inline">Add to cart</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** Small card for "You may also like" and "Recently viewed". */
/** With `asLink` it links to the watch page instead of opening the pop-up. */
export function MiniCard({ w, asLink }: { w: Watch; asLink?: boolean }) {
  const Tag = asLink ? "a" : "button";
  return (
    <Tag
      {...(asLink
        ? { href: `/watch/${w.id}` }
        : { onClick: (e: React.MouseEvent) => openWatch(w.id, e.currentTarget) })}
      className="group block text-left"
    >
      <WatchStage
        src={w.image}
        tone={toneOf(w)}
        className="aspect-square rounded-2xl"
        imgClassName="h-[78%] transition-[scale] duration-700 group-hover:scale-105"
      />
      <p className="mt-2 truncate text-sm">{w.name}</p>
      <p className="font-mono text-xs tabular-nums text-muted-foreground">{formatPrice(w.price)}</p>
    </Tag>
  );
}

export const watchPath = (w: Watch) => `/watch/${w.id}`;

export const orderOnWhatsApp = (w: Watch) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hi AG HORIX, I'd like to order the ${w.name} (${formatPrice(w.price)}). Is it available?`,
  )}`;

export const relatedTo = (watch: Watch) =>
  WATCHES.filter((w) => !w.hidden && w.id !== watch.id && w.gender === watch.gender)
    .sort((a, b) => Number(b.family === watch.family) - Number(a.family === watch.family))
    .slice(0, 3);

async function share(w: Watch) {
  const url = `${window.location.origin}${watchPath(w)}`;
  const text = `${w.name} by AG HORIX, ${formatPrice(w.price)}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: w.name, text, url });
      return;
    } catch {
      // Cancelled: fall through to copying the link.
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  } catch {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank");
  }
}

/* ---------------- Dial magnifier ---------------- */

const LOUPE = 190; // loupe diameter, px
const ZOOM = 2.6;

/**
 * The watch on its stage, with a loupe that follows a mouse or pen to show the dial up
 * close. Touch screens keep the plain picture (pinch-zoom already does the job there).
 */
function LoupeStage({ watch, tone }: { watch: Watch; tone: Tone }) {
  const box = useRef<HTMLDivElement>(null);
  const [p, setP] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const move = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setP({ x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height });
  };

  return (
    <div
      ref={box}
      onPointerMove={move}
      onPointerLeave={() => setP(null)}
      className="relative h-full cursor-zoom-in [@media(hover:none)]:cursor-auto"
    >
      <WatchStage
        src={watch.image}
        alt={watch.name}
        tone={tone}
        eager
        className="h-full"
        imgClassName="h-[78%]"
      />
      {p && (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute z-10 overflow-hidden rounded-full shadow-[0_18px_40px_-12px_rgb(0_0_0/0.6),0_0_0_2px_var(--chip)]",
            TONE_BG[tone],
          )}
          style={{ width: LOUPE, height: LOUPE, left: p.x - LOUPE / 2, top: p.y - LOUPE / 2 }}
        >
          <div
            className="absolute"
            style={{
              width: p.w * ZOOM,
              height: p.h * ZOOM,
              left: LOUPE / 2 - p.x * ZOOM,
              top: LOUPE / 2 - p.y * ZOOM,
            }}
          >
            <img
              src={cutout(watch.image)}
              alt=""
              className="absolute left-1/2 top-1/2 h-[78%] w-auto max-w-[86%] -translate-x-1/2 -translate-y-1/2 object-contain"
            />
          </div>
        </div>
      )}
      <span className="pointer-events-none absolute bottom-4 right-4 hidden rounded-full bg-badge/80 px-3 py-1 text-[11px] text-white [@media(hover:hover)]:inline">
        Move over the dial to look closer
      </span>
    </div>
  );
}

/* ---------------- Wrist fit ---------------- */

const WRIST_KEY = "agx-wrist";

function FitCheck({ watch }: { watch: Watch }) {
  const [cm, setCm] = useState("");
  useEffect(() => {
    try {
      setCm(localStorage.getItem(WRIST_KEY) ?? "");
    } catch {
      // Storage blocked: the field just starts empty.
    }
  }, []);
  const save = (v: string) => {
    setCm(v);
    try {
      localStorage.setItem(WRIST_KEY, v);
    } catch {
      // Not remembered, still works.
    }
  };
  const verdict = fitVerdict(watch, Number(cm.replace(",", ".")));

  return (
    <div className="rounded-2xl border border-foreground/10 p-4">
      <label className="flex flex-wrap items-center gap-3 text-sm">
        <Ruler className="h-4 w-4 shrink-0 text-gold-ink" />
        <span>Your wrist</span>
        <span className="relative">
          <input
            inputMode="decimal"
            value={cm}
            onChange={(e) => save(e.target.value)}
            placeholder="16.5"
            aria-label="Your wrist size in centimetres"
            className="h-11 w-24 rounded-full border border-foreground/15 bg-foreground/[0.03] px-4 pr-9 font-mono text-sm tabular-nums focus:border-gold focus:outline-none"
          />
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
            cm
          </span>
        </span>
        <button
          type="button"
          onClick={() => shop.open("sizeGuide")}
          className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          How to measure
        </button>
      </label>
      <p aria-live="polite" className="mt-2 min-h-5 text-sm text-muted-foreground">
        {verdict ?? "Enter your wrist size to see how this case will sit on you."}
      </p>
    </div>
  );
}

/* ---------------- Detail view (dialog and product page) ---------------- */

type DetailProps = {
  watch: Watch;
  onEnquire: (w: Watch) => void;
  /** Heading and description elements: Radix's in the dialog, plain h1/p on the page. */
  Title: React.ElementType;
  Description: React.ElementType;
  /** On the standalone page the panel is not part of the zoom-open transition. */
  page?: boolean;
};

/** On a sold-out watch: leave a number and the shop messages you when it's back. */
function NotifyWhenBack({ watch }: { watch: Watch }) {
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [err, setErr] = useState<string | null>(null);
  if (state === "done")
    return (
      <p className="mt-3 rounded-2xl border border-foreground/10 px-4 py-3 text-sm">
        Thank you. We'll message you on WhatsApp when the {watch.name} is back.
      </p>
    );
  return (
    <form
      className="mt-3 space-y-2 rounded-2xl border border-foreground/10 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        setErr(null);
        try {
          const r = await notifyWhenBack({ data: { productId: watch.id, phone } });
          if (r.ok) setState("done");
          else {
            setErr(r.error);
            setState("idle");
          }
        } catch {
          setErr("Couldn't save that right now. Message us on WhatsApp instead.");
          setState("idle");
        }
      }}
    >
      <p className="text-sm font-medium">Tell me when it's back</p>
      <div className="flex gap-2">
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="03XX XXXXXXX"
          inputMode="tel"
          aria-label="Your mobile number"
          className="h-11 w-full rounded-full border border-foreground/15 bg-foreground/[0.03] px-4 text-sm placeholder:text-foreground/40 focus:border-gold focus:outline-none"
        />
        <button
          disabled={state === "busy" || phone.trim().length < 10}
          className="h-11 shrink-0 rounded-full bg-gold px-5 text-sm font-medium text-on-gold disabled:opacity-50"
        >
          Notify me
        </button>
      </div>
      {err && <p className="text-xs text-destructive">{err}</p>}
    </form>
  );
}

export function WatchDetails({ watch, onEnquire, Title, Description, page }: DetailProps) {
  // Extra photos uploaded in the admin panel: thumbnails switch the main stage.
  const [shown, setShown] = useState(0);
  useEffect(() => setShown(0), [watch.id]);
  const photos = watch.gallery ?? [watch.image];
  const stageWatch = photos[shown] ? { ...watch, image: photos[shown] } : watch;
  return (
    <div className="grid md:grid-cols-2">
      <div
        className={cn(
          "relative aspect-[4/5]",
          // Dialog: the panel fills its column. Page: a 4:5 panel that stays in view while the
          // details scroll past it.
          page
            ? "md:sticky md:top-24 md:max-h-[calc(100vh-7rem)] md:self-start"
            : "md:aspect-auto md:min-h-[600px]",
        )}
        {...(page
          ? {}
          : { "data-watch-detail-stage": "", style: { viewTransitionName: WATCH_VT } })}
      >
        <LoupeStage watch={stageWatch} tone={toneOf(watch)} />
        {photos.length > 1 && (
          <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center gap-2">
            {photos.map((src, i) => (
              <button
                key={src}
                onClick={() => setShown(i)}
                aria-label={`Photo ${i + 1} of ${photos.length}`}
                aria-current={i === shown || undefined}
                className={cn(
                  "h-12 w-12 overflow-hidden rounded-xl border bg-background/70 backdrop-blur transition",
                  i === shown ? "border-gold" : "border-foreground/15 opacity-70 hover:opacity-100",
                )}
              >
                <img src={cutout(src)} alt="" className="h-full w-full object-contain" />
              </button>
            ))}
          </div>
        )}
        {stageLabel(watch) && (
          <span className="absolute left-5 top-5 z-10 rounded-full bg-badge px-3 py-1 font-mono text-[11px] text-white">
            {stageLabel(watch)}
          </span>
        )}
      </div>
      <div className="flex flex-col p-7 md:p-10">
        <p className="text-sm text-gold-ink">
          {watch.family} · {watch.gender}
        </p>
        <Title className="mt-2 font-display text-4xl md:text-5xl">{watch.name}</Title>
        <p className="mt-1 font-display text-xl italic text-muted-foreground">{watch.tagline}</p>
        <p className="mt-5 font-mono text-3xl tabular-nums">{formatPrice(watch.price)}</p>

        <div className="mt-6 grid grid-cols-[1fr_auto_auto] gap-2">
          <button
            onClick={() => addToCart(watch)}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gold px-6 text-sm font-medium text-on-gold transition-colors hover:bg-gold-soft"
          >
            <ShoppingBag className="h-4 w-4" />
            {watch.soldOut ? "Sold out" : "Add to cart"}
          </button>
          <WishButton
            w={watch}
            className="h-12 w-12 bg-foreground/[0.06] text-foreground shadow-none"
          />
          <button
            onClick={() => share(watch)}
            aria-label={`Share ${watch.name}`}
            className="grid h-12 w-12 place-items-center rounded-full bg-foreground/[0.06] transition hover:bg-foreground/10"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>
        {watch.soldOut && <NotifyWhenBack watch={watch} />}
        <a
          href={orderOnWhatsApp(watch)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "mt-2 inline-flex h-12 items-center justify-center gap-2 rounded-full text-sm font-semibold",
            WHATSAPP_BG,
          )}
        >
          <WhatsAppIcon className="h-5 w-5" />
          Order on WhatsApp
        </a>

        <ul className="mt-6 space-y-2.5 text-sm">
          <li className="flex items-center gap-3">
            <Truck className="h-4 w-4 shrink-0 text-gold-ink" />
            {DELIVERY_ESTIMATE}
          </li>
          <li className="flex items-center gap-3">
            <Banknote className="h-4 w-4 shrink-0 text-gold-ink" />
            Cash on Delivery · 7-day exchange
          </li>
        </ul>

        <div className="mt-5">
          <FitCheck watch={watch} />
        </div>

        <Description className="mt-6 leading-relaxed text-muted-foreground">
          {watch.description}
        </Description>

        <dl className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
          {watch.specs.map((s) => (
            <div key={s.label} className="flex justify-between gap-6 py-3 text-sm">
              <dt className="text-muted-foreground">{s.label}</dt>
              <dd className="text-right font-mono text-[13px]">{s.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => onEnquire(watch)}
            className="min-h-11 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Have a question? Ask us on WhatsApp
          </button>
          {!page && (
            <a
              href={watchPath(watch)}
              className="inline-flex min-h-11 items-center gap-1.5 text-sm text-gold-ink underline-offset-4 hover:underline"
            >
              Full page
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

/** Pop-up detail view, opened from cards, the hero and search. */
export function WatchDialog({ onEnquire }: { onEnquire: (w: Watch) => void }) {
  const id = useShop((s) => s.viewing);
  const watch = WATCHES.find((w) => w.id === id) ?? null;
  const related = watch ? relatedTo(watch) : [];

  return (
    <Dialog open={!!watch} onOpenChange={(o) => !o && shop.view(null)}>
      <DialogContent className="max-h-[92vh] max-w-5xl gap-0 overflow-y-auto border-foreground/10 bg-card p-0 sm:rounded-3xl">
        {watch && (
          <>
            <WatchDetails
              watch={watch}
              onEnquire={onEnquire}
              Title={DialogTitle}
              Description={DialogDescription}
            />
            {related.length > 0 && (
              <div className="border-t border-foreground/10 p-7 md:p-10">
                <p className="font-display text-2xl">You may also like</p>
                <div className="mt-5 grid grid-cols-3 gap-4">
                  {related.map((w) => (
                    <MiniCard key={w.id} w={w} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
