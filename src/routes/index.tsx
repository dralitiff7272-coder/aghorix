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
import { WATCHES, type CollectionFilter, type Watch } from "@/components/aghorix/watches";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AG HORIX — Wear the hour. Hear the moment." },
      {
        name: "description",
        content:
          "AG HORIX watches from Lahore. Precision on your wrist, style in every detail: automatic skeletons, classic dress watches and jewellery pieces.",
      },
    ],
  }),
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
