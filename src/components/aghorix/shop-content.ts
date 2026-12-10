// Shop terms shown across the site. These are the defaults: the admin panel's Site content
// page can change any of them without a code change (see applySiteContent at the end).
// The `let` exports and mutable arrays are deliberate, so every importer sees the change.

import type { PolicyKey } from "./store";
import { DEFAULT_CONTACTS, setContacts, WATCHES, type Contacts, type Watch } from "./watches";

export const ANNOUNCEMENTS = [
  "Free delivery all over Pakistan",
  "Cash on Delivery available",
  "7-day easy exchange",
];

/**
 * Warranty length, e.g. "1-year". Left empty until AG HORIX confirms it; once filled in it
 * appears on the trust strip, the FAQ and the warranty policy.
 */
export let WARRANTY_PERIOD = "";
const lead = (period: string) =>
  period ? `Every watch has a ${period} warranty` : "Every watch is covered by our warranty";
let warrantyLead = lead(WARRANTY_PERIOD);

/** Shown next to the gift option at checkout. Confirm the price with AG HORIX. */
export let GIFT_WRAP_NOTE = "Gift wrapping is free.";

export let DELIVERY_ESTIMATE = "Delivered in 2–4 working days across Pakistan";

export const TRUST: { k: "cod" | "ship" | "exchange" | "warranty"; t: string; b: string }[] = [
  { k: "cod", t: "Cash on Delivery", b: "Pay when your watch arrives at your door." },
  { k: "ship", t: "Nationwide delivery", b: "Free shipping to every city, in 2–4 working days." },
  { k: "exchange", t: "7-day exchange", b: "Not the right fit? Exchange it within 7 days." },
  { k: "warranty", t: "Warranty", b: `${warrantyLead} against manufacturing faults.` },
];

/**
 * Courier shown on the tracking page. `trackingUrl` is the courier's own tracking page with
 * {tracking} where the tracking number goes, e.g. "https://example.pk/track?cn={tracking}".
 */
export const COURIER = { name: "", trackingUrl: "" };

/** Delivery charge in PKR, waived from `freeOver` up (0 = always free). */
export const DELIVERY = { fee: 0, freeOver: 0 };
export const deliveryFor = (subtotal: number) =>
  DELIVERY.fee > 0 && !(DELIVERY.freeOver > 0 && subtotal >= DELIVERY.freeOver) ? DELIVERY.fee : 0;

/** Hero order: Nova Classic opens the page, with Azure Facet on its left and Meridian on its right. */
export const HERO_ORDER = [
  "nova-classic",
  "meridian-tank",
  "lumiere-pave",
  "aurum-octa",
  "chronos-skeletal",
  "obsidian-tonneau",
  "violetta-fluted",
  "azure-facet",
];

/**
 * Customer reviews, shown in a proof section once there are some. Add only real reviews
 * from real customers, with their permission. Example: { name: "Ayesha K.", city: "Karachi",
 * watch: "violetta-fluted", text: "..." }
 */
export const REVIEWS: {
  name: string;
  city: string;
  watch: string;
  text: string;
  rating?: number;
}[] = [];

/** Cash on Delivery only for now: no advance payments are taken. */
export const PAYMENT_METHOD = "Cash on Delivery";

export const FAQ = [
  {
    q: "Do you offer Cash on Delivery?",
    a: "Yes. You can pay in cash when your order is delivered, anywhere in Pakistan. No advance payment is needed.",
  },
  {
    q: "How long does delivery take?",
    a: "Orders are dispatched within 24 hours and usually arrive in 2–4 working days. Delivery is free all over Pakistan.",
  },
  {
    q: "How do I place an order?",
    a: "Add watches to your cart and check out with your name, phone number, email and address, then press Place order. You get a confirmation email with your order number, and we call or WhatsApp you to confirm before dispatch. You can also place your order on WhatsApp if you prefer.",
  },
  {
    q: "Can I exchange my watch?",
    a: "Yes. If the watch is unused and in its original packaging, you can exchange it within 7 days of delivery. Message us on WhatsApp to arrange it.",
  },
  {
    q: "Is there a warranty?",
    a: `${warrantyLead} against manufacturing faults. Keep your order confirmation as proof of purchase.`,
  },
  {
    q: "Do you gift wrap?",
    a: `Yes. Tick "This is a gift" at checkout to add a message and the recipient's details, and we can leave prices out of the parcel. ${GIFT_WRAP_NOTE}`,
  },
  {
    q: "Will the strap fit my wrist?",
    a: "Bracelets can be shortened and straps have several holes. See the size guide on any watch to find your fit, or message us your wrist size.",
  },
  {
    q: "What do AG HORIX watches cost in Pakistan?",
    a: "Our men's and women's watches cost Rs 3,000 to Rs 4,000. Every price is shown on the watch, and you pay in cash when it arrives.",
  },
  {
    q: "Which cities do you deliver to?",
    a: "Every city in Pakistan, including Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar and Quetta. Delivery is free and you can track your order on our website.",
  },
];

export const POLICIES: Record<PolicyKey, { title: string; body: string[] }> = {
  shipping: {
    title: "Shipping & Delivery",
    body: [
      "Delivery is free to every city in Pakistan.",
      "We confirm every order with you by phone or WhatsApp, and dispatch it within 24 hours of confirmation.",
      "Most orders arrive in 2–4 working days. Remote areas can take a little longer.",
      "You will receive the courier tracking number by email once your order ships, and you can track it any time on our website.",
    ],
  },
  exchange: {
    title: "Exchange & Returns",
    body: [
      "You can exchange a watch within 7 days of delivery.",
      "The watch must be unused, with all tags, the box and accessories.",
      "To start an exchange, message us on WhatsApp with your order details.",
      "If a watch arrives damaged or faulty, tell us within 48 hours and we will replace it free of charge.",
    ],
  },
  warranty: {
    title: "Warranty",
    body: [
      `${warrantyLead} against manufacturing faults in the movement.`,
      "The warranty does not cover damage from accidents, water beyond the stated resistance, or normal wear of straps, glass and plating.",
      "Keep your order confirmation as proof of purchase and contact us on WhatsApp for any claim.",
    ],
  },
  privacy: {
    title: "Privacy Policy",
    body: [
      "When you order, we keep your name, phone number, email address, delivery address and order details on our order system. We use them only to confirm and deliver your order, email you order updates, and handle exchanges and warranty claims. We do not send marketing emails.",
      "We never sell or share your details with anyone except the courier delivering your order.",
      "Your cart and wishlist are stored in your own browser, not on our servers.",
    ],
  },
  terms: {
    title: "Terms & Conditions",
    body: [
      "Prices and availability can change without notice. Your order and price are confirmed with you by phone or WhatsApp before dispatch.",
      "An order is accepted once we confirm it with you.",
      "Product photos are as accurate as possible; small differences in colour can occur between screens.",
    ],
  },
};

/** The watches pictured outside the hero slideshow: the three line cards under the hero, the
 *  scroll story ("Every detail") and the "Not just what you wear" band. Watch ids; a missing or
 *  hidden watch falls back to the default. */
export type Showcase = {
  automatic: { watch: string; title: string };
  jewellery: { watch: string; title: string };
  every: string[];
  details: string;
  story: string;
};
export const SHOWCASE: Showcase = {
  automatic: { watch: "obsidian-tonneau", title: "Obsidian" },
  jewellery: { watch: "violetta-fluted", title: "Lumière" },
  every: ["aurum-octa", "azure-facet", "lumiere-pave"],
  details: "obsidian-tonneau",
  story: "violetta-fluted",
};

/** A showcase watch by id; a missing or hidden one gives way to `fallback`, then any visible watch. */
export function showcaseWatch(id: string, fallback: string): Watch {
  const visible = (x: string) => WATCHES.find((w) => w.id === x && !w.hidden);
  return visible(id) ?? visible(fallback) ?? WATCHES.find((w) => !w.hidden) ?? WATCHES[0]!;
}

/* ---------------- Editable from the admin panel ---------------- */

export type SiteContent = {
  announcements: string[];
  heroOrder: string[];
  showcase: Showcase;
  contacts: Contacts;
  faq: { q: string; a: string }[];
  policies: Record<PolicyKey, { title: string; body: string[] }>;
  warrantyPeriod: string;
  giftWrapNote: string;
  deliveryEstimate: string;
  courier: { name: string; trackingUrl: string };
  delivery: { fee: number; freeOver: number };
};

/** The text as written in this file, before any admin changes. */
export const DEFAULT_CONTENT: SiteContent = structuredClone({
  announcements: ANNOUNCEMENTS,
  heroOrder: HERO_ORDER,
  showcase: SHOWCASE,
  contacts: DEFAULT_CONTACTS,
  faq: FAQ,
  policies: POLICIES,
  warrantyPeriod: WARRANTY_PERIOD,
  giftWrapNote: GIFT_WRAP_NOTE,
  deliveryEstimate: DELIVERY_ESTIMATE,
  courier: COURIER,
  delivery: DELIVERY,
});

const refill = <T>(arr: T[], items: readonly T[]) => {
  arr.length = 0;
  arr.push(...items);
};

/** Applies the admin panel's site content (missing parts keep the defaults) in place. */
export function applySiteContent(c: Partial<SiteContent> | null | undefined) {
  const v: SiteContent = { ...DEFAULT_CONTENT, ...c };
  refill(ANNOUNCEMENTS, v.announcements.filter(Boolean));
  refill(HERO_ORDER, v.heroOrder);
  const sc = { ...DEFAULT_CONTENT.showcase, ...v.showcase };
  SHOWCASE.automatic = { ...DEFAULT_CONTENT.showcase.automatic, ...sc.automatic };
  SHOWCASE.jewellery = { ...DEFAULT_CONTENT.showcase.jewellery, ...sc.jewellery };
  SHOWCASE.every = [...sc.every];
  SHOWCASE.details = sc.details;
  SHOWCASE.story = sc.story;
  setContacts(v.contacts);
  refill(FAQ, v.faq);
  for (const k of Object.keys(POLICIES) as PolicyKey[]) {
    const p = v.policies[k] ?? DEFAULT_CONTENT.policies[k];
    POLICIES[k] = { title: p.title, body: [...p.body] };
  }
  WARRANTY_PERIOD = v.warrantyPeriod;
  warrantyLead = lead(WARRANTY_PERIOD);
  TRUST.find((t) => t.k === "warranty")!.b = `${warrantyLead} against manufacturing faults.`;
  GIFT_WRAP_NOTE = v.giftWrapNote;
  DELIVERY_ESTIMATE = v.deliveryEstimate;
  Object.assign(COURIER, DEFAULT_CONTENT.courier, v.courier);
  Object.assign(DELIVERY, DEFAULT_CONTENT.delivery, v.delivery);
}

export type ApprovedReview = {
  name: string;
  city: string;
  watch: string;
  text: string;
  rating?: number;
};
/** Shows the approved reviews from the admin panel. Always replaces the list, so hiding the
 *  last review in the admin panel also takes it off the site. */
export function applyReviews(list: readonly ApprovedReview[]) {
  refill(REVIEWS, list);
}

/** Wrist sizes in centimetres and the case diameters that usually suit them. */
export const SIZE_GUIDE = [
  { wrist: "Under 15 cm", men: "36–38 mm", women: "26–30 mm" },
  { wrist: "15–16.5 cm", men: "38–40 mm", women: "30–34 mm" },
  { wrist: "16.5–18 cm", men: "40–42 mm", women: "32–36 mm" },
  { wrist: "18–19.5 cm", men: "42–44 mm", women: "34–38 mm" },
  { wrist: "Over 19.5 cm", men: "44 mm and up", women: "36 mm and up" },
];

/** The size guide as numbers: wrist up to `upTo` cm suits these case widths (mm). */
const FIT = [
  { upTo: 15, Men: [36, 38], Women: [26, 30] },
  { upTo: 16.5, Men: [38, 40], Women: [30, 34] },
  { upTo: 18, Men: [40, 42], Women: [32, 36] },
  { upTo: 19.5, Men: [42, 44], Women: [34, 38] },
  { upTo: Infinity, Men: [44, 48], Women: [36, 40] },
] as const;

/** How a watch's case will sit on a wrist of `cm`, from its "Case" spec. Null if unknown. */
export function fitVerdict(
  w: { gender: "Men" | "Women"; specs: { label: string; value: string }[] },
  cm: number,
): string | null {
  if (!Number.isFinite(cm) || cm < 11 || cm > 25) return null;
  const mm = Number(w.specs.find((s) => s.label === "Case")?.value.match(/\d+(\.\d+)?/)?.[0]);
  if (!mm) return null;
  const row = FIT.find((r) => cm <= r.upTo)!;
  const [lo, hi] = row[w.gender];
  if (mm < lo - 2) return `At ${mm} mm, it will sit small and discreet on a ${cm} cm wrist.`;
  if (mm > hi + 2) return `At ${mm} mm, it will wear large and bold on a ${cm} cm wrist.`;
  return `At ${mm} mm, it should fit a ${cm} cm wrist well.`;
}
