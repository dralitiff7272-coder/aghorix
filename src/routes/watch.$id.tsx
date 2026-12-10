import { useEffect, useState } from "react";
import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";

import { WatchReviews } from "@/components/aghorix/Assurance";
import { MiniCard, WatchDetails, relatedTo } from "@/components/aghorix/Collection";
import { EnquiryDialog } from "@/components/aghorix/EnquiryDialog";
import { Header } from "@/components/aghorix/Header";
import { ShopPanels } from "@/components/aghorix/ShopPanels";
import { FloatingWhatsApp } from "@/components/aghorix/social";
import { Footer } from "@/components/aghorix/Story";
import { shop } from "@/components/aghorix/store";
import { CURRENCY, WATCHES, applyCatalogue, type Watch } from "@/components/aghorix/watches";
import { REVIEWS, deliveryFor } from "@/components/aghorix/shop-content";
import { isPromoted, abs, jsonLd, pageSeo, watchImage, watchPhoto } from "@/lib/seo";
import { getShopData } from "@/lib/shop.functions";

const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`);
import { Toaster } from "@/components/ui/sonner";

/**
 * One page per watch, so each piece can be found on Google, shared with a proper preview,
 * and bookmarked. The home page's pop-up links here as "Full page".
 */
export const Route = createFileRoute("/watch/$id")({
  loader: async ({ params }) => {
    let watch = WATCHES.find((w) => w.id === params.id);
    // A watch added in the admin panel may not be in the catalogue yet on this request.
    if (!watch) {
      applyCatalogue((await getShopData()).catalogue);
      watch = WATCHES.find((w) => w.id === params.id);
    }
    if (!watch || watch.hidden) throw notFound();
    return { watch };
  },
  head: ({ loaderData }) => {
    const w = loaderData?.watch;
    if (!w) return {};
    // Worded the way people search: "<name> men's automatic watch price in Pakistan".
    const kind = `${w.gender}'s ${w.family} Watch`;
    const fee = deliveryFor(w.price);
    const title = `${w.name}: ${kind} Price in Pakistan | AG HORIX`;
    const description = clip(
      `Buy the ${w.name}, a ${kind.toLowerCase()}, online for Rs ${w.price.toLocaleString("en-IN")}. ${w.tagline} Cash on Delivery${fee ? "" : " and free delivery"} across Pakistan, 7-day exchange.`,
      160,
    );
    const url = abs(`/watch/${w.id}`);
    const promoted = isPromoted(w);
    const reviews = REVIEWS.filter((r) => r.watch === w.id);
    const rated = reviews.filter((r) => r.rating);
    // Structured product data for search results: price, stock, delivery and returns.
    const product = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: w.name,
      sku: w.id,
      description: w.description,
      image: [abs(watchPhoto(w)), ...(w.gallery?.slice(1).map(abs) ?? [])],
      category: `${w.gender}'s ${w.family} watches`,
      audience: {
        "@type": "PeopleAudience",
        suggestedGender: w.gender === "Men" ? "male" : "female",
      },
      additionalProperty: w.specs.map((s) => ({
        "@type": "PropertyValue",
        name: s.label,
        value: s.value,
      })),
      offers: {
        "@type": "Offer",
        url,
        price: w.price,
        priceCurrency: CURRENCY,
        priceValidUntil: `${new Date().getFullYear() + 1}-12-31`,
        itemCondition: "https://schema.org/NewCondition",
        availability: w.soldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
        seller: { "@id": `${abs("/")}#store` },
        acceptedPaymentMethod: "http://purl.org/goodrelations/v1#COD",
        shippingDetails: {
          "@type": "OfferShippingDetails",
          shippingRate: { "@type": "MonetaryAmount", value: fee, currency: CURRENCY },
          shippingDestination: { "@type": "DefinedRegion", addressCountry: "PK" },
          deliveryTime: {
            "@type": "ShippingDeliveryTime",
            handlingTime: {
              "@type": "QuantitativeValue",
              minValue: 0,
              maxValue: 1,
              unitCode: "DAY",
            },
            transitTime: {
              "@type": "QuantitativeValue",
              minValue: 2,
              maxValue: 4,
              unitCode: "DAY",
            },
          },
        },
        hasMerchantReturnPolicy: {
          "@type": "MerchantReturnPolicy",
          applicableCountry: "PK",
          returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
          merchantReturnDays: 7,
          returnMethod: "https://schema.org/ReturnByMail",
          returnFees: "https://schema.org/FreeReturn",
        },
      },
      ...(rated.length
        ? {
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: (rated.reduce((s, r) => s + (r.rating ?? 0), 0) / rated.length).toFixed(
                1,
              ),
              reviewCount: rated.length,
            },
            review: rated.slice(0, 5).map((r) => ({
              "@type": "Review",
              author: { "@type": "Person", name: r.name },
              reviewBody: r.text,
              reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
            })),
          }
        : {}),
    };
    const crumbs = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "AG HORIX", item: abs("/") },
        {
          "@type": "ListItem",
          position: 2,
          name: `${w.gender}'s watches`,
          item: abs("/#collection"),
        },
        { "@type": "ListItem", position: 3, name: w.name, item: url },
      ],
    };
    const seo = pageSeo({
      title,
      description,
      path: `/watch/${w.id}`,
      image: watchImage(w),
      imageAlt: `${w.name} by AG HORIX`,
      type: "product",
      noindex: !promoted,
    });
    return {
      ...seo,
      meta: [
        ...seo.meta,
        { property: "product:price:amount", content: String(w.price) },
        { property: "product:price:currency", content: CURRENCY },
      ],
      scripts: promoted ? [jsonLd(product), jsonLd(crumbs)] : [],
    };
  },
  component: WatchPage,
});

function WatchPage() {
  const { watch } = Route.useLoaderData();
  const navigate = useNavigate();
  const [enquiry, setEnquiry] = useState<{ open: boolean; watch: Watch | null }>({
    open: false,
    watch: null,
  });
  const related = relatedTo(watch);

  useEffect(() => {
    shop.remember(watch.id);
  }, [watch.id]);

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
      <main className="mx-auto max-w-[1440px] px-5 pb-24 pt-28 md:px-10 md:pt-32">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <a href="/" className="hover:text-foreground">
                Home
              </a>
            </li>
            <li aria-hidden>/</li>
            <li>
              <a href="/#collection" className="hover:text-foreground">
                Collection
              </a>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-foreground">
              {watch.name}
            </li>
          </ol>
        </nav>

        <article className="overflow-clip rounded-3xl border border-foreground/10 bg-card">
          <WatchDetails
            watch={watch}
            page
            Title="h1"
            Description="p"
            onEnquire={(w) => setEnquiry({ open: true, watch: w })}
          />
        </article>

        <WatchReviews watch={watch} />

        {related.length > 0 && (
          <section aria-labelledby="related" className="mt-20">
            <h2 id="related" className="font-display text-3xl md:text-4xl">
              You may also like
            </h2>
            <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3">
              {related.map((w) => (
                <MiniCard key={w.id} w={w} asLink />
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer home={false} />
      <FloatingWhatsApp visible />
      <ShopPanels />
      <EnquiryDialog
        open={enquiry.open}
        watch={enquiry.watch}
        onOpenChange={(open) => setEnquiry((e) => ({ ...e, open }))}
      />
      <Toaster position="bottom-left" richColors closeButton />
    </div>
  );
}
