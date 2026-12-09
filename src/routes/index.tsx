import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { Faq, RecentlyViewed, Reviews, TrustBadges } from "@/components/aghorix/Assurance";
import { Collection, WatchDialog } from "@/components/aghorix/Collection";
import { ShopPanels } from "@/components/aghorix/ShopPanels";
import { shop, useShop } from "@/components/aghorix/store";
import { Toaster } from "@/components/ui/sonner";
import { Details } from "@/components/aghorix/Details";
import { EnquiryDialog } from "@/components/aghorix/EnquiryDialog";
import { Header } from "@/components/aghorix/Header";
import { Hero, SeriesTiles } from "@/components/aghorix/Hero";
import { Finale, Footer, Story } from "@/components/aghorix/Story";
import { FloatingWhatsApp } from "@/components/aghorix/social";
import { useScrollReveal, useScrolledPast } from "@/components/aghorix/hooks";
import { openWatch } from "@/components/aghorix/transitions";
import { FAQ } from "@/components/aghorix/shop-content";
import {
  WATCHES,
  visibleWatches,
  type CollectionFilter,
  type Watch,
} from "@/components/aghorix/watches";
import { NOT_PROMOTED, abs, jsonLd, pageSeo, storeLd, websiteLd } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => {
    const seo = pageSeo({
      title: "AG HORIX | Watches in Pakistan for Men & Women, Cash on Delivery",
      description:
        "Shop stylish watches for men and women online at AG HORIX: automatic skeleton, classic and jewellery watches from Rs 3,000. Cash on Delivery and free delivery across Pakistan.",
      path: "/",
      imageAlt: "AG HORIX watches: Wear the hour. Hear the moment.",
    });
    const listed = visibleWatches().filter((w) => !NOT_PROMOTED.has(w.id));
    return {
      ...seo,
      scripts: [
        jsonLd(storeLd()),
        jsonLd(websiteLd()),
        jsonLd({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
        jsonLd({
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "AG HORIX watches",
          itemListElement: listed.map((w, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: abs(`/watch/${w.id}`),
            name: w.name,
          })),
        }),
      ],
    };
  },
  component: Index,
});

function Index() {
  useScrollReveal();
  const scrolled = useScrolledPast(40);
  const pastHero = useScrolledPast(600);
  // The filter lives in the shop store so a product page can send visitors back pre-filtered.
  const family = useShop((s) => s.filter);
  const setFamily = (f: CollectionFilter) => shop.setFilter(f);
  const [enquiry, setEnquiry] = useState<{ open: boolean; watch: Watch | null }>({
    open: false,
    watch: null,
  });

  const openEnquiry = (watch: Watch | null = null) => setEnquiry({ open: true, watch });

  const pickFamily = (f: CollectionFilter) => {
    setFamily(f);
    document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
  };

  // Shared links (/#watch-id) open that watch directly.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (WATCHES.some((w) => w.id === id)) shop.view(id);
    // Arriving from a product page menu: land on that section.
    else if (id && id !== "top") document.getElementById(id)?.scrollIntoView();
  }, []);

  return (
    <div className="page-ambient min-h-screen overflow-x-clip bg-background text-foreground">
      <Header scrolled={scrolled} onPick={pickFamily} />
      <main>
        <Hero onView={(w, from) => openWatch(w.id, from)} />
        <SeriesTiles onPick={pickFamily} />
        <TrustBadges />
        <Collection family={family} onFamily={setFamily} />
        <RecentlyViewed />
        <Story />
        <Details />
        <Reviews />
        <Finale />
        <Faq />
      </main>
      <Footer />
      {/* Appears once the visitor has scrolled past the hero, which has its own social icons. */}
      <FloatingWhatsApp visible={pastHero} />
      <WatchDialog
        onEnquire={(w) => {
          shop.view(null);
          openEnquiry(w);
        }}
      />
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
