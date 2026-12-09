import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { Intro } from "../components/aghorix/Intro";
import { applyReviews, applySiteContent } from "../components/aghorix/shop-content";
import { applyCatalogue } from "../components/aghorix/watches";
import { getShopData } from "../lib/shop.functions";
import { reportRuntimeError } from "../lib/error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportRuntimeError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "AG HORIX — Wear the hour. Hear the moment." },
      {
        name: "description",
        content:
          "AG HORIX watches, Lahore. Precision on your wrist, style in every detail: automatic skeletons, classic dress watches and jewellery pieces.",
      },
      { name: "author", content: "AG HORIX" },
      { name: "theme-color", content: "#e9e7e4" },
      { property: "og:title", content: "AG HORIX — Wear the hour. Hear the moment." },
      {
        property: "og:description",
        content: "Precision on your wrist, style in every detail.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      // The two faces the first screen needs, fetched in parallel with the CSS.
      ...["montserrat-latin", "bodoni-moda-latin"].map((f) => ({
        rel: "preload",
        href: `/fonts/${f}.woff2`,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous" as const,
      })),
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
      { rel: "icon", href: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  // The catalogue, site text and reviews as set in the admin panel. Re-read at most once a minute.
  loader: () => getShopData(),
  staleTime: 60_000,
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

// Light is the default; dark only when the visitor chose it (or ?theme=dark). Also decides,
// before first paint, whether the opening dial plays: on every full page load, never with
// reduced motion, never with ?intro=0 (screenshots), never on /admin.
const THEME_SCRIPT = `try{var d=document.documentElement,p=new URLSearchParams(location.search),q=p.get("theme");var t=q||localStorage.getItem("agx-theme");if(t!=="dark")d.classList.add("light");else document.addEventListener("DOMContentLoaded",function(){var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content","#2f2f2f")});if(p.get("intro")!=="0"&&location.pathname.indexOf("/admin")!==0&&!matchMedia("(prefers-reduced-motion: reduce)").matches)d.classList.add("intro-play","intro-hold")}catch(e){}`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="bg-background" suppressHydrationWarning>
      <head>
        {/* Applies the saved theme before first paint, so light mode never flashes dark. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // Before any page renders, so the server and the browser draw the same prices.
  const data = Route.useLoaderData();
  applyCatalogue(data?.catalogue ?? []);
  applySiteContent(data?.content);
  applyReviews(data?.reviews ?? []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      {/* Opening watch dial, shown on every full page load. */}
      <Intro />
    </QueryClientProvider>
  );
}
