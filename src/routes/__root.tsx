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
import { Logo } from "../components/aghorix/brand";
import { whatsappUrl } from "../components/aghorix/watches";
import { applyReviews, applySiteContent } from "../components/aghorix/shop-content";
import { applyCatalogue } from "../components/aghorix/watches";
import { getShopData } from "../lib/shop.functions";
import { reportRuntimeError } from "../lib/error-reporting";

/** The frame for the 404 and error pages: the logo, a serif headline and the ways back. */
function StatusPage({
  eyebrow,
  title,
  text,
  children,
}: {
  eyebrow: string;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <main className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-background px-6 py-16 text-foreground">
      <div
        aria-hidden="true"
        className="stage-circle-silver absolute left-1/2 top-1/2 aspect-square w-[min(120vw,760px)] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40"
      />
      <div className="relative max-w-lg text-center">
        <a href="/" aria-label="AG HORIX home" className="inline-block">
          <Logo className="h-20" />
        </a>
        <p className="mt-10 font-mono text-xs uppercase tracking-[0.3em] text-gold-ink">
          {eyebrow}
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,7vw,3.75rem)] leading-[1.05]">
          {title}
        </h1>
        <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
          {text}
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">{children}</div>
        <p className="mt-8 text-xs text-muted-foreground">
          Need help?{" "}
          <a
            href={whatsappUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-foreground/30 underline-offset-4 hover:text-foreground"
          >
            Message us on WhatsApp
          </a>
        </p>
      </div>
    </main>
  );
}

const pillPrimary =
  "inline-flex h-12 items-center justify-center rounded-full bg-gold px-7 text-sm font-medium text-on-gold transition-colors hover:bg-gold-soft";
const pillGhost =
  "inline-flex h-12 items-center justify-center rounded-full border border-foreground/20 px-7 text-sm font-medium transition-colors hover:border-foreground/50";

function NotFoundComponent() {
  useEffect(() => {
    document.title = "Page not found | AG HORIX";
  }, []);
  return (
    <StatusPage
      eyebrow="Error 404"
      title="This page has stopped."
      text="The link may be old or mistyped. The watches are all still here."
    >
      <Link to="/" className={pillPrimary}>
        Back to the shop
      </Link>
      <a href="/track" className={pillGhost}>
        Track an order
      </a>
    </StatusPage>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportRuntimeError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <StatusPage
      eyebrow="Something went wrong"
      title="This page didn't load."
      text="It's on our side, not yours. Try again, or go back to the shop: your cart is kept."
    >
      <button
        type="button"
        onClick={() => {
          router.invalidate();
          reset();
        }}
        className={pillPrimary}
      >
        Try again
      </button>
      <a href="/" className={pillGhost}>
        Back to the shop
      </a>
    </StatusPage>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Each content route sets its own title, description, canonical and share tags with
    // pageSeo() from src/lib/seo.ts. Never add og:image here: every page without its own
    // would inherit it.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "AG HORIX | Watches in Pakistan" },
      {
        name: "description",
        content:
          "AG HORIX: men's and women's watches with Cash on Delivery and free delivery across Pakistan.",
      },
      { name: "author", content: "AG HORIX" },
      { name: "theme-color", content: "#e9e7e4" },
      { name: "format-detection", content: "telephone=no" },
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
    <html lang="en-PK" className="bg-background" suppressHydrationWarning>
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
