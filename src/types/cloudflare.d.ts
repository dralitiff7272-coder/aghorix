// Public build-time settings (safe to expose to the browser).
interface ImportMetaEnv {
  /** Cloudflare Turnstile site key for the order form. */
  readonly VITE_TURNSTILE_SITE_KEY?: string;
}
