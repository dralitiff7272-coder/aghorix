import { Banknote, RefreshCw, ShieldCheck, Star, Truck } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { MiniCard } from "./Collection";
import { FAQ, PAYMENT_METHOD, REVIEWS, TRUST } from "./shop-content";
import { INSTAGRAM_URL } from "./watches";
import { useShop } from "./store";
import { WATCHES, type Watch } from "./watches";

const ICONS = { cod: Banknote, ship: Truck, exchange: RefreshCw, warranty: ShieldCheck };

/** The cash mark shown beside "Cash on Delivery". */
export function PaymentMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-foreground/8 text-foreground",
        className,
      )}
    >
      <Banknote className="h-[46%] w-[46%]" aria-hidden />
    </span>
  );
}

/** Cash on Delivery, delivery, exchange and warranty, then how payment works. */
export function TrustBadges() {
  return (
    <section aria-label="Why shop with AG HORIX" className="px-6 pt-16 md:px-10">
      <div className="mx-auto max-w-[1440px] rounded-3xl border border-foreground/10 bg-card/60">
        <ul className="grid divide-foreground/10 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x">
          {TRUST.map((t) => {
            const Icon = ICONS[t.k];
            return (
              <li key={t.k} className="flex items-start gap-4 p-6 md:p-7">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold/15 text-gold-ink">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-medium">{t.t}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{t.b}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-col gap-4 border-t border-foreground/10 px-6 py-5 md:flex-row md:items-center md:gap-6 md:px-7">
          <p className="shrink-0 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Payment
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="flex h-12 items-center gap-2.5 rounded-full border border-foreground/10 bg-background py-1.5 pl-1.5 pr-4 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_6px_16px_-10px_rgb(0_0_0/0.25)]">
              <PaymentMark className="h-9 w-9" />
              <span className="text-[13px] font-medium leading-tight text-foreground">
                {PAYMENT_METHOD}
              </span>
            </span>
            <span className="text-sm text-muted-foreground">
              Pay in cash when your watch arrives. No advance payment.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Watches this visitor opened earlier, newest first. Hidden until there are some. */
export function RecentlyViewed() {
  const ids = useShop((s) => s.recent);
  const items = ids
    .map((id) => WATCHES.find((w) => w.id === id))
    .filter((w): w is Watch => !!w)
    .slice(0, 6);
  if (items.length < 2) return null;
  return (
    <section aria-label="Recently viewed" className="px-6 pb-8 md:px-10">
      <div className="mx-auto max-w-[1440px]">
        <h2 className="font-display text-3xl">Recently viewed</h2>
        <div className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {items.map((w) => (
            <MiniCard key={w.id} w={w} />
          ))}
        </div>
      </div>
    </section>
  );
}

type Review = (typeof REVIEWS)[number];

/** Five stars, filled up to the rating. */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  const r = Math.round(rating);
  return (
    <span
      role="img"
      aria-label={`Rated ${rating.toFixed(1).replace(/\.0$/, "")} out of 5`}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={cn(
            "h-4 w-4",
            i <= r ? "fill-[#e0a03c] text-[#e0a03c]" : "fill-transparent text-foreground/25",
          )}
        />
      ))}
    </span>
  );
}

/** Average rating and count, for reviews that carry a rating. */
export function ratingOf(list: readonly Review[]) {
  const rated = list.filter((r) => r.rating);
  if (!rated.length) return null;
  const avg = rated.reduce((s, r) => s + (r.rating ?? 0), 0) / rated.length;
  return { avg, count: rated.length };
}

function RatingSummary({ list }: { list: readonly Review[] }) {
  const s = ratingOf(list);
  if (!s) return null;
  return (
    <p className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
      <Stars rating={s.avg} className="[&_svg]:h-5 [&_svg]:w-5" />
      <span>
        <span className="font-mono text-base text-foreground">{s.avg.toFixed(1)}</span> out of 5 ·{" "}
        {s.count} {s.count === 1 ? "review" : "reviews"}
      </span>
    </p>
  );
}

function ReviewCard({ r, showWatch = true }: { r: Review; showWatch?: boolean }) {
  const w = showWatch ? WATCHES.find((x) => x.id === r.watch) : undefined;
  return (
    <li className="flex flex-col rounded-3xl border border-foreground/10 bg-card/60 p-7">
      {!!r.rating && <Stars rating={r.rating} className="mb-4" />}
      <blockquote className="font-display text-xl leading-snug">“{r.text}”</blockquote>
      <p className="mt-auto pt-5 text-sm text-muted-foreground">
        {r.name}, {r.city}
        {w && <span className="text-foreground light:text-foreground/90"> · {w.name}</span>}
      </p>
    </li>
  );
}

/** Words from real customers, approved in the admin panel. Renders nothing until there are some. */
export function Reviews() {
  if (!REVIEWS.length) return null;
  return (
    <section aria-labelledby="reviews" className="px-6 py-24 md:px-10 md:py-28">
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-4">
            <h2
              id="reviews"
              data-reveal
              className="font-display text-[clamp(2.4rem,5vw,4rem)] leading-none"
            >
              Worn across Pakistan.
            </h2>
            <RatingSummary list={REVIEWS} />
          </div>
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-gold-ink underline-offset-4 hover:underline"
          >
            More on Instagram
          </a>
        </div>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {REVIEWS.slice(0, 6).map((r, i) => (
            <ReviewCard key={`${i}-${r.name}`} r={r} />
          ))}
        </ul>
      </div>
    </section>
  );
}

/** A watch's own reviews, for its page. Renders nothing until it has some. */
export function WatchReviews({ watch }: { watch: Watch }) {
  const list = REVIEWS.filter((r) => r.watch === watch.id);
  if (!list.length) return null;
  return (
    <section aria-labelledby="watch-reviews" className="mt-20">
      <h2 id="watch-reviews" className="font-display text-3xl md:text-4xl">
        What customers say
      </h2>
      <div className="mt-3">
        <RatingSummary list={list} />
      </div>
      <ul className="mt-8 grid gap-5 md:grid-cols-3">
        {list.slice(0, 9).map((r, i) => (
          <ReviewCard key={`${i}-${r.name}`} r={r} showWatch={false} />
        ))}
      </ul>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-28 px-6 py-24 md:px-10 md:py-32">
      <div className="mx-auto grid max-w-[1440px] gap-12 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 data-reveal className="font-display text-[clamp(2.6rem,5vw,4.5rem)] leading-[1]">
            Before you order.
          </h2>
          <p data-reveal className="mt-6 max-w-sm text-muted-foreground">
            Payment, delivery, exchange and warranty. Anything else, message us on WhatsApp and we
            reply the same day.
          </p>
        </div>
        <Accordion type="single" collapsible className="border-t border-foreground/10">
          {FAQ.map((f, i) => (
            <AccordionItem key={f.q} value={`q${i}`} className="border-foreground/10">
              <AccordionTrigger className="py-5 text-left font-display text-xl hover:no-underline">
                {f.q}
              </AccordionTrigger>
              <AccordionContent className="pb-5 text-[15px] leading-relaxed text-muted-foreground">
                {f.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
