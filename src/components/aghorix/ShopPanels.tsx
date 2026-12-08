import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Gift,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  DELIVERY_ESTIMATE,
  GIFT_WRAP_NOTE,
  PAYMENT_METHODS,
  POLICIES,
  PREPAID_NOTE,
  SIZE_GUIDE,
} from "./shop-content";
import { WHATSAPP_BG, WhatsAppIcon } from "./social";
import { cutout } from "./Stage";
import { shop, useShop } from "./store";
import { showWatch } from "./transitions";
import { WATCHES, WHATSAPP_DISPLAY, WHATSAPP_NUMBER, formatPrice, type Watch } from "./watches";

const byId = (id: string) => WATCHES.find((w) => w.id === id);

export const primaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gold px-6 text-sm font-medium text-on-gold transition-colors hover:bg-gold-soft disabled:opacity-50";
const ghostBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-foreground/20 px-6 text-sm transition hover:border-gold hover:text-gold-ink";
const field =
  "w-full rounded-xl border border-foreground/15 bg-foreground/[0.03] px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-gold focus:outline-none";
/** The WhatsApp-green action used for every order button. */
const whatsappBtn = cn(
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors",
  WHATSAPP_BG,
);

function Thumb({ w, className }: { w: Watch; className?: string }) {
  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-[var(--stage-grey)]",
        className,
      )}
    >
      <img src={cutout(w.image)} alt="" className="h-[86%] w-auto object-contain" />
    </div>
  );
}

/* ---------------- Cart + WhatsApp checkout ---------------- */

type Details = {
  name: string;
  phone: string;
  city: string;
  address: string;
  payment: string;
  gift: boolean;
  giftNote: string;
  recipientName: string;
  recipientPhone: string;
  hidePrices: boolean;
  notes: string;
};

const BLANK: Details = {
  name: "",
  phone: "",
  city: "",
  address: "",
  payment: PAYMENT_METHODS[0]!,
  gift: false,
  giftNote: "",
  recipientName: "",
  recipientPhone: "",
  hidePrices: false,
  notes: "",
};

/** Delivery details are kept in the browser so a reload or app switch loses nothing. */
const DETAILS_KEY = "agx-checkout";
const loadDetails = (): Details => {
  try {
    const saved = JSON.parse(localStorage.getItem(DETAILS_KEY) ?? "{}") as Partial<Details>;
    return { ...BLANK, ...saved, notes: "" };
  } catch {
    return BLANK;
  }
};

const PK_PHONE = /^(\+92|0092|92|0)?3\d{9}$/;
const isPkPhone = (v: string) => PK_PHONE.test(v.replace(/[\s-]/g, ""));

type FieldKey = "name" | "phone" | "city" | "address" | "recipientPhone";
const FIELD_ORDER: FieldKey[] = ["name", "phone", "city", "address", "recipientPhone"];

function problems(d: Details): Partial<Record<FieldKey, string>> {
  const out: Partial<Record<FieldKey, string>> = {};
  if (!d.name.trim()) out.name = "Enter your full name.";
  if (!isPkPhone(d.phone)) out.phone = "Enter a Pakistani mobile number, for example 0300 1234567.";
  if (!d.city.trim()) out.city = "Enter your city.";
  if (!d.address.trim()) out.address = "Enter the full delivery address, with house and street.";
  if (d.gift && d.recipientPhone.trim() && !isPkPhone(d.recipientPhone))
    out.recipientPhone = "Enter the recipient's mobile number, for example 0300 1234567.";
  return out;
}

type Line = { w: Watch; qty: number };

function orderMessage(lines: Line[], total: number, d: Details) {
  const gift = d.gift
    ? [
        "",
        "*Gift*",
        d.recipientName.trim() ? `Recipient: ${d.recipientName.trim()}` : "",
        d.recipientPhone.trim() ? `Recipient phone: ${d.recipientPhone.trim()}` : "",
        d.giftNote.trim() ? `Message: "${d.giftNote.trim()}"` : "",
        `Gift wrap: Yes${d.hidePrices ? ", no prices in the parcel" : ""}`,
      ]
    : [];
  return [
    "*New order: AG HORIX*",
    "",
    ...lines.map((l, i) => `${i + 1}. ${l.w.name} × ${l.qty}  ${formatPrice(l.w.price * l.qty)}`),
    "",
    `*Total:* ${formatPrice(total)} (free delivery)`,
    "",
    `Name: ${d.name.trim()}`,
    `Phone: ${d.phone.trim()}`,
    `City: ${d.city.trim()}`,
    `Address: ${d.address.trim()}`,
    `Payment: ${d.payment}`,
    ...gift,
    d.notes.trim() ? `Notes: ${d.notes.trim()}` : "",
  ]
    .filter((x, i, a) => x !== "" || a[i - 1] !== "")
    .join("\n");
}

function FieldError({ id, msg }: { id: string; msg?: string | undefined }) {
  if (!msg) return null;
  return (
    <span id={id} className="block text-xs text-destructive">
      {msg}
    </span>
  );
}

export function CartSheet() {
  const open = useShop((s) => s.panel === "cart");
  const cart = useShop((s) => s.cart);
  const [step, setStep] = useState<"cart" | "checkout" | "sent">("cart");
  const [d, setD] = useState<Details>(BLANK);
  const [tried, setTried] = useState(false);
  /** The order as it was sent, so the confirmation step survives the cart changing. */
  const [sent, setSent] = useState<{ text: string; url: string; total: number } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => setD(loadDetails()), []);
  useEffect(() => {
    try {
      localStorage.setItem(DETAILS_KEY, JSON.stringify({ ...d, notes: "" }));
    } catch {
      // Private mode: the form still works for this visit.
    }
  }, [d]);

  const lines: Line[] = cart.flatMap((l) => {
    const w = byId(l.id);
    return w ? [{ w, qty: l.qty }] : [];
  });
  const total = lines.reduce((sum, l) => sum + l.w.price * l.qty, 0);
  const count = lines.reduce((n, l) => n + l.qty, 0);

  const errs = tried ? problems(d) : {};
  const set = <K extends keyof Details>(k: K, v: Details[K]) => setD((p) => ({ ...p, [k]: v }));

  const placeOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    const found = problems(d);
    const first = FIELD_ORDER.find((k) => found[k]);
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    if (!lines.length) return;
    const text = orderMessage(lines, total, d);
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
    setSent({ text, url, total });
    setStep("sent");
    window.open(url, "_blank", "noopener");
  };

  const finish = () => {
    shop.clearCart();
    setD((p) => ({
      ...p,
      gift: false,
      giftNote: "",
      recipientName: "",
      recipientPhone: "",
      notes: "",
    }));
    setSent(null);
    setTried(false);
    setStep("cart");
    shop.open(null);
    toast.success("Thank you. We'll confirm your order on WhatsApp shortly.");
  };

  const copyOrder = async () => {
    if (!sent) return;
    try {
      await navigator.clipboard.writeText(sent.text);
      toast.success("Order copied. Paste it into a WhatsApp chat with us.");
    } catch {
      toast.error("Couldn't copy. Use “Open WhatsApp again” instead.");
    }
  };

  const fieldProps = (k: FieldKey) => ({
    name: k,
    "aria-invalid": !!errs[k] || undefined,
    "aria-describedby": errs[k] ? `${k}-err` : undefined,
    className: cn(field, errs[k] && "border-destructive focus:border-destructive"),
  });

  const title = step === "cart" ? "Your cart" : step === "checkout" ? "Checkout" : "Order ready";

  return (
    <Sheet open={open} onOpenChange={(o) => !o && shop.open(null)}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-foreground/10 bg-background p-0 sm:max-w-md"
      >
        <div className="flex items-center gap-3 border-b border-foreground/10 px-6 py-5">
          {step !== "cart" && (
            <button
              onClick={() => setStep(step === "sent" ? "checkout" : "cart")}
              aria-label={step === "sent" ? "Back to checkout" : "Back to cart"}
              className="-ml-3 grid h-11 w-11 place-items-center rounded-full hover:bg-foreground/5"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <SheetTitle className="font-display text-2xl">{title}</SheetTitle>
          {step === "cart" && count > 0 && (
            <span className="font-mono text-xs text-muted-foreground">
              {count} {count === 1 ? "item" : "items"}
            </span>
          )}
        </div>
        <SheetDescription className="sr-only">
          {step === "cart"
            ? "Watches in your cart"
            : step === "checkout"
              ? "Your delivery details"
              : "Your order is ready to send on WhatsApp"}
        </SheetDescription>

        {step === "sent" && sent ? (
          <div className="flex flex-1 flex-col overflow-y-auto px-6 py-8">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-gold/15 text-gold-ink">
              <Check className="h-6 w-6" />
            </span>
            <p className="mt-5 font-display text-3xl leading-tight">
              Your order is ready in WhatsApp.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Press send in the WhatsApp chat that just opened. We confirm every order with you
              before dispatch. If WhatsApp didn't open, use one of the options below, or message us
              on <span className="font-mono text-foreground">{WHATSAPP_DISPLAY}</span>.
            </p>
            <pre className="mt-6 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-4 font-sans text-xs leading-relaxed text-foreground/85">
              {sent.text}
            </pre>
            <div className="mt-6 space-y-2">
              <a href={sent.url} target="_blank" rel="noopener noreferrer" className={whatsappBtn}>
                <WhatsAppIcon className="h-5 w-5" />
                Open WhatsApp again
              </a>
              <button onClick={copyOrder} className={cn(ghostBtn, "w-full")}>
                <Copy className="h-4 w-4" />
                Copy order text
              </button>
            </div>
            <div className="mt-auto border-t border-foreground/10 pt-6">
              <button onClick={finish} className={cn(primaryBtn, "w-full")}>
                I've sent it, clear my cart
              </button>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Your cart stays saved until you press this.
              </p>
            </div>
          </div>
        ) : !lines.length ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <ShoppingBag className="h-10 w-10 text-muted-foreground" />
            <p className="text-muted-foreground">Your cart is empty.</p>
            <a
              href="#collection"
              onClick={() => shop.open(null)}
              className={cn(primaryBtn, "mt-2")}
            >
              Browse the collection
            </a>
          </div>
        ) : step === "cart" ? (
          <>
            <ul className="flex-1 divide-y divide-foreground/10 overflow-y-auto px-6">
              {lines.map(({ w, qty }) => (
                <li key={w.id} className="flex gap-4 py-5">
                  <button onClick={() => showWatch(w.id)} aria-label={`View ${w.name}`}>
                    <Thumb w={w} className="h-24 w-20" />
                  </button>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <p className="pt-1 font-display text-lg leading-tight">{w.name}</p>
                      <button
                        onClick={() => shop.setQty(w.id, 0)}
                        aria-label={`Remove ${w.name}`}
                        className="-mr-3 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/5 hover:text-foreground"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">{w.family}</p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center rounded-full border border-foreground/15">
                        <button
                          onClick={() => shop.setQty(w.id, qty - 1)}
                          aria-label={`One fewer ${w.name}`}
                          className="grid h-11 w-11 place-items-center rounded-full hover:bg-foreground/5"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center font-mono text-sm tabular-nums">
                          {qty}
                        </span>
                        <button
                          onClick={() => shop.setQty(w.id, qty + 1)}
                          aria-label={`One more ${w.name}`}
                          disabled={qty >= 9}
                          className="grid h-11 w-11 place-items-center rounded-full hover:bg-foreground/5 disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="font-mono text-sm tabular-nums">{formatPrice(w.price * qty)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-4 border-t border-foreground/10 px-6 py-5">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Delivery</span>
                <span className="text-foreground">Free</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-sm">Total</span>
                <span className="font-mono text-2xl tabular-nums">{formatPrice(total)}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {DELIVERY_ESTIMATE}. Cash on Delivery available.
              </p>
              <button onClick={() => setStep("checkout")} className={cn(primaryBtn, "w-full")}>
                Checkout
              </button>
            </div>
          </>
        ) : (
          <form
            ref={formRef}
            onSubmit={placeOrder}
            noValidate
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* What is being ordered, so nobody fills in an address blind. */}
              <ul className="space-y-2 rounded-2xl border border-foreground/10 p-3">
                {lines.map(({ w, qty }) => (
                  <li key={w.id} className="flex items-center gap-3">
                    <Thumb w={w} className="h-12 w-10 rounded-lg" />
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {w.name}
                      {qty > 1 && <span className="text-muted-foreground"> × {qty}</span>}
                    </span>
                    <span className="font-mono text-xs tabular-nums">
                      {formatPrice(w.price * qty)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-xs text-muted-foreground">Full name</span>
                  <input
                    {...fieldProps("name")}
                    value={d.name}
                    onChange={(e) => set("name", e.target.value)}
                    autoComplete="name"
                    required
                  />
                  <FieldError id="name-err" msg={errs.name} />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs text-muted-foreground">Mobile number</span>
                  <input
                    {...fieldProps("phone")}
                    value={d.phone}
                    onChange={(e) => set("phone", e.target.value)}
                    placeholder="03XX XXXXXXX"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                  />
                  <FieldError id="phone-err" msg={errs.phone} />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs text-muted-foreground">City</span>
                  <input
                    {...fieldProps("city")}
                    value={d.city}
                    onChange={(e) => set("city", e.target.value)}
                    autoComplete="address-level2"
                    required
                  />
                  <FieldError id="city-err" msg={errs.city} />
                </label>
                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-xs text-muted-foreground">Full delivery address</span>
                  <textarea
                    {...fieldProps("address")}
                    className={cn(fieldProps("address").className, "min-h-20 resize-none")}
                    value={d.address}
                    onChange={(e) => set("address", e.target.value)}
                    autoComplete="street-address"
                    required
                  />
                  <FieldError id="address-err" msg={errs.address} />
                </label>
              </div>

              <fieldset className="space-y-2">
                <legend className="mb-2 text-xs text-muted-foreground">Payment</legend>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_METHODS.map((m) => (
                    <label
                      key={m}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition",
                        d.payment === m
                          ? "border-gold bg-gold/10"
                          : "border-foreground/15 hover:border-foreground/30",
                      )}
                    >
                      <input
                        type="radio"
                        name="payment"
                        value={m}
                        checked={d.payment === m}
                        onChange={() => set("payment", m)}
                        className="accent-[var(--gold)]"
                      />
                      {m}
                    </label>
                  ))}
                </div>
                {d.payment !== PAYMENT_METHODS[0] && (
                  <p className="text-xs text-muted-foreground">{PREPAID_NOTE}</p>
                )}
              </fieldset>

              <div className="rounded-xl border border-foreground/15">
                <label className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-3 text-sm">
                  <input
                    type="checkbox"
                    checked={d.gift}
                    onChange={(e) => set("gift", e.target.checked)}
                    className="accent-[var(--gold)]"
                  />
                  <Gift className="h-4 w-4 text-gold-ink" />
                  This is a gift
                  <span className="ml-auto text-xs text-muted-foreground">{GIFT_WRAP_NOTE}</span>
                </label>
                {d.gift && (
                  <div className="space-y-3 border-t border-foreground/10 p-4">
                    <p className="text-xs text-muted-foreground">
                      Sending it straight to someone? Add their name and number so the courier can
                      reach them. Use their address above.
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        className={field}
                        value={d.recipientName}
                        onChange={(e) => set("recipientName", e.target.value)}
                        placeholder="Recipient's name (optional)"
                        aria-label="Recipient's name"
                      />
                      <label className="space-y-1.5">
                        <input
                          {...fieldProps("recipientPhone")}
                          value={d.recipientPhone}
                          onChange={(e) => set("recipientPhone", e.target.value)}
                          placeholder="Recipient's mobile (optional)"
                          aria-label="Recipient's mobile number"
                          inputMode="tel"
                        />
                        <FieldError id="recipientPhone-err" msg={errs.recipientPhone} />
                      </label>
                    </div>
                    <input
                      className={field}
                      value={d.giftNote}
                      onChange={(e) => set("giftNote", e.target.value)}
                      placeholder="Gift message (optional)"
                      aria-label="Gift message"
                    />
                    <label className="flex cursor-pointer items-center gap-3 text-sm">
                      <input
                        type="checkbox"
                        checked={d.hidePrices}
                        onChange={(e) => set("hidePrices", e.target.checked)}
                        className="accent-[var(--gold)]"
                      />
                      Leave prices out of the parcel
                    </label>
                  </div>
                )}
              </div>

              <textarea
                className={cn(field, "min-h-16 resize-none")}
                value={d.notes}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="Order notes, e.g. wrist size or a delivery time (optional)"
                aria-label="Order notes"
              />
            </div>
            <div className="space-y-3 border-t border-foreground/10 px-6 py-5">
              <div className="flex items-baseline justify-between">
                <span className="text-sm">Total, free delivery</span>
                <span className="font-mono text-xl tabular-nums">{formatPrice(total)}</span>
              </div>
              <button type="submit" className={whatsappBtn}>
                <WhatsAppIcon className="h-5 w-5" />
                Place order on WhatsApp
              </button>
              <p className="text-center text-xs text-muted-foreground">
                Your order opens in WhatsApp; we confirm it with you before dispatch.
              </p>
            </div>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}

/* ---------------- Wishlist ---------------- */

export function WishlistSheet() {
  const open = useShop((s) => s.panel === "wishlist");
  const ids = useShop((s) => s.wishlist);
  const items = ids.map(byId).filter((w): w is Watch => !!w);

  return (
    <Sheet open={open} onOpenChange={(o) => !o && shop.open(null)}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-foreground/10 bg-background p-0 sm:max-w-md"
      >
        <div className="border-b border-foreground/10 px-6 py-5">
          <SheetTitle className="font-display text-2xl">Wishlist</SheetTitle>
          <SheetDescription className="sr-only">Watches you saved</SheetDescription>
        </div>
        {!items.length ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <Heart className="h-10 w-10 text-muted-foreground" />
            <p className="text-muted-foreground">Tap the heart on any watch to save it here.</p>
          </div>
        ) : (
          <ul className="flex-1 divide-y divide-foreground/10 overflow-y-auto px-6">
            {items.map((w) => (
              <li key={w.id} className="flex gap-4 py-5">
                <button onClick={() => showWatch(w.id)} aria-label={`View ${w.name}`}>
                  <Thumb w={w} className="h-24 w-20" />
                </button>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex justify-between gap-3">
                    <p className="font-display text-lg leading-tight">{w.name}</p>
                    <button
                      onClick={() => shop.toggleWish(w.id)}
                      aria-label={`Remove ${w.name} from wishlist`}
                      className="-mr-3 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/5 hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="font-mono text-sm tabular-nums">{formatPrice(w.price)}</p>
                  <button
                    onClick={() => {
                      shop.addToCart(w.id);
                      shop.open("cart");
                    }}
                    className="mt-auto inline-flex h-11 items-center self-start rounded-full bg-gold px-5 text-xs font-medium text-on-gold transition-colors hover:bg-gold-soft"
                  >
                    Add to cart
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SheetContent>
    </Sheet>
  );
}

/* ---------------- Search ---------------- */

export function SearchDialog() {
  const open = useShop((s) => s.panel === "search");
  return (
    <CommandDialog open={open} onOpenChange={(o) => !o && shop.open(null)}>
      <CommandInput placeholder="Search watches: name, style, men, women…" />
      <CommandList>
        <CommandEmpty>No watch matches that search.</CommandEmpty>
        <CommandGroup heading="Watches">
          {WATCHES.map((w) => (
            <CommandItem
              key={w.id}
              value={`${w.name} ${w.family} ${w.gender} ${w.tagline} ${w.specs.map((s) => s.value).join(" ")}`}
              onSelect={() => {
                shop.open(null);
                showWatch(w.id);
              }}
              className="gap-3 py-2.5"
            >
              <Thumb w={w} className="h-12 w-10 rounded-lg" />
              <span className="flex-1">
                <span className="block font-medium">{w.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {w.family} · {w.gender}
                </span>
              </span>
              <span className="font-mono text-xs tabular-nums">{formatPrice(w.price)}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

/* ---------------- Size guide ---------------- */

export function SizeGuideDialog() {
  const open = useShop((s) => s.panel === "sizeGuide");
  return (
    <Dialog open={open} onOpenChange={(o) => !o && shop.open(null)}>
      <DialogContent className="max-w-lg border-foreground/10 bg-card sm:rounded-3xl">
        <DialogTitle className="font-display text-3xl">Size guide</DialogTitle>
        <DialogDescription className="text-muted-foreground">
          Wrap a soft tape or a strip of paper around your wrist, just below the bone, and measure.
          Then find the case size that suits it.
        </DialogDescription>
        <table className="mt-2 w-full text-sm">
          <thead>
            <tr className="border-b border-foreground/10 text-left text-xs text-muted-foreground">
              <th className="py-2 font-normal">Wrist</th>
              <th className="py-2 font-normal">Men</th>
              <th className="py-2 font-normal">Women</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-foreground/10">
            {SIZE_GUIDE.map((r) => (
              <tr key={r.wrist}>
                <td className="py-2.5">{r.wrist}</td>
                <td className="py-2.5 font-mono text-[13px]">{r.men}</td>
                <td className="py-2.5 font-mono text-[13px]">{r.women}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-muted-foreground">
          Bracelets can be shortened on request. Message us your wrist size on WhatsApp and we will
          size it before dispatch.
        </p>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Policies ---------------- */

export function PolicyDialog() {
  const key = useShop((s) => s.policy);
  const p = key ? POLICIES[key] : null;
  return (
    <Dialog open={!!p} onOpenChange={(o) => !o && shop.openPolicy(null)}>
      <DialogContent className="max-w-lg border-foreground/10 bg-card sm:rounded-3xl">
        {p && (
          <>
            <DialogTitle className="font-display text-3xl">{p.title}</DialogTitle>
            <DialogDescription className="sr-only">{p.title} for AG HORIX</DialogDescription>
            <ul className="space-y-3 text-sm leading-relaxed text-muted-foreground">
              {p.body.map((line) => (
                <li key={line} className="flex gap-3">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold" />
                  {line}
                </li>
              ))}
            </ul>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Mounts every shop panel once. */
export function ShopPanels() {
  // Memoised so the panels never re-render with the page's scroll state.
  return useMemo(
    () => (
      <>
        <CartSheet />
        <WishlistSheet />
        <SearchDialog />
        <SizeGuideDialog />
        <PolicyDialog />
      </>
    ),
    [],
  );
}

export const ghostButton = ghostBtn;
