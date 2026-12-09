import { createFileRoute } from "@tanstack/react-router";

import { applyCatalogue, visibleWatches } from "@/components/aghorix/watches";
import { NOT_PROMOTED, abs, watchPhoto } from "@/lib/seo";

const esc = (s: string) =>
  s.replace(
    /[<>&'"]/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!,
  );

// The sitemap search engines read: the home page, the tracking page and every watch on show,
// with its photos. Watches added or hidden in the admin panel appear or drop out on their own.
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { shopData } = await import("@/server/store.server");
          applyCatalogue((await shopData()).catalogue);
        } catch (e) {
          console.error("[sitemap] store unavailable, using the built-in catalogue", e);
        }
        const today = new Date().toISOString().slice(0, 10);
        const page = (
          path: string,
          priority: string,
          images: { loc: string; title: string }[] = [],
        ) =>
          `  <url>
    <loc>${esc(abs(path))}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${path === "/" ? "daily" : "weekly"}</changefreq>
    <priority>${priority}</priority>${images
      .map(
        (i) => `
    <image:image><image:loc>${esc(abs(i.loc))}</image:loc><image:title>${esc(i.title)}</image:title></image:image>`,
      )
      .join("")}
  </url>`;
        const watches = visibleWatches().filter((w) => !NOT_PROMOTED.has(w.id));
        const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[
  page(
    "/",
    "1.0",
    watches.map((w) => ({ loc: watchPhoto(w), title: `${w.name} by AG HORIX` })),
  ),
  ...watches.map((w) =>
    page(
      `/watch/${w.id}`,
      "0.9",
      (w.gallery ?? [w.image]).map((img, i) => ({
        loc: i === 0 ? watchPhoto(w) : img,
        title: `${w.name}, ${w.gender.toLowerCase()}'s ${w.family.toLowerCase()} watch`,
      })),
    ),
  ),
  page("/track", "0.3"),
].join("\n")}
</urlset>
`;
        return new Response(body, {
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
