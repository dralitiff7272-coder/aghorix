// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { fileURLToPath } from "node:url";

import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const onVercel = !!process.env["VERCEL"];

export default defineConfig({
  vite: {
    // ⚠️ Temporary Vercel test mode switch (see src/server/test-mode.server.ts). False in the
    // Cloudflare build, so none of that code is bundled there.
    define: { __AGX_VERCEL__: JSON.stringify(onVercel) },
    // Gmail sending (worker-mailer) imports `cloudflare:sockets`, which exists only on Workers.
    // A Vercel build swaps in a stub; the Cloudflare build is unchanged.
    ...(onVercel
      ? {
          resolve: {
            alias: {
              "cloudflare:sockets": fileURLToPath(
                new URL("./src/server/no-sockets.ts", import.meta.url),
              ),
            },
          },
        }
      : {}),
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
