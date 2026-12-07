import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { Collection } from "@/components/aghorix/Collection";
import { Details, Manifesto } from "@/components/aghorix/Details";
import { EnquiryDialog } from "@/components/aghorix/EnquiryDialog";
import { Header } from "@/components/aghorix/Header";
import { Hero, SeriesTiles } from "@/components/aghorix/Hero";
import { Finale, Footer, Story } from "@/components/aghorix/Story";
import { useScrollReveal, useScrollY } from "@/components/aghorix/hooks";
import type { Watch, WatchFamily } from "@/components/aghorix/watches";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AGHORIX — Engineered Beyond Time" },
      {
        name: "description",
        content:
          "Discover the AGHORIX collection: automatic skeletons, classic dress watches and jewellery pieces, engineered beyond time.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  useScrollReveal();
  const scrollY = useScrollY();
  const [family, setFamily] = useState<WatchFamily | null>(null);
  const [enquiry, setEnquiry] = useState<{ open: boolean; watch: Watch | null }>({
    open: false,
    watch: null,
  });

  const openEnquiry = (watch: Watch | null = null) => setEnquiry({ open: true, watch });

  const pickFamily = (f: WatchFamily | null) => {
    setFamily(f);
    document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <Header scrolled={scrollY > 40} onEnquire={() => openEnquiry()} />
      <main>
        <Hero scrollY={scrollY} />
        <SeriesTiles onPick={pickFamily} />
        <Manifesto />
        <Details />
        <Collection family={family} onFamily={setFamily} onEnquire={openEnquiry} />
        <Story />
        <Finale onEnquire={() => openEnquiry()} />
      </main>
      <Footer />
      <EnquiryDialog
        open={enquiry.open}
        watch={enquiry.watch}
        onOpenChange={(open) => setEnquiry((e) => ({ ...e, open }))}
      />
    </div>
  );
}
