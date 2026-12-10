// Search and social-sharing tags, shared by every page: one canonical address per page
// (aghorixpk.com, never www or the workers.dev backup), a share image, and structured data.

import {
  ADDRESS,
  CURRENCY,
  ENQUIRY_EMAIL,
  INSTAGRAM_URL,
  WHATSAPP_DISPLAY,
  type Watch,
} from "@/components/aghorix/watches";

export const SITE_URL = "https://aghorixpk.com";
export const SITE_NAME = "AG HORIX";
export const DEFAULT_IMAGE = "/og-image.jpg";

/**
 * Watches kept out of search engines and share previews: the photo carries another
 * company's brand name. Their pages get noindex and they are left out of the sitemap.
 */
export const NOT_PROMOTED = new Set(["violetta-fluted"]);

/** Famous watch brands. A listing named after one is kept out of search too, so the shop is
 *  never presented to Google as selling another company's brand. */
const OTHER_BRANDS =
  /\b(rolex|hublot|patek|philippe|audemars|piguet|richard\s*mille|omega|cartier|breitling|tag\s*heuer|panerai|iwc|jaeger|vacheron|longines|tudor|tissot|rado|seiko|casio|g-?shock|citizen|fossil|armani|michael\s*kors|mk|guess|gucci|versace|chanel|dior|bvlgari|bulgari|chopard|piaget|zenith|blancpain|breguet|franck\s*muller|naviforce|curren|poedagar|skmei|kimio)\b/i;

/** Whether a watch may appear in search results, the sitemap and structured data. */
export const isPromoted = (w: { id: string; name: string }) =>
  !NOT_PROMOTED.has(w.id) && !OTHER_BRANDS.test(`${w.id.replace(/-/g, " ")} ${w.name}`);

export const abs = (path: string) => (/^https?:/.test(path) ? path : `${SITE_URL}${path}`);

/** Title, description, canonical, Open Graph and Twitter tags for one page. */
export function pageSeo(p: {
  title: string;
  description: string;
  path: string;
  image?: string | undefined;
  imageAlt?: string | undefined;
  type?: "website" | "product" | undefined;
  noindex?: boolean | undefined;
}) {
  const url = abs(p.path);
  const image = abs(p.image ?? DEFAULT_IMAGE);
  const meta = [
    { title: p.title },
    { name: "description", content: p.description },
    {
      name: "robots",
      content: p.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large",
    },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "en_PK" },
    { property: "og:type", content: p.type ?? "website" },
    { property: "og:url", content: url },
    { property: "og:title", content: p.title },
    { property: "og:description", content: p.description },
    { property: "og:image", content: image },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: p.imageAlt ?? p.title },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: p.title },
    { name: "twitter:description", content: p.description },
    { name: "twitter:image", content: image },
  ];
  return { meta, links: [{ rel: "canonical", href: url }] };
}

export const jsonLd = (data: unknown) => ({
  type: "application/ld+json",
  children: JSON.stringify(data),
});

/** The shop itself: who sells, where, how to reach them, how they're paid. */
export function storeLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${SITE_URL}/#store`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: abs("/aghorix-logo.png"),
    image: abs(DEFAULT_IMAGE),
    description:
      "AG HORIX sells men's and women's watches online across Pakistan, with Cash on Delivery and free delivery.",
    telephone: WHATSAPP_DISPLAY.replace(/\s+/g, ""),
    email: ENQUIRY_EMAIL,
    priceRange: "Rs 3,000 – Rs 4,000",
    currenciesAccepted: CURRENCY,
    paymentAccepted: "Cash on Delivery",
    areaServed: { "@type": "Country", name: "Pakistan" },
    address: {
      "@type": "PostalAddress",
      streetAddress: ADDRESS.split(",")[0]?.trim(),
      addressLocality: "Lahore",
      postalCode: ADDRESS.match(/\b\d{5}\b/)?.[0],
      addressCountry: "PK",
    },
    sameAs: [INSTAGRAM_URL],
  };
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    inLanguage: "en-PK",
    publisher: { "@id": `${SITE_URL}/#store` },
  };
}

/** The share image for a watch: a 1200×630 card for catalogue watches, else its own photo. */
export function watchImage(w: Watch) {
  if (!isPromoted(w)) return DEFAULT_IMAGE;
  const card = w.image.match(/^\/([\w-]+)\.jpg$/)?.[1];
  return card ? `/og/${card}.jpg` : w.image;
}

/** The photo search engines index for a watch (the cut-out on a plain background). */
export function watchPhoto(w: Watch) {
  return w.image.endsWith(".jpg")
    ? `/cutouts/${w.image.slice(1).replace(/\.jpg$/, ".webp")}`
    : w.image;
}
