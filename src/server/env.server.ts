// The Cloudflare bindings and secrets the backend uses. On Cloudflare Workers they come from
// wrangler.jsonc and `wrangler secret put`; under `vite dev` a local SQLite file stands in for D1
// (see dev-d1.server.ts) and secrets come from .dev.vars or the shell.

/** The part of Cloudflare D1's API this app uses. */
export interface D1Result<T> {
  results: T[];
  meta: { changes?: number; last_row_id?: number };
}
export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result<never>>;
}
export interface D1Database {
  prepare(sql: string): D1PreparedStatement;
  /** Runs the statements in one transaction: all of them apply, or none do. */
  batch(statements: D1PreparedStatement[]): Promise<D1Result<unknown>[]>;
}

/** The part of Cloudflare R2's API this app uses (watch photos and backups). */
export interface R2Object {
  body: ReadableStream;
  httpEtag: string;
  httpMetadata?: { contentType?: string | undefined } | undefined;
}
export interface R2Bucket {
  get(key: string): Promise<R2Object | null>;
  put(
    key: string,
    value: ArrayBuffer | string,
    options?: { httpMetadata?: { contentType?: string; cacheControl?: string } },
  ): Promise<unknown>;
  delete(key: string): Promise<void>;
}

export type Env = {
  DB?: D1Database;
  /** R2 bucket for watch photos and daily backups. */
  MEDIA?: R2Bucket;
  /** Comma-separated emails that are always owners of the admin panel. */
  OWNER_EMAILS?: string | undefined;
  /** PostEx merchant API token, for booking parcels and tracking them. */
  POSTEX_TOKEN?: string | undefined;
  /** Cloudflare Access team domain, e.g. "aghorix.cloudflareaccess.com". */
  ACCESS_TEAM_DOMAIN?: string | undefined;
  /** The Access application's Audience (AUD) tag. */
  ACCESS_AUD?: string | undefined;
  /** Turnstile secret key. When unset, the order form runs without the bot check. */
  TURNSTILE_SECRET?: string | undefined;
  /** Gmail address that sends the new-order alerts, and its 16-character app password. */
  GMAIL_USER?: string | undefined;
  GMAIL_APP_PASSWORD?: string | undefined;
  /** Where new-order alerts go; defaults to GMAIL_USER. */
  ORDER_ALERT_TO?: string | undefined;
};

let devEnv: Promise<Env> | undefined;

// ⚠️ TEMPORARY VERCEL TEST MODE (see test-mode.server.ts). Always false in the Cloudflare build.
export const isTestMode = () => __AGX_VERCEL__ && process.env["AGX_TEST_MODE"] === "1";
/** The 6-digit PIN that replaces emailed codes in test mode, or null. */
export const testPin = () => {
  const pin = isTestMode() ? process.env["AGX_TEST_PIN"]?.trim() : undefined;
  return pin && /^\d{6}$/.test(pin) ? pin : null;
};

export async function getEnv(): Promise<Env> {
  if (import.meta.env.DEV) {
    devEnv ??= import("./dev-d1.server").then((m) => m.devEnv());
    return devEnv;
  }
  if (__AGX_VERCEL__ && isTestMode()) {
    devEnv ??= import("./test-mode.server").then((m) => m.testEnv());
    return devEnv;
  }
  // Nitro's Cloudflare handler puts the Worker's bindings here on every request.
  return ((globalThis as { __env__?: Env }).__env__ ?? {}) as Env;
}

export class NoDatabaseError extends Error {
  constructor() {
    super("The store database is not connected (no DB binding).");
  }
}

export class NoStorageError extends Error {
  constructor() {
    super("Photo storage is not connected (no MEDIA binding).");
  }
}

export async function getMedia(): Promise<R2Bucket> {
  const { MEDIA } = await getEnv();
  if (!MEDIA) throw new NoStorageError();
  return MEDIA;
}

export async function getDb(): Promise<D1Database> {
  const { DB } = await getEnv();
  if (!DB) throw new NoDatabaseError();
  return DB;
}
