import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check, ExternalLink, Package, Star } from "lucide-react";

import { Header } from "@/components/aghorix/Header";
import { ShopPanels } from "@/components/aghorix/ShopPanels";
import { COURIER } from "@/components/aghorix/shop-content";
import { FloatingWhatsApp, WhatsAppIcon } from "@/components/aghorix/social";
import { Footer } from "@/components/aghorix/Story";
import { shop } from "@/components/aghorix/store";
import { WHATSAPP_NUMBER, formatPrice } from "@/components/aghorix/watches";
import { Toaster } from "@/components/ui/sonner";
import { pageSeo } from "@/lib/seo";
import { requestClaim, submitReview, trackOrder } from "@/lib/shop.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/track")({
  head: () =>
    pageSeo({
      title: "Track your order | AG HORIX",
      description:
        "Track your AG HORIX watch order with your order number and phone number. See when it's confirmed, dispatched and delivered.",
      path: "/track",
    }),
  // ?code= comes from the order emails, so only the phone number is left to type.
  validateSearch: (s: Record<string, unknown>): { code?: string } =>
    typeof s["code"] === "string" ? { code: s["code"].slice(0, 20) } : {},
  component: TrackPage,
});

type Tracked = NonNullable<Awaited<ReturnType<typeof trackOrder>>>;

const STEPS = [
  { s: "new", t: "Order placed" },
  { s: "confirmed", t: "Confirmed" },
  { s: "packed", t: "Packed" },
  { s: "shipped", t: "With the courier" },
  { s: "delivered", t: "Delivered" },
] as const;
const ENDED: Record<string, string> = {
  cancelled: "This order was cancelled.",
  refused: "This parcel was not accepted at delivery and is on its way back to us.",
  returned: "This order was returned.",
};

const field =
  "h-12 w-full rounded-full border border-foreground/15 bg-foreground/[0.03] px-5 text-sm text-foreground placeholder:text-foreground/40 focus:border-gold focus:outline-none";
const primary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gold px-6 text-sm font-medium text-on-gold transition-colors hover:bg-gold-soft disabled:opacity-50";

const when = (utc: string) =>
  new Date(`${utc.replace(" ", "T")}Z`).toLocaleString("en-GB", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

function TrackPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [code, setCode] = useState(search.code ?? "");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [data, setData] = useState<Tracked | null>(null);

  const look = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await trackOrder({ data: { code, phone } });
      if (r) setData(r);
      else {
        setData(null);
        setErr("We couldn't find an order with that number and phone. Check both and try again.");
      }
    } catch {
      setErr("Tracking isn't available right now. Message us on WhatsApp and we'll tell you.");
    }
    setBusy(false);
  };

  return (
    <div className="page-ambient min-h-screen overflow-x-clip bg-background text-foreground">
      <Header
        scrolled
        home={false}
        onPick={(f) => {
          shop.setFilter(f);
          void navigate({ to: "/", hash: "collection" });
        }}
      />
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-28 md:pt-36">
        <h1 className="font-display text-5xl leading-[0.95] md:text-6xl">Track my order</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          Enter the order number from your order email (it starts with AG-) and the phone number you
          ordered with.
        </p>

        <form onSubmit={look} className="mt-8 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            className={cn(field, "uppercase placeholder:normal-case")}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Order number, e.g. AG-7K3Q9P"
            aria-label="Order number"
            required
          />
          <input
            className={field}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="03XX XXXXXXX"
            inputMode="tel"
            aria-label="Phone number"
            autoFocus={!!search.code}
            required
          />
          <button className={primary} disabled={busy}>
            {busy ? "Looking…" : "Track"}
          </button>
        </form>
        {err && <p className="mt-4 text-sm text-destructive">{err}</p>}

        {data && <TrackedOrder data={data} phone={phone} onChange={() => look()} />}
      </main>
      <Footer home={false} />
      <FloatingWhatsApp visible />
      <ShopPanels />
      <Toaster position="bottom-left" richColors closeButton />
    </div>
  );
}

function TrackedOrder({
  data,
  phone,
  onChange,
}: {
  data: Tracked;
  phone: string;
  onChange: () => void;
}) {
  const o = data.order;
  const at = STEPS.findIndex((s) => s.s === o.status);
  const trackUrl =
    o.tracking && COURIER.trackingUrl && (!COURIER.name || COURIER.name === o.courier)
      ? COURIER.trackingUrl.replace("{tracking}", encodeURIComponent(o.tracking))
      : null;
  const deliveredDays = data.deliveredAt
    ? (Date.now() - new Date(`${data.deliveredAt.replace(" ", "T")}Z`).getTime()) / 86_400_000
    : null;

  return (
    <section className="mt-10 space-y-6">
      <div className="rounded-3xl border border-foreground/10 bg-card/70 p-6 md:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="font-display text-3xl">Hi {o.name},</p>
          <p className="font-mono text-sm text-muted-foreground">
            {o.code} · {formatPrice(o.total)}
          </p>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Placed {when(o.created_at)} · {data.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
        </p>

        {ENDED[o.status] ? (
          <p className="mt-6 rounded-2xl border border-foreground/10 px-4 py-3 text-sm">
            {ENDED[o.status]}
          </p>
        ) : (
          <ol className="mt-8 grid gap-4 sm:grid-cols-5 sm:gap-2">
            {STEPS.map((s, i) => (
              <li key={s.s} className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
                <span
                  className={cn(
                    "grid h-9 w-9 shrink-0 place-items-center rounded-full border",
                    i <= at
                      ? "border-gold bg-gold text-on-gold"
                      : "border-foreground/15 text-muted-foreground",
                  )}
                >
                  {i < at || o.status === "delivered" ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Package className="h-4 w-4" />
                  )}
                </span>
                <span
                  className={cn("text-sm", i <= at ? "text-foreground" : "text-muted-foreground")}
                >
                  {s.t}
                </span>
              </li>
            ))}
          </ol>
        )}

        {o.tracking && (
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-foreground/10 pt-5 text-sm">
            <span>
              {o.courier || "Courier"} tracking number{" "}
              <span className="font-mono text-gold-ink">{o.tracking}</span>
            </span>
            {o.courier_status && <span className="text-muted-foreground">{o.courier_status}</span>}
            {trackUrl && (
              <a
                href={trackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-gold-ink"
              >
                Track with {o.courier || "the courier"} <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}
        <a
          href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hi AG HORIX, a question about my order ${o.code}.`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-2 text-sm underline underline-offset-4 hover:text-gold-ink"
        >
          <WhatsAppIcon className="h-4 w-4" /> Questions? Message us on WhatsApp
        </a>
      </div>

      {o.status === "delivered" && (
        <>
          <Reviews data={data} phone={phone} onDone={onChange} />
          <ClaimForm data={data} phone={phone} days={deliveredDays ?? 0} onDone={onChange} />
        </>
      )}
    </section>
  );
}

function Reviews({ data, phone, onDone }: { data: Tracked; phone: string; onDone: () => void }) {
  const todo = data.items.filter((i) => !data.reviewed.includes(i.product_id));
  const [item, setItem] = useState(todo[0]?.product_id ?? "");
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!todo.length)
    return (
      <p className="rounded-3xl border border-foreground/10 px-6 py-5 text-sm text-muted-foreground">
        Thank you for your review. It appears on the site once we've read it.
      </p>
    );
  return (
    <form
      className="rounded-3xl border border-foreground/10 bg-card/70 p-6 md:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg(null);
        try {
          const r = await submitReview({
            data: { code: data.order.code, phone, productId: item, rating, text },
          });
          if (r.ok) {
            setText("");
            onDone();
          } else setMsg(r.error);
        } catch {
          setMsg("Couldn't send your review right now. Try again later.");
        }
        setBusy(false);
      }}
    >
      <h2 className="font-display text-3xl">How is your watch?</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Your first name, city and words may appear on the site.
      </p>
      {todo.length > 1 && (
        <select
          value={item}
          onChange={(e) => setItem(e.target.value)}
          className={cn(field, "mt-4")}
          aria-label="Which watch"
        >
          {todo.map((i) => (
            <option key={i.product_id} value={i.product_id}>
              {i.name}
            </option>
          ))}
        </select>
      )}
      <div className="mt-4 flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => setRating(n)}
            className="grid h-10 w-10 place-items-center"
          >
            <Star
              className={cn(
                "h-6 w-6",
                n <= rating ? "fill-gold-ink text-gold-ink" : "text-foreground/30",
              )}
            />
          </button>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="mt-3 min-h-24 w-full resize-none rounded-2xl border border-foreground/15 bg-foreground/[0.03] p-4 text-sm placeholder:text-foreground/40 focus:border-gold focus:outline-none"
        placeholder="A few words about the watch, the packaging or the delivery"
        aria-label="Your review"
        maxLength={800}
      />
      {msg && <p className="mt-2 text-sm text-destructive">{msg}</p>}
      <button className={cn(primary, "mt-4")} disabled={busy || text.trim().length < 10}>
        Send review
      </button>
    </form>
  );
}

function ClaimForm({
  data,
  phone,
  days,
  onDone,
}: {
  data: Tracked;
  phone: string;
  days: number;
  onDone: () => void;
}) {
  const open = data.claims.find((c) => ["requested", "approved", "received"].includes(c.status));
  const [kind, setKind] = useState<"exchange" | "return" | "warranty">(
    days <= 7 ? "exchange" : "warranty",
  );
  const [item, setItem] = useState(data.items[0]?.product_id ?? "");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (open) {
    const what = open.kind === "warranty" ? "warranty repair" : open.kind;
    return (
      <p className="rounded-3xl border border-foreground/10 px-6 py-5 text-sm">
        {open.status === "requested"
          ? `We have your ${what} request and will contact you on WhatsApp.`
          : open.status === "approved"
            ? `Your ${what} is approved. We'll message you on WhatsApp to arrange the pickup.`
            : `We have the watch back for your ${what}, and will update you on WhatsApp.`}
      </p>
    );
  }
  const kinds = [
    { k: "exchange" as const, t: "Exchange", ok: days <= 7 },
    { k: "return" as const, t: "Return", ok: days <= 7 },
    { k: "warranty" as const, t: "Warranty repair", ok: true },
  ];
  return (
    <form
      className="rounded-3xl border border-foreground/10 bg-card/70 p-6 md:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg(null);
        try {
          const r = await requestClaim({
            data: { code: data.order.code, phone, kind, productId: item, reason },
          });
          if (r.ok) onDone();
          else setMsg(r.error);
        } catch {
          setMsg("Couldn't send that right now. Message us on WhatsApp instead.");
        }
        setBusy(false);
      }}
    >
      <h2 className="font-display text-3xl">Need an exchange or a repair?</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Exchanges and returns are open for 7 days after delivery; warranty claims any time.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {kinds.map((k) => (
          <button
            type="button"
            key={k.k}
            disabled={!k.ok}
            onClick={() => setKind(k.k)}
            className={cn(
              "h-10 rounded-full border px-4 text-sm transition disabled:opacity-40",
              kind === k.k ? "border-gold bg-gold/15" : "border-foreground/15",
            )}
          >
            {k.t}
          </button>
        ))}
      </div>
      {data.items.length > 1 && (
        <select
          value={item}
          onChange={(e) => setItem(e.target.value)}
          className={cn(field, "mt-4")}
          aria-label="Which watch"
        >
          {data.items.map((i) => (
            <option key={i.product_id} value={i.product_id}>
              {i.name}
            </option>
          ))}
        </select>
      )}
      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="mt-3 min-h-24 w-full resize-none rounded-2xl border border-foreground/15 bg-foreground/[0.03] p-4 text-sm placeholder:text-foreground/40 focus:border-gold focus:outline-none"
        placeholder="What's wrong, or what would you like instead?"
        aria-label="Reason"
        maxLength={1000}
      />
      {msg && <p className="mt-2 text-sm text-destructive">{msg}</p>}
      <button className={cn(primary, "mt-4")} disabled={busy || reason.trim().length < 5}>
        Send request
      </button>
    </form>
  );
}
