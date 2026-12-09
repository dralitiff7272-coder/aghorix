// The AG HORIX catalogue as written in code. The admin panel can change any of it (and add
// watches) without a code change: see applyCatalogue below, fed from the store database.

/*
 * Contact details. These are the defaults; the admin panel's Site content page can change them
 * (setContacts). They are `let` so every importer sees the change.
 */
/** Enquiries open the visitor's mail app addressed to this inbox. */
export let ENQUIRY_EMAIL = "helloaghorix@gmail.com";
/** Social links. WhatsApp is in international format, digits only (0328 189 3411 in Pakistan). */
export let INSTAGRAM_URL = "https://www.instagram.com/helloaghorix";
export let WHATSAPP_NUMBER = "923281893411";
/** How the WhatsApp number is shown to visitors. */
export let WHATSAPP_DISPLAY = "+92 328 189 3411";
export let ADDRESS = "DHA Phase 3, Lahore, Pakistan, 54000";
export let MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`;

export type Contacts = {
  whatsapp: string;
  whatsappDisplay: string;
  email: string;
  instagram: string;
  address: string;
};
export const DEFAULT_CONTACTS: Contacts = {
  whatsapp: WHATSAPP_NUMBER,
  whatsappDisplay: WHATSAPP_DISPLAY,
  email: ENQUIRY_EMAIL,
  instagram: INSTAGRAM_URL,
  address: ADDRESS,
};
export function setContacts(c: Partial<Contacts> | undefined) {
  const v = { ...DEFAULT_CONTACTS, ...c };
  WHATSAPP_NUMBER = v.whatsapp.replace(/\D/g, "");
  WHATSAPP_DISPLAY = v.whatsappDisplay;
  ENQUIRY_EMAIL = v.email;
  INSTAGRAM_URL = v.instagram;
  ADDRESS = v.address;
  MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`;
}

/** Brand taglines. */
export const TAGLINE = "Wear the hour. Hear the moment.";
export const TAGLINE_SECONDARY = "Precision on your wrist, style in every detail.";
export const whatsappUrl = () =>
  WHATSAPP_NUMBER
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi AG HORIX, I'd like to know more about your watches.")}`
    : "https://wa.me/";

export type WatchFamily = "Automatic" | "Classic" | "Jewellery";
export type Gender = "Men" | "Women";

/** What the collection can be filtered by: a family, a gender, or a badge. null = everything. */
export type CollectionFilter = WatchFamily | Gender | "New" | "Bestseller" | null;

export const FILTER_LABEL: Record<Exclude<CollectionFilter, null>, string> = {
  Men: "Men",
  Women: "Women",
  New: "New Arrivals",
  Bestseller: "Best Sellers",
  Automatic: "Automatic",
  Classic: "Classic",
  Jewellery: "Jewellery",
};

export const matchesFilter = (w: Watch, f: CollectionFilter) => {
  if (f === null) return true;
  if (f === "Men" || f === "Women") return w.gender === f;
  if (f === "New" || f === "Bestseller") return w.badge === f;
  return w.family === f;
};

export type Watch = {
  id: string;
  name: string;
  family: WatchFamily;
  gender: Gender;
  price: number;
  image: string;
  tagline: string;
  description: string;
  specs: { label: string; value: string }[];
  badge?: "New" | "Bestseller" | "Limited" | undefined;
  /** Every photo, main one first, when the admin panel has uploaded more than the catalogue's. */
  gallery?: string[] | undefined;
  /** Set from the admin panel (see applyCatalogue): out of stock, or taken off the site. */
  soldOut?: boolean;
  hidden?: boolean;
};

export const WATCHES: Watch[] = [
  {
    id: "chronos-skeletal",
    name: "Chronos Skeletal",
    family: "Automatic",
    gender: "Men",
    price: 3900,
    image: "/skeleton-editorial.jpg",
    tagline: "The movement, laid bare.",
    description:
      "An open-worked automatic calibre framed by a brushed titanium-tone cushion case. Every bridge, jewel and gear is visible through sapphire on both sides.",
    specs: [
      { label: "Case", value: "42 mm, brushed, cushion shape" },
      { label: "Movement", value: "Automatic, open-worked; runs 40 hours off the wrist" },
      { label: "Crystal", value: "Domed sapphire, anti-glare coated" },
      { label: "Strap", value: "Ribbed premium rubber (FKM)" },
    ],
    badge: "New",
  },
  {
    id: "obsidian-tonneau",
    name: "Obsidian Tonneau",
    family: "Automatic",
    gender: "Men",
    price: 4000,
    image: "/black-tonneau.jpg",
    tagline: "Forged in shadow.",
    description:
      "A barrel-shaped (tonneau) case with a damascus-pattern bezel held by eight exposed screws, built around a three-dimensional skeleton dial.",
    specs: [
      { label: "Case", value: "44 × 50 mm, barrel shape (tonneau)" },
      { label: "Bezel", value: "Damascus-pattern steel, 8 screws" },
      { label: "Movement", value: "Automatic, open-worked" },
      { label: "Strap", value: "Black vulcanised rubber" },
    ],
    badge: "Bestseller",
  },
  {
    id: "aurum-octa",
    name: "Aurum Octa",
    family: "Classic",
    gender: "Men",
    price: 3500,
    image: "/gold-black.jpg",
    tagline: "Gold, sharpened.",
    description:
      "An octagonal case with a hand-hatched bezel, a black guilloché grid dial, diamond-set indices and a light-powered calibre that never needs a battery change.",
    specs: [
      { label: "Case", value: "38 mm octagonal, gold-tone (PVD coating)" },
      { label: "Dial", value: "Black, engraved grid pattern, date" },
      { label: "Movement", value: "Solar quartz, charged by light" },
      { label: "Bracelet", value: "Integrated H-link" },
    ],
  },
  {
    id: "meridian-tank",
    name: "Meridian Rectangle",
    family: "Classic",
    gender: "Men",
    price: 3200,
    image: "/rectangular-blue.jpg",
    tagline: "Quiet geometry.",
    description:
      "A slim rose-gold rectangle with a deep teal sunray dial, worn on soft black calfskin. Designed to disappear under a cuff.",
    specs: [
      { label: "Case", value: "22 × 36 mm, rose-gold-tone (PVD coating)" },
      { label: "Dial", value: "Teal sunray" },
      { label: "Movement", value: "Swiss quartz" },
      { label: "Strap", value: "Italian calfskin" },
    ],
  },
  {
    id: "nova-classic",
    name: "Nova Classic",
    family: "Classic",
    gender: "Women",
    price: 3000,
    image: "/silver-black.jpg",
    tagline: "Everyday, refined.",
    description:
      "A polished round case with a two-tier black dial and a fine seven-link bracelet. Black and steel, nothing extra.",
    specs: [
      { label: "Case", value: "34 mm polished steel" },
      { label: "Dial", value: "Two-tier black" },
      { label: "Movement", value: "Japanese quartz" },
      { label: "Bracelet", value: "7-link steel" },
    ],
  },
  {
    id: "azure-facet",
    name: "Azure Facet",
    family: "Jewellery",
    gender: "Women",
    price: 3300,
    image: "/blue-elegance.jpg",
    tagline: "Light, cut in blue.",
    description:
      "A faceted crystal throws light across a midnight-blue dial. Two-tone links and crystal-set bars finish a piece made for evenings.",
    specs: [
      { label: "Case", value: "32 mm, gold-tone bezel" },
      { label: "Crystal", value: "Faceted mineral glass" },
      { label: "Movement", value: "Japanese quartz" },
      { label: "Bracelet", value: "Two-tone, crystal bars" },
    ],
  },
  {
    id: "violetta-fluted",
    name: "Violetta Fluted",
    family: "Jewellery",
    gender: "Women",
    price: 3700,
    image: "/violet-dial.jpg",
    tagline: "A colour with conviction.",
    description:
      "A lavender sunburst dial with diamond-set hour markers, framed by a fluted bezel and a three-piece link bracelet.",
    specs: [
      { label: "Case", value: "31 mm steel, fluted bezel" },
      { label: "Dial", value: "Lavender sunburst, date" },
      { label: "Movement", value: "Automatic" },
      { label: "Bracelet", value: "Three-piece link" },
    ],
    badge: "Limited",
  },
  {
    id: "lumiere-pave",
    name: "Lumière Pavé",
    family: "Jewellery",
    gender: "Women",
    price: 3800,
    image: "/crystal-silver.jpg",
    tagline: "Every surface, alight.",
    description:
      "A barrel-shaped case and bracelet fully paved in hand-set crystals around a black sunray dial with Roman numerals.",
    specs: [
      { label: "Case", value: "28 × 36 mm barrel shape, crystal-set" },
      { label: "Dial", value: "Black sunray, Roman" },
      { label: "Movement", value: "Swiss quartz" },
      { label: "Bracelet", value: "Pavé crystal links" },
    ],
  },
];

/**
 * Shop currency. Prices above are temporary rupee prices (Rs 3,000 to 4,000) until AG HORIX
 * confirms the real ones; edit each watch's `price` to update everywhere.
 */
export const CURRENCY = "PKR" as "PKR" | "USD";

/** "Rs 1,29,000" (Pakistani lakh grouping) or "$1,290". */
export const formatPrice = (n: number) =>
  CURRENCY === "PKR"
    ? `Rs ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n)}`
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(n);

/** The catalogue as written above, before any admin changes, and its order. */
const BASE = new Map(WATCHES.map((w, i) => [w.id, { ...structuredClone(w), index: i }]));
export const baseWatch = (id: string): Watch | undefined => BASE.get(id);
export const basePrice = (id: string) => BASE.get(id)?.price;
export const isCatalogueId = (id: string) => BASE.has(id);

export const FAMILIES: WatchFamily[] = ["Automatic", "Classic", "Jewellery"];
export const BADGES = ["New", "Bestseller", "Limited"] as const;

/**
 * One watch as the store database describes it. Fields left out keep the catalogue value;
 * `custom` watches were added in the admin panel and have every field.
 */
export type CataloguePatch = {
  id: string;
  custom: boolean;
  name?: string | undefined;
  family?: string | undefined;
  gender?: string | undefined;
  price?: number | undefined;
  tagline?: string | undefined;
  description?: string | undefined;
  specs?: { label: string; value: string }[] | undefined;
  images?: string[] | undefined;
  badge?: string | null | undefined; // null = catalogue badge, "" = none
  sort?: number | undefined;
  soldOut: boolean;
  hidden: boolean;
};

/** Watches added in the admin panel, kept so the same object is reused between updates. */
const ADDED = new Map<string, Watch>();

/**
 * Applies the admin panel's catalogue to WATCHES in place, so every component that reads it
 * sees the same thing. Runs before render on the server and in the browser with the same
 * data, so both agree.
 */
export function applyCatalogue(patches: readonly CataloguePatch[]) {
  const byId = new Map(patches.map((p) => [p.id, p]));
  const list: { w: Watch; sort: number }[] = [];
  const patch = (w: Watch, base: Watch | undefined, p: CataloguePatch | undefined) => {
    w.name = p?.name || base?.name || w.name;
    w.family = (FAMILIES as string[]).includes(p?.family ?? "")
      ? (p!.family as WatchFamily)
      : (base?.family ?? w.family);
    w.gender = p?.gender === "Men" || p?.gender === "Women" ? p.gender : (base?.gender ?? w.gender);
    w.price = p?.price ?? base?.price ?? w.price;
    w.tagline = p?.tagline ?? base?.tagline ?? w.tagline;
    w.description = p?.description ?? base?.description ?? w.description;
    w.specs = p?.specs ?? base?.specs ?? w.specs;
    const images = p?.images?.length ? p.images : null;
    w.image = images ? images[0]! : (base?.image ?? w.image);
    w.gallery = images && images.length > 1 ? images : undefined;
    const badge = p?.badge;
    if (badge == null) w.badge = base?.badge;
    else
      w.badge = (BADGES as readonly string[]).includes(badge)
        ? (badge as Watch["badge"])
        : undefined;
    w.soldOut = p?.soldOut ?? false;
    w.hidden = p?.hidden ?? false;
  };
  for (const [id, base] of BASE) {
    const w = WATCHES.find((x) => x.id === id) ?? ADDED.get(id) ?? { ...structuredClone(base) };
    const p = byId.get(id);
    patch(w, base, p);
    list.push({ w, sort: p?.sort ?? base.index });
  }
  for (const p of patches) {
    if (!p.custom || BASE.has(p.id) || !p.name || !p.images?.length) continue;
    let w = ADDED.get(p.id);
    if (!w) {
      w = {
        id: p.id,
        name: p.name,
        family: "Classic",
        gender: "Men",
        price: p.price ?? 0,
        image: p.images[0]!,
        tagline: "",
        description: "",
        specs: [],
      };
      ADDED.set(p.id, w);
    }
    patch(w, undefined, p);
    list.push({ w, sort: p.sort ?? 1000 });
  }
  list.sort((a, b) => a.sort - b.sort);
  WATCHES.length = 0;
  WATCHES.push(...list.map((x) => x.w));
}

/** Watches shown to visitors (not hidden from the admin panel). */
export const visibleWatches = () => WATCHES.filter((w) => !w.hidden);
