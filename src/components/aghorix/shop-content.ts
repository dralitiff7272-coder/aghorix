// Shop terms shown across the site. These are starting placeholders: confirm every line
// with AG HORIX before launch, then edit them here in one place.

import type { PolicyKey } from "./store";

export const ANNOUNCEMENTS = [
  "Free delivery all over Pakistan",
  "Cash on Delivery available",
  "7-day easy exchange",
];

/**
 * Warranty length, e.g. "1-year". Left empty until AG HORIX confirms it; once filled in it
 * appears on the trust strip, the FAQ and the warranty policy.
 */
export const WARRANTY_PERIOD = "";
const warrantyLead = WARRANTY_PERIOD
  ? `Every watch has a ${WARRANTY_PERIOD} warranty`
  : "Every watch is covered by our warranty";

/** Shown next to the gift option at checkout. Confirm the price with AG HORIX. */
export const GIFT_WRAP_NOTE = "Gift wrapping is free.";

/** Shown at checkout when a payment other than Cash on Delivery is chosen. */
export const PREPAID_NOTE = "We send the payment details on WhatsApp when we confirm your order.";

export const DELIVERY_ESTIMATE = "Delivered in 2–4 working days across Pakistan";

export const TRUST = [
  { k: "cod", t: "Cash on Delivery", b: "Pay when your watch arrives at your door." },
  { k: "ship", t: "Nationwide delivery", b: "Free shipping to every city, in 2–4 working days." },
  { k: "exchange", t: "7-day exchange", b: "Not the right fit? Exchange it within 7 days." },
  { k: "warranty", t: "Warranty", b: `${warrantyLead} against manufacturing faults.` },
] as const;

/**
 * Courier tracking. When AG HORIX confirms its courier, fill in the name and the tracking page
 * (e.g. TCS, Leopards or M&P); until then "Track my order" asks on WhatsApp.
 */
export const COURIER = { name: "", trackingUrl: "" };

/**
 * Customer reviews, shown in a proof section once there are some. Add only real reviews
 * from real customers, with their permission. Example: { name: "Ayesha K.", city: "Karachi",
 * watch: "violetta-fluted", text: "..." }
 */
export const REVIEWS: { name: string; city: string; watch: string; text: string }[] = [];

export const PAYMENT_METHODS = ["Cash on Delivery", "JazzCash", "Easypaisa", "Bank Transfer"];

export const FAQ = [
  {
    q: "Do you offer Cash on Delivery?",
    a: "Yes. You can pay in cash when your order is delivered, anywhere in Pakistan. JazzCash, Easypaisa and bank transfer are also accepted.",
  },
  {
    q: "How long does delivery take?",
    a: "Orders are dispatched within 24 hours and usually arrive in 2–4 working days. Delivery is free all over Pakistan.",
  },
  {
    q: "How do I place an order?",
    a: "Add watches to your cart and check out with your name, phone number and address. Your order is sent to us on WhatsApp, and we confirm it with you before dispatch.",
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
];

export const POLICIES: Record<PolicyKey, { title: string; body: string[] }> = {
  shipping: {
    title: "Shipping & Delivery",
    body: [
      "Delivery is free to every city in Pakistan.",
      "Orders are confirmed on WhatsApp and dispatched within 24 hours of confirmation.",
      "Most orders arrive in 2–4 working days. Remote areas can take a little longer.",
      "You will receive the courier tracking number on WhatsApp once your order ships.",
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
      "We only use your name, phone number and address to confirm and deliver your order.",
      "We never sell or share your details with anyone except the courier delivering your order.",
      "Your cart and wishlist are stored in your own browser, not on our servers.",
    ],
  },
  terms: {
    title: "Terms & Conditions",
    body: [
      "Prices and availability can change without notice. Your price is confirmed with you on WhatsApp before dispatch.",
      "An order is accepted once we confirm it with you.",
      "Product photos are as accurate as possible; small differences in colour can occur between screens.",
    ],
  },
};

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
