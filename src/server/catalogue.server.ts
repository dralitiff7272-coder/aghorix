// The Watches pages of the admin panel: edit any watch, add new ones, upload photos to R2,
// and the "tell me when it's back" list for sold-out watches.

import { BADGES, FAMILIES, WATCHES, baseWatch, isCatalogueId } from "@/components/aghorix/watches";
import { getDb, getMedia } from "./env.server";
import {
  audit,
  normalisePhone,
  parseJson,
  productRows,
  type ProductRow,
  type Result,
} from "./store.server";

export type AdminWatch = {
  id: string;
  custom: boolean;
  name: string;
  family: string;
  gender: string;
  price: number;
  tagline: string;
  description: string;
  specs: { label: string; value: string }[];
  images: string[];
  badge: string | null; // null = as in catalogue
  stock: number | null;
  hidden: boolean;
  sort: number;
  /** What the catalogue file says, for "reset" hints. */
  base: { name: string; price: number; image: string; badge: string } | null;
  sold: number;
  waiting: number; // back-in-stock requests not yet answered
};

export async function adminWatches(): Promise<AdminWatch[]> {
  const db = await getDb();
  const rows = await productRows();
  const [sold, waiting] = await Promise.all([
    db
      .prepare(
        `SELECT product_id, SUM(qty) AS n FROM order_items i JOIN orders o ON o.code = i.order_code
         WHERE o.status NOT IN ('cancelled', 'refused', 'returned') GROUP BY product_id`,
      )
      .all<{ product_id: string; n: number }>(),
    db
      .prepare(
        "SELECT product_id, COUNT(*) AS n FROM stock_alerts WHERE notified_at IS NULL GROUP BY product_id",
      )
      .all<{ product_id: string; n: number }>(),
  ]);
  const soldBy = new Map(sold.results.map((r) => [r.product_id, r.n]));
  const waitBy = new Map(waiting.results.map((r) => [r.product_id, r.n]));
  const ids = [
    ...WATCHES.map((w) => w.id).filter(isCatalogueId),
    ...[...rows.values()].filter((r) => r.custom === 1).map((r) => r.id),
  ];
  const seen = new Set<string>();
  const out: AdminWatch[] = [];
  ids.forEach((id, i) => {
    if (seen.has(id)) return;
    seen.add(id);
    const r = rows.get(id);
    const b = baseWatch(id);
    const images = parseJson<string[]>(r?.images ?? null);
    out.push({
      id,
      custom: r?.custom === 1,
      name: r?.name || b?.name || id,
      family: r?.family || b?.family || "Classic",
      gender: r?.gender || b?.gender || "Men",
      price: r?.price ?? b?.price ?? 0,
      tagline: r?.tagline ?? b?.tagline ?? "",
      description: r?.description ?? b?.description ?? "",
      specs: parseJson(r?.specs ?? null) ?? b?.specs ?? [],
      images: images?.length ? images : b ? [b.image] : [],
      badge: r?.badge ?? null,
      stock: r?.stock ?? null,
      hidden: r?.hidden === 1,
      sort: r?.sort ?? i,
      base: b ? { name: b.name, price: b.price, image: b.image, badge: b.badge ?? "" } : null,
      sold: soldBy.get(id) ?? 0,
      waiting: waitBy.get(id) ?? 0,
    });
  });
  return out.sort((a, b) => a.sort - b.sort);
}

export type WatchInput = {
  id?: string | undefined; // absent = new watch
  name: string;
  family: string;
  gender: string;
  price: number;
  tagline: string;
  description: string;
  specs: { label: string; value: string }[];
  images: string[];
  badge: string | null;
  stock: number | null;
  hidden: boolean;
  sort: number | null;
};

const slug = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50) || "watch";

export async function saveWatch(actor: string, input: WatchInput): Promise<Result<{ id: string }>> {
  if (!(FAMILIES as string[]).includes(input.family))
    return { ok: false, error: "Choose a family." };
  if (input.gender !== "Men" && input.gender !== "Women")
    return { ok: false, error: "Choose Men or Women." };
  if (input.badge && !(BADGES as readonly string[]).includes(input.badge))
    return { ok: false, error: "Unknown badge." };
  if (!input.name.trim()) return { ok: false, error: "Give the watch a name." };
  if (input.images.some((u) => !/^\/(media\/|[\w-]+\.(jpe?g|png|webp|avif)$)/.test(u)))
    return { ok: false, error: "A photo address is not one of the shop's." };
  const db = await getDb();
  const rows = await productRows();

  let id = input.id;
  const isNew = !id;
  if (!id) {
    if (!input.images.length) return { ok: false, error: "Add at least one photo." };
    id = slug(input.name);
    let n = 2;
    while (isCatalogueId(id) || rows.has(id)) id = `${slug(input.name)}-${n++}`;
  } else if (!isCatalogueId(id) && rows.get(id)?.custom !== 1) {
    return { ok: false, error: "Unknown watch." };
  }
  const base = baseWatch(id);
  // For catalogue watches, store only what differs, so later catalogue edits still show.
  const diff = <T>(v: T, b: T | undefined) =>
    base && JSON.stringify(v) === JSON.stringify(b) ? null : v;
  const specs = diff(
    input.specs
      .map((x) => ({ label: x.label.trim(), value: x.value.trim() }))
      .filter((x) => x.label && x.value),
    base?.specs,
  );
  const images =
    base && input.images.length === 1 && input.images[0] === base.image ? null : input.images;
  await db.batch([
    db
      .prepare(
        `INSERT INTO products (id, custom, name, family, gender, price, tagline, description, specs,
           images, badge, stock, hidden, sort)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET name = excluded.name, family = excluded.family,
           gender = excluded.gender, price = excluded.price, tagline = excluded.tagline,
           description = excluded.description, specs = excluded.specs, images = excluded.images,
           badge = excluded.badge, stock = excluded.stock, hidden = excluded.hidden,
           sort = excluded.sort, updated_at = datetime('now')`,
      )
      .bind(
        id,
        base ? 0 : 1,
        diff(input.name.trim(), base?.name),
        diff(input.family, base?.family),
        diff(input.gender, base?.gender),
        diff(Math.round(input.price), base?.price),
        diff(input.tagline.trim(), base?.tagline),
        diff(input.description.trim(), base?.description),
        specs ? JSON.stringify(specs) : null,
        images ? JSON.stringify(images) : null,
        input.badge,
        input.stock,
        input.hidden ? 1 : 0,
        input.sort,
      ),
    audit(db, actor, isNew ? "watch.add" : "watch.update", id, JSON.stringify(input)),
  ]);
  return { ok: true, id };
}

/** Removes a watch added in the panel. Catalogue watches can only be hidden. */
export async function deleteWatch(actor: string, id: string): Promise<Result> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT custom FROM products WHERE id = ?")
    .bind(id)
    .first<Pick<ProductRow, "custom">>();
  if (row?.custom !== 1)
    return { ok: false, error: "Watches from the catalogue can be hidden, not deleted." };
  await db.batch([
    db.prepare("DELETE FROM products WHERE id = ?").bind(id),
    audit(db, actor, "watch.delete", id),
  ]);
  return { ok: true };
}

/** Puts the watches in the given order (used by the up/down arrows). */
export async function reorderWatches(actor: string, ids: string[]): Promise<Result> {
  const db = await getDb();
  await db.batch([
    ...ids.map((id, i) =>
      db
        .prepare(
          `INSERT INTO products (id, sort, custom) VALUES (?, ?, 0)
           ON CONFLICT (id) DO UPDATE SET sort = excluded.sort, updated_at = datetime('now')`,
        )
        .bind(id, i),
    ),
    audit(db, actor, "watch.reorder", "catalogue", ids.join(",")),
  ]);
  return { ok: true };
}

/* ---------------- Photos ---------------- */

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

/** Stores an uploaded photo in R2 and returns its address on the site (/media/…). */
export async function uploadPhoto(actor: string, file: File): Promise<Result<{ url: string }>> {
  const ext = TYPES[file.type];
  if (!ext) return { ok: false, error: "Upload a JPG, PNG, WebP or AVIF photo." };
  if (file.size > MAX_PHOTO_BYTES) return { ok: false, error: "Keep photos under 8 MB." };
  const bytes = await file.arrayBuffer();
  const head = new Uint8Array(bytes.slice(0, 12));
  const sig = Array.from(head, (b) => b.toString(16).padStart(2, "0")).join("");
  const real =
    (ext === "jpg" && sig.startsWith("ffd8ff")) ||
    (ext === "png" && sig.startsWith("89504e47")) ||
    (ext === "webp" && sig.startsWith("52494646") && sig.slice(16, 24) === "57454250") ||
    (ext === "avif" && sig.slice(8, 16) === "66747970");
  if (!real) return { ok: false, error: "That file isn't a real image." };
  const key = `watches/${new Date().toISOString().slice(0, 10)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const media = await getMedia();
  await media.put(key, bytes, {
    httpMetadata: { contentType: file.type, cacheControl: "public, max-age=31536000, immutable" },
  });
  const db = await getDb();
  await audit(
    db,
    actor,
    "photo.upload",
    key,
    `${file.name} (${Math.round(file.size / 1024)} KB)`,
  ).run();
  return { ok: true, url: `/media/${key}` };
}

/** Serves a stored photo for /media/… (public: photos are shown on the shop). */
export async function servePhoto(key: string): Promise<Response> {
  if (!key.startsWith("watches/") || key.includes(".."))
    return new Response("Not found", { status: 404 });
  const media = await getMedia().catch(() => null);
  const obj = await media?.get(key);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "content-type": obj.httpMetadata?.contentType ?? "application/octet-stream",
      "cache-control": "public, max-age=31536000, immutable",
      etag: obj.httpEtag,
      "x-content-type-options": "nosniff",
    },
  });
}

/* ---------------- Back in stock ---------------- */

export async function requestStockAlert(productId: string, rawPhone: string): Promise<Result> {
  const phone = normalisePhone(rawPhone);
  if (!phone)
    return { ok: false, error: "Enter a Pakistani mobile number, for example 0300 1234567." };
  const db = await getDb();
  const rows = await productRows();
  if (!isCatalogueId(productId) && rows.get(productId)?.custom !== 1)
    return { ok: false, error: "Unknown watch." };
  const count = await db
    .prepare(
      "SELECT COUNT(*) AS n FROM stock_alerts WHERE phone = ? AND created_at > datetime('now', '-1 day')",
    )
    .bind(phone)
    .first<{ n: number }>();
  if ((count?.n ?? 0) >= 10) return { ok: false, error: "That's a lot of requests for one day." };
  await db
    .prepare(
      `INSERT INTO stock_alerts (product_id, phone) VALUES (?, ?)
       ON CONFLICT (product_id, phone) DO UPDATE SET notified_at = NULL, created_at = datetime('now')`,
    )
    .bind(productId, phone)
    .run();
  return { ok: true };
}

export async function stockAlerts(productId: string) {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT a.id, a.phone, a.created_at, a.notified_at, c.name FROM stock_alerts a
       LEFT JOIN customers c ON c.phone = a.phone
       WHERE a.product_id = ? ORDER BY a.notified_at IS NOT NULL, a.created_at DESC LIMIT 200`,
    )
    .bind(productId)
    .all<{
      id: number;
      phone: string;
      created_at: string;
      notified_at: string | null;
      name: string | null;
    }>();
  return results;
}

export async function markAlertsNotified(actor: string, ids: number[]): Promise<Result> {
  if (!ids.length) return { ok: true };
  const db = await getDb();
  await db.batch([
    db
      .prepare(
        `UPDATE stock_alerts SET notified_at = datetime('now') WHERE id IN (${ids.map(() => "?").join(",")})`,
      )
      .bind(...ids),
    audit(db, actor, "stock-alert.notified", ids.join(",")),
  ]);
  return { ok: true };
}
