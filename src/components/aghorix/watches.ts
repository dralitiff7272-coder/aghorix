// All AGHORIX catalogue content lives here. Edit names, prices and copy in this one file.

/** Enquiries open the visitor's mail app addressed to this inbox. */
export const ENQUIRY_EMAIL = "hello@aghorix.com";

export type WatchFamily = "Automatic" | "Classic" | "Jewellery";

export type Watch = {
  id: string;
  name: string;
  family: WatchFamily;
  price: number;
  image: string;
  tagline: string;
  description: string;
  specs: { label: string; value: string }[];
  badge?: "New" | "Bestseller" | "Limited";
};

export const WATCHES: Watch[] = [
  {
    id: "chronos-skeletal",
    name: "Chronos Skeletal",
    family: "Automatic",
    price: 1290,
    image: "/skeleton-editorial.jpg",
    tagline: "The movement, laid bare.",
    description:
      "An open-worked automatic calibre framed by a brushed titanium-tone cushion case. Every bridge, jewel and gear is visible through sapphire on both sides.",
    specs: [
      { label: "Case", value: "42 mm brushed cushion" },
      { label: "Movement", value: "Automatic skeleton, 40 h reserve" },
      { label: "Crystal", value: "Domed sapphire, AR coated" },
      { label: "Strap", value: "Ribbed FKM rubber" },
    ],
    badge: "New",
  },
  {
    id: "obsidian-tonneau",
    name: "Obsidian Tonneau",
    family: "Automatic",
    price: 1490,
    image: "/black-tonneau.jpg",
    tagline: "Forged in shadow.",
    description:
      "A tonneau case with a damascus-pattern bezel held by eight exposed screws, built around a three-dimensional skeleton dial.",
    specs: [
      { label: "Case", value: "44 × 50 mm tonneau" },
      { label: "Bezel", value: "Damascus-pattern steel, 8 screws" },
      { label: "Movement", value: "Automatic skeleton" },
      { label: "Strap", value: "Black vulcanised rubber" },
    ],
    badge: "Bestseller",
  },
  {
    id: "aurum-octa",
    name: "Aurum Octa",
    family: "Classic",
    price: 899,
    image: "/gold-black.jpg",
    tagline: "Gold, sharpened.",
    description:
      "An octagonal case with a hand-hatched bezel, a black guilloché grid dial, diamond-set indices and a light-powered calibre that never needs a battery change.",
    specs: [
      { label: "Case", value: "38 mm octagonal, gold PVD" },
      { label: "Dial", value: "Black grid guilloché, date" },
      { label: "Movement", value: "Solar quartz" },
      { label: "Bracelet", value: "Integrated H-link" },
    ],
  },
  {
    id: "meridian-tank",
    name: "Meridian Rectangle",
    family: "Classic",
    price: 649,
    image: "/rectangular-blue.jpg",
    tagline: "Quiet geometry.",
    description:
      "A slim rose-gold rectangle with a deep teal sunray dial, worn on soft black calfskin. Designed to disappear under a cuff.",
    specs: [
      { label: "Case", value: "22 × 36 mm, rose gold PVD" },
      { label: "Dial", value: "Teal sunray" },
      { label: "Movement", value: "Swiss quartz" },
      { label: "Strap", value: "Italian calfskin" },
    ],
  },
  {
    id: "nova-classic",
    name: "Nova Classic",
    family: "Classic",
    price: 549,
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
    price: 699,
    image: "/blue-elegance.jpg",
    tagline: "Light, cut in blue.",
    description:
      "A faceted crystal throws light across a midnight-blue dial. Two-tone links and crystal-set bars finish a piece made for evenings.",
    specs: [
      { label: "Case", value: "32 mm, gold-tone bezel" },
      { label: "Crystal", value: "Faceted mineral" },
      { label: "Movement", value: "Japanese quartz" },
      { label: "Bracelet", value: "Two-tone, crystal bars" },
    ],
  },
  {
    id: "violetta-fluted",
    name: "Violetta Fluted",
    family: "Jewellery",
    price: 1090,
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
    price: 1190,
    image: "/crystal-silver.jpg",
    tagline: "Every surface, alight.",
    description:
      "A tonneau case and bracelet fully paved in hand-set crystals around a black sunray dial with Roman numerals.",
    specs: [
      { label: "Case", value: "28 × 36 mm tonneau, pavé" },
      { label: "Dial", value: "Black sunray, Roman" },
      { label: "Movement", value: "Swiss quartz" },
      { label: "Bracelet", value: "Pavé crystal links" },
    ],
  },
];

export const formatPrice = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
