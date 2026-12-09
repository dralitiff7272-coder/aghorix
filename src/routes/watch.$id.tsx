import { useEffect, useState } from "react";
import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";

import { MiniCard, WatchDetails, relatedTo } from "@/components/aghorix/Collection";
import { EnquiryDialog } from "@/components/aghorix/EnquiryDialog";
import { Header } from "@/components/aghorix/Header";
import { ShopPanels } from "@/components/aghorix/ShopPanels";
import { FloatingWhatsApp } from "@/components/aghorix/social";
import { Footer } from "@/components/aghorix/Story";
import { shop } from "@/components/aghorix/store";
import { CURRENCY, WATCHES, applyCatalogue, type Watch } from "@/components/aghorix/watches";
import { getShopData } from "@/lib/shop.functions";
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
    const title = `${w.name}: ${w.family} watch for ${w.gender.toLowerCase()} | AG HORIX`;
    const description = `${w.tagline} ${w.description} Cash on Delivery and free delivery across Pakistan.`;
    // Structured product data for search results. Availability is left out until stock is tracked.
    const ld = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: w.name,
      sku: w.id,
      brand: { "@type": "Brand", name: "AG HORIX" },
      description: w.description,
      image: w.image.endsWith(".jpg")
        ? `/cutouts/${w.image.slice(1).replace(/\.jpg$/, ".webp")}`
        : w.image,
      category: `${w.gender}'s ${w.family} watch`,
      offers: {
        "@type": "Offer",
        price: w.price,
        priceCurrency: CURRENCY,
        itemCondition: "https://schema.org/NewCondition",
        url: `/watch/${w.id}`,
      },
    };
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: `${w.name} | AG HORIX` },
        { property: "og:description", content: w.tagline },
        { property: "og:type", content: "product" },
      ],
      scripts: [{ type: "application/ld+json", children: JSON.stringify(ld) }],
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
