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
  deliveryFor,
  PAYMENT_METHOD,
  POLICIES,
  SIZE_GUIDE,
} from "./shop-content";
import { quoteCart, submitOrder } from "@/lib/shop.functions";
import { PaymentMark } from "./Assurance";
import { Turnstile } from "./Turnstile";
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
  "w-full rounded-xl border border-foreground/15 bg-foreground/[0.03] px-4 py-3 text-sm text-foreground placeholder:text-foreground/40 focus:border-gold focus:outline-none";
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

/* ---------------- Cart + checkout (on the site, or on WhatsApp if preferred) ---------------- */

type Details = {
  name: string;
  phone: string;
  email: string;
  city: string;
  address: string;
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
  email: "",
  city: "",
  address: "",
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

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

type FieldKey = "name" | "phone" | "email" | "city" | "address" | "recipientPhone";
const FIELD_ORDER: FieldKey[] = ["name", "phone", "email", "city", "address", "recipientPhone"];

function problems(d: Details): Partial<Record<FieldKey, string>> {
  const out: Partial<Record<FieldKey, string>> = {};
  if (!d.name.trim()) out.name = "Enter your full name.";
  if (!isPkPhone(d.phone)) out.phone = "Enter a Pakistani mobile number, for example 0300 1234567.";
  if (!isEmail(d.email)) out.email = "Enter your email, for example name@gmail.com.";
  if (!d.city.trim()) out.city = "Enter your city.";
  if (!d.address.trim()) out.address = "Enter the full delivery address, with house and street.";
  if (d.gift && d.recipientPhone.trim() && !isPkPhone(d.recipientPhone))
    out.recipientPhone = "Enter the recipient's mobile number, for example 0300 1234567.";
  return out;
}

type Line = { w: Watch; qty: number };
/** A line as it goes into the WhatsApp message: priced by the store when it was saved. */
type MsgLine = { name: string; qty: number; price: number };

type Money = { discount: number; coupon: string; delivery: number; total: number };

function orderMessage(lines: MsgLine[], m: Money, d: Details, code: string | null) {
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
    code ? `*New order ${code}: AG HORIX*` : "*New order: AG HORIX*",
    "",
    ...lines.map((l, i) => `${i + 1}. ${l.name} × ${l.qty}  ${formatPrice(l.price * l.qty)}`),
    "",
    m.discount ? `Coupon ${m.coupon}: −${formatPrice(m.discount)}` : "",
    `Delivery: ${m.delivery ? formatPrice(m.delivery) : "Free"}`,
    `*Total:* ${formatPrice(m.total)} (Cash on Delivery)`,
    "",
    `Name: ${d.name.trim()}`,
    `Phone: ${d.phone.trim()}`,
    `City: ${d.city.trim()}`,
    `Address: ${d.address.trim()}`,
    `Payment: ${PAYMENT_METHOD}`,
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
  /** The order as it was placed, so the confirmation step survives the cart changing. */
  const [sent, setSent] = useState<{
    via: "site" | "whatsapp";
    text: string;
    url: string;
    total: number;
    code: string | null;
    email: string;
    phone: string;
  } | null>(null);
  const [busy, setBusy] = useState<false | "site" | "whatsapp">(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | undefined>();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    setD(loadDetails());
    // Back from "Refresh page" after a failed order: straight back to checkout.
    try {
      if (sessionStorage.getItem("agx-open-cart")) {
        sessionStorage.removeItem("agx-open-cart");
        setStep("checkout");
        shop.open("cart");
      }
    } catch {
      // Private mode: nothing to restore.
    }
  }, []);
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
  const subtotal = lines.reduce((sum, l) => sum + l.w.price * l.qty, 0);
  const count = lines.reduce((n, l) => n + l.qty, 0);

  // Coupon: checked on the server; the discount shown is what the order will get.
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; label: string } | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [quoted, setQuoted] = useState<{ discount: number; delivery: number } | null>(null);
  const cartKey = lines.map((l) => `${l.w.id}:${l.qty}`).join(",");
  useEffect(() => {
    // The cart changed: re-price the applied coupon (it may no longer meet its minimum).
    if (!coupon || !lines.length) {
      setQuoted(null);
      return;
    }
    let live = true;
    quoteCart({
      data: { items: lines.map((l) => ({ id: l.w.id, qty: l.qty })), coupon: coupon.code },
    })
      .then((q) => {
        if (!live) return;
        if (q.error) {
          setCoupon(null);
          setCouponMsg(q.error);
          setQuoted(null);
        } else setQuoted({ discount: q.discount, delivery: q.delivery });
      })
      .catch(() => live && setQuoted(null));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey, coupon?.code]);
  const applyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setCouponMsg(null);
    try {
      const q = await quoteCart({
        data: { items: lines.map((l) => ({ id: l.w.id, qty: l.qty })), coupon: code },
      });
      if (q.coupon) {
        setCoupon(q.coupon);
        setQuoted({ discount: q.discount, delivery: q.delivery });
      } else setCouponMsg(q.error ?? "That code isn't valid.");
    } catch {
      setCouponMsg("Couldn't check the code right now. Try again in a moment.");
    }
  };
  const discount = coupon ? (quoted?.discount ?? 0) : 0;
  const delivery = quoted?.delivery ?? deliveryFor(subtotal - discount);
  const total = subtotal - discount + delivery;

  const errs = tried ? problems(d) : {};
  const set = <K extends keyof Details>(k: K, v: Details[K]) => setD((p) => ({ ...p, [k]: v }));

  /** Saves the order. On WhatsApp it also opens the chat with the order written out. */
  const placeOrder = async (via: "site" | "whatsapp") => {
    if (busy) return;
    setTried(true);
    const found = problems(d);
    const first = FIELD_ORDER.find((k) => found[k]);
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    if (!lines.length) return;
    setOrderError(null);
    setBusy(via);
    // Opened now, while the tap still counts, so pop-up blockers allow it; it is pointed at
    // WhatsApp once the order is saved.
    const win = via === "whatsapp" ? window.open("", "_blank") : null;
    let code: string | null = null;
    let msgLines: MsgLine[] = lines.map((l) => ({ name: l.w.name, qty: l.qty, price: l.w.price }));
    let money: Money = { discount, coupon: coupon?.code ?? "", delivery, total };
    try {
      const res = await Promise.race([
        submitOrder({
          data: {
            items: lines.map((l) => ({ id: l.w.id, qty: l.qty })),
            name: d.name,
            phone: d.phone,
            email: d.email,
            city: d.city,
            address: d.address,
            gift: d.gift,
            giftNote: d.giftNote,
            recipientName: d.recipientName,
            recipientPhone: d.recipientPhone,
            hidePrices: d.hidePrices,
            notes: d.notes,
            coupon: coupon?.code ?? "",
            turnstileToken,
          },
        }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 15000)),
      ]);
      if (!res.ok) {
        win?.close();
        setOrderError(res.error);
        setBusy(false);
        return;
      }
      code = res.code;
      msgLines = res.lines;
      money = {
        discount: res.discount,
        coupon: coupon?.code ?? "",
        delivery: res.delivery,
        total: res.total,
      };
    } catch (err) {
      console.error("[checkout] order not saved", err);
      if (via === "site") {
        // Nothing was placed: keep the cart and let them try again, or use WhatsApp.
        setOrderError(
          "We couldn't place your order just now. The site may have been updated while this page was open: refresh the page and press Place order again. Your cart and details are kept.",
        );
        setBusy(false);
        return;
      }
      // On WhatsApp the order still goes out, just without an order number.
    }
    const text = orderMessage(msgLines, money, d, code);
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
    if (via === "whatsapp") {
      if (win && !win.closed) {
        win.opener = null;
        win.location.href = url;
      } else {
        window.open(url, "_blank", "noopener");
      }
    }
    setSent({
      via,
      text,
      url,
      total: money.total,
      code,
      email: d.email.trim(),
      phone: d.phone.trim(),
    });
    // A saved order is placed: the cart is done with.
    if (code) clearAfterOrder();
    setStep("sent");
    setBusy(false);
  };

  const clearAfterOrder = () => {
    shop.clearCart();
    setD((p) => ({
      ...p,
      gift: false,
      giftNote: "",
      recipientName: "",
      recipientPhone: "",
      notes: "",
    }));
    setTried(false);
    setCoupon(null);
    setCouponInput("");
  };

  const finish = () => {
    const was = sent;
    clearAfterOrder();
    setSent(null);
    setStep("cart");
    shop.open(null);
    if (was?.via === "whatsapp") toast.success("Thank you. We'll confirm your order shortly.");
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

  const title =
    step === "cart"
      ? "Your cart"
      : step === "checkout"
        ? "Checkout"
        : sent?.code
          ? "Order placed"
          : "Order ready";

  return (
    <Sheet open={open} onOpenChange={(o) => !o && shop.open(null)}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-foreground/10 bg-background p-0 sm:max-w-md"
      >
        <div className="flex items-center gap-3 border-b border-foreground/10 px-6 py-5">
          {(step === "checkout" || (step === "sent" && !sent?.code)) && (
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
              : sent?.code
                ? "Your order is placed"
                : "Your order is ready to send on WhatsApp"}
        </SheetDescription>

        {step === "sent" && sent && sent.via === "site" ? (
          <div className="flex flex-1 flex-col overflow-y-auto px-6 py-8">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-gold/15 text-gold-ink">
              <Check className="h-6 w-6" />
            </span>
            <p className="mt-5 font-display text-3xl leading-tight">Your order is placed.</p>
            {sent.code && (
              <p className="mt-2 text-sm text-muted-foreground">
                Order number{" "}
                <span className="font-mono text-base tracking-wide text-gold-ink">{sent.code}</span>
              </p>
            )}
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              We've emailed the details to{" "}
              <span className="break-all text-foreground">{sent.email}</span>. We'll call or
              WhatsApp you on <span className="font-mono text-foreground">{sent.phone}</span> to
              confirm it before dispatch, and email you again when it's on its way.
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              You pay {formatPrice(sent.total)} in cash when it arrives.
            </p>
            <div className="mt-6 space-y-2">
              {sent.code && (
                <a
                  href={`/track?code=${encodeURIComponent(sent.code)}`}
                  className={cn(ghostBtn, "w-full")}
                >
                  Track my order
                </a>
              )}
              <a
                href={sent.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center justify-center gap-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                <WhatsAppIcon className="h-4 w-4" />
                Also send it to us on WhatsApp (optional)
              </a>
            </div>
            <div className="mt-auto border-t border-foreground/10 pt-6">
              <button onClick={finish} className={cn(primaryBtn, "w-full")}>
                Continue shopping
              </button>
            </div>
          </div>
        ) : step === "sent" && sent ? (
          <div className="flex flex-1 flex-col overflow-y-auto px-6 py-8">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-gold/15 text-gold-ink">
              <Check className="h-6 w-6" />
            </span>
            <p className="mt-5 font-display text-3xl leading-tight">
              Your order is ready in WhatsApp.
            </p>
            {sent.code && (
              <p className="mt-2 text-sm text-muted-foreground">
                Order number{" "}
                <span className="font-mono text-base tracking-wide text-gold-ink">{sent.code}</span>
              </p>
            )}
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Press send in the WhatsApp chat that just opened. We confirm every order with you
              before dispatch. If WhatsApp didn't open, use one of the options below, or message us
              on <span className="font-mono text-foreground">{WHATSAPP_DISPLAY}</span>.
            </p>
            <pre className="mt-6 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-4 font-sans text-xs leading-relaxed text-foreground light:text-foreground/85">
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
                {sent.code ? "Done" : "I've sent it, clear my cart"}
              </button>
              {!sent.code && (
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  Your cart stays saved until you press this.
                </p>
              )}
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
                <span className="text-foreground">
                  {deliveryFor(subtotal) ? formatPrice(deliveryFor(subtotal)) : "Free"}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-sm">Total</span>
                <span className="font-mono text-2xl tabular-nums">
                  {formatPrice(subtotal + deliveryFor(subtotal))}
                </span>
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
            onSubmit={(e) => {
              e.preventDefault();
              void placeOrder("site");
            }}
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
                  <span className="text-xs text-muted-foreground">Email</span>
                  <input
                    {...fieldProps("email")}
                    type="email"
                    value={d.email}
                    onChange={(e) => set("email", e.target.value)}
                    placeholder="name@gmail.com"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                  />
                  <FieldError id="email-err" msg={errs.email} />
                </label>
                <label className="space-y-1.5 sm:col-span-2">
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

              <div className="flex items-center gap-3 rounded-xl border border-foreground/15 px-4 py-3">
                <PaymentMark className="h-9 w-9" />
                <span className="text-sm">
                  <span className="block font-medium">{PAYMENT_METHOD}</span>
                  <span className="block text-xs text-muted-foreground">
                    Pay in cash when your watch arrives. No advance payment.
                  </span>
                </span>
              </div>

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
              <div className="space-y-1.5 text-sm">
                {coupon ? (
                  <div className="flex items-center justify-between gap-3 text-muted-foreground">
                    <span>
                      Coupon <span className="font-mono text-foreground">{coupon.code}</span> (
                      {coupon.label})
                      <button
                        type="button"
                        onClick={() => {
                          setCoupon(null);
                          setCouponInput("");
                        }}
                        className="ml-2 text-xs underline underline-offset-2 hover:text-foreground"
                      >
                        Remove
                      </button>
                    </span>
                    <span className="font-mono tabular-nums text-gold-ink">
                      −{formatPrice(discount)}
                    </span>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      className={cn(field, "h-10 py-2 uppercase placeholder:normal-case")}
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void applyCoupon();
                        }
                      }}
                      placeholder="Coupon code"
                      aria-label="Coupon code"
                      maxLength={20}
                    />
                    <button
                      type="button"
                      onClick={applyCoupon}
                      className={cn(ghostBtn, "h-10 shrink-0 px-4")}
                    >
                      Apply
                    </button>
                  </div>
                )}
                {couponMsg && <p className="text-xs text-destructive">{couponMsg}</p>}
                <div className="flex justify-between text-muted-foreground">
                  <span>Delivery</span>
                  <span className="text-foreground">
                    {delivery ? formatPrice(delivery) : "Free"}
                  </span>
                </div>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-sm">Total, Cash on Delivery</span>
                <span className="font-mono text-xl tabular-nums">{formatPrice(total)}</span>
              </div>
              <Turnstile onToken={setTurnstileToken} />
              {orderError && (
                <p
                  role="alert"
                  className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-foreground"
                >
                  {orderError}
                  {orderError.startsWith("We couldn't place your order just now") && (
                    <button
                      type="button"
                      onClick={() => {
                        // Reopen the cart after the reload so the customer lands back at checkout.
                        try {
                          sessionStorage.setItem("agx-open-cart", "1");
                        } catch {
                          // Private mode: they open the cart themselves.
                        }
                        location.reload();
                      }}
                      className="mt-3 flex h-10 w-full items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background"
                    >
                      Refresh page
                    </button>
                  )}
                </p>
              )}
              <button
                type="submit"
                className={cn(primaryBtn, "w-full font-semibold")}
                disabled={!!busy}
                aria-busy={busy === "site"}
              >
                {busy === "site" ? "Placing your order…" : "Place order"}
              </button>
              <p className="text-center text-xs text-muted-foreground">
                We email your order details and confirm with you before dispatch.
              </p>
              <button
                type="button"
                onClick={() => void placeOrder("whatsapp")}
                disabled={!!busy}
                aria-busy={busy === "whatsapp"}
                className="flex h-12 w-full items-center justify-center gap-2.5 rounded-full border-2 border-[#25D366] bg-[#25D366]/10 text-sm font-semibold text-foreground transition-colors hover:bg-[#25D366]/20 disabled:opacity-50"
              >
                <WhatsAppIcon className="h-5 w-5 text-[#1fa855]" />
                {busy === "whatsapp"
                  ? "Opening WhatsApp…"
                  : "Prefer WhatsApp? Place it there instead"}
              </button>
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
          {WATCHES.filter((w) => !w.hidden).map((w) => (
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
