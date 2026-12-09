// Public build-time settings (safe to expose to the browser).
interface ImportMetaEnv {
  /** Cloudflare Turnstile site key for the order form. */
  readonly VITE_TURNSTILE_SITE_KEY?: string;
}

/** ⚠️ Temporary: true only in a Vercel build, for the test mode (see src/server/test-mode.server.ts). */
declare const __AGX_VERCEL__: boolean;
