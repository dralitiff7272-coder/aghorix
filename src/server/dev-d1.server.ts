// Local stand-in for Cloudflare D1 while running `vite dev`. D1 is SQLite, so Node's built-in
// SQLite runs the same SQL and the same migrations. Data lives in .wrangler/dev/aghorix.sqlite
// (git-ignored). Never bundled into the Worker: env.server.ts imports it only in dev.

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";

import type {
  D1Database,
  D1PreparedStatement,
  D1Result,
  Env,
  R2Bucket,
  R2Object,
} from "./env.server";

const ROOT = process.cwd();
const DIR = join(ROOT, ".wrangler", "dev");

function open(): DatabaseSync {
  mkdirSync(DIR, { recursive: true });
  const db = new DatabaseSync(join(DIR, "aghorix.sqlite"));
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(
    "CREATE TABLE IF NOT EXISTS d1_migrations (name TEXT PRIMARY KEY, applied_at TEXT DEFAULT (datetime('now')))",
  );
  const done = new Set(
    (db.prepare("SELECT name FROM d1_migrations").all() as { name: string }[]).map((r) => r.name),
  );
  const migDir = join(ROOT, "migrations");
  const files = existsSync(migDir)
    ? readdirSync(migDir)
        .filter((f) => f.endsWith(".sql"))
        .sort()
    : [];
  for (const f of files) {
    if (done.has(f)) continue;
    db.exec("BEGIN");
    try {
      db.exec(readFileSync(join(migDir, f), "utf8"));
      db.prepare("INSERT INTO d1_migrations (name) VALUES (?)").run(f);
      db.exec("COMMIT");
      console.info(`[dev-d1] applied ${f}`);
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  return db;
}

const toSql = (v: unknown): SQLInputValue =>
  v === undefined ? null : typeof v === "boolean" ? Number(v) : (v as SQLInputValue);

class Stmt implements D1PreparedStatement {
  private db: DatabaseSync;
  private sql: string;
  private params: unknown[];
  constructor(db: DatabaseSync, sql: string, params: unknown[] = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }
  bind(...values: unknown[]) {
    return new Stmt(this.db, this.sql, values);
  }
  private args() {
    return this.params.map(toSql);
  }
  async first<T>() {
    return (this.db.prepare(this.sql).get(...this.args()) as T | undefined) ?? null;
  }
  async all<T>(): Promise<D1Result<T>> {
    return { results: this.db.prepare(this.sql).all(...this.args()) as T[], meta: {} };
  }
  runSync(): D1Result<never> {
    const r = this.db.prepare(this.sql).run(...this.args());
    return {
      results: [],
      meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) },
    };
  }
  async run() {
    return this.runSync();
  }
}

class DevD1 implements D1Database {
  private db: DatabaseSync;
  constructor(db: DatabaseSync) {
    this.db = db;
  }
  prepare(sql: string) {
    return new Stmt(this.db, sql);
  }
  async batch(statements: D1PreparedStatement[]) {
    this.db.exec("BEGIN");
    try {
      const out = statements.map((s) => (s as Stmt).runSync());
      this.db.exec("COMMIT");
      return out;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
}

/** R2 stand-in: files under .wrangler/dev/media, with the content type in a side file. */
class DevR2 implements R2Bucket {
  private root = join(DIR, "media");
  private path(key: string) {
    const p = join(this.root, ...key.split("/").filter((s) => s && s !== ".."));
    return p;
  }
  async get(key: string): Promise<R2Object | null> {
    const p = this.path(key);
    if (!existsSync(p)) return null;
    const bytes = readFileSync(p);
    const type = existsSync(`${p}.type`) ? readFileSync(`${p}.type`, "utf8") : undefined;
    return {
      body: new Blob([bytes]).stream(),
      httpEtag: `"${bytes.length}"`,
      httpMetadata: { contentType: type },
    };
  }
  async put(
    key: string,
    value: ArrayBuffer | string,
    options?: { httpMetadata?: { contentType?: string } },
  ) {
    const p = this.path(key);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, typeof value === "string" ? value : Buffer.from(value));
    if (options?.httpMetadata?.contentType)
      writeFileSync(`${p}.type`, options.httpMetadata.contentType);
    return {};
  }
  async delete(key: string) {
    const p = this.path(key);
    rmSync(p, { force: true });
    rmSync(`${p}.type`, { force: true });
  }
}

/** Secrets for local testing, read from .dev.vars (KEY=value lines), then the shell. */
function devVars(): Record<string, string> {
  const out: Record<string, string> = {};
  const file = join(ROOT, ".dev.vars");
  if (existsSync(file)) {
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/);
      if (m) out[m[1]!] = m[2]!;
    }
  }
  return out;
}

export function devEnv(): Env {
  const vars = devVars();
  const pick = (k: keyof Env) => vars[k] ?? process.env[k];
  return {
    DB: new DevD1(open()),
    MEDIA: new DevR2(),
    OWNER_EMAILS: pick("OWNER_EMAILS"),
    POSTEX_TOKEN: pick("POSTEX_TOKEN"),
    ACCESS_TEAM_DOMAIN: pick("ACCESS_TEAM_DOMAIN"),
    ACCESS_AUD: pick("ACCESS_AUD"),
    TURNSTILE_SECRET: pick("TURNSTILE_SECRET"),
    GMAIL_USER: pick("GMAIL_USER"),
    GMAIL_APP_PASSWORD: pick("GMAIL_APP_PASSWORD"),
    ORDER_ALERT_TO: pick("ORDER_ALERT_TO"),
  };
}
