// ⚠️ TEMPORARY VERCEL TEST MODE. Remove once the shop runs on Cloudflare.
//
// Vercel has no D1 database or R2 storage, so for testing this gives it a throwaway SQLite
// database and photo folder in /tmp. Everything resets whenever Vercel restarts the server.
// It runs only in a Vercel build (__AGX_VERCEL__) with the Vercel setting AGX_TEST_MODE=1.
// Admin sign-in uses AGX_TEST_PIN instead of an emailed code (see admin-auth.server.ts).
//
// To remove: delete this file, the test-mode lines in env.server.ts, admin-auth.server.ts,
// vite.config.ts and src/types/cloudflare.d.ts, and the AGX_* settings on Vercel.

import { localEnv } from "./dev-d1.server";
import type { Env } from "./env.server";

// The migrations are bundled in, since a Vercel function can't read the project's files.
const MIGRATIONS = import.meta.glob("/migrations/*.sql", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export function testEnv(): Env {
  const migrations = Object.entries(MIGRATIONS).map(
    ([path, sql]) => [path.split("/").pop()!, sql] as [string, string],
  );
  return localEnv("/tmp/aghorix", migrations, (k) => process.env[k]);
}
