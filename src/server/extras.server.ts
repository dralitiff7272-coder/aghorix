// The rest of the admin panel: coupons, claims (exchange, return, warranty), reviews, cash
// collection, reports, staff, backups and settings. Plus the customer side of claims and
// reviews, which the tracking page uses.

import { DEFAULT_CONTENT, type SiteContent } from "@/components/aghorix/shop-content";
import { getDb, getMedia } from "./env.server";
import { sendMail } from "./mail.server";
import { audit, getSetting, normalisePhone, rs, setSettingStmt, type Result } from "./store.server";
import type { CourierSettings } from "./courier.server";

/* ---------------- Coupons ---------------- */

export type CouponInput = {
  code: string;
  kind: "percent" | "fixed";
  value: number;
  minTotal: number;
  maxUses: number | null;
  expiresAt: string | null; // YYYY-MM-DD, end of that day in Pakistan
  active: boolean;
};

export async function coupons() {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT c.*, (SELECT COALESCE(SUM(discount), 0) FROM orders o WHERE o.coupon = c.code AND o.status <> 'cancelled') AS given
       FROM coupons c ORDER BY c.active DESC, c.created_at DESC`,
    )
    .all<{
      code: string;
      kind: "percent" | "fixed";
      value: number;
      min_total: number;
      max_uses: number | null;
      used: number;
      expires_at: string | null;
      active: number;
      created_at: string;
      given: number;
    }>();
  return results;
}

export async function saveCoupon(actor: string, c: CouponInput): Promise<Result> {
  const code = c.code.trim().toUpperCase();
  if (!/^[A-Z0-9-]{3,20}$/.test(code))
    return { ok: false, error: "Use 3–20 letters, numbers or dashes for the code." };
  if (c.kind === "percent" && (c.value < 1 || c.value > 90))
    return { ok: false, error: "A percentage must be 1 to 90." };
  // Pakistan is UTC+5: the end of that day there is 18:59:59 UTC.
  const expires = c.expiresAt ? `${c.expiresAt} 18:59:59` : null;
  const db = await getDb();
  await db.batch([
    db
      .prepare(
        `INSERT INTO coupons (code, kind, value, min_total, max_uses, expires_at, active)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (code) DO UPDATE SET kind = excluded.kind, value = excluded.value,
           min_total = excluded.min_total, max_uses = excluded.max_uses,
           expires_at = excluded.expires_at, active = excluded.active`,
      )
      .bind(code, c.kind, c.value, c.minTotal, c.maxUses, expires, c.active ? 1 : 0),
    audit(db, actor, "coupon.save", code, JSON.stringify(c)),
  ]);
  return { ok: true };
}

/* ---------------- Claims: exchange, return, warranty ---------------- */

export const CLAIM_NEXT: Record<string, string[]> = {
  requested: ["approved", "rejected"],
  approved: ["received", "rejected"],
  received: ["resolved"],
  resolved: [],
  rejected: [],
};

/** A customer asks for an exchange, return or warranty repair from the tracking page. */
export async function requestClaim(input: {
  code: string;
  phone: string;
  kind: "exchange" | "return" | "warranty";
  productId: string;
  reason: string;
}): Promise<Result> {
  const db = await getDb();
  const phone = normalisePhone(input.phone);
  const o = await db
    .prepare("SELECT status, updated_at FROM orders WHERE code = ? AND phone = ?")
    .bind(input.code.trim().toUpperCase(), phone ?? "")
    .first<{ status: string; updated_at: string }>();
  if (!o) return { ok: false, error: "We couldn't find that order." };
  if (o.status !== "delivered")
    return { ok: false, error: "Claims open once your order has been delivered." };
  const days = (Date.now() - new Date(`${o.updated_at.replace(" ", "T")}Z`).getTime()) / 86_400_000;
  if (input.kind !== "warranty" && days > 7)
    return { ok: false, error: "Exchanges and returns are possible within 7 days of delivery." };
  const open = await db
    .prepare(
      "SELECT COUNT(*) AS n FROM claims WHERE order_code = ? AND status IN ('requested', 'approved', 'received')",
    )
    .bind(input.code.trim().toUpperCase())
    .first<{ n: number }>();
  if ((open?.n ?? 0) > 0)
    return { ok: false, error: "This order already has an open request. We'll be in touch." };
  const code = input.code.trim().toUpperCase();
  await db.batch([
    db
      .prepare("INSERT INTO claims (order_code, kind, product_id, reason) VALUES (?, ?, ?, ?)")
      .bind(code, input.kind, input.productId.slice(0, 60), input.reason.trim().slice(0, 1000)),
    db
      .prepare(
        "INSERT INTO order_events (order_code, actor, kind, detail) VALUES (?, 'customer', 'note', ?)",
      )
      .bind(code, `Customer asked for a ${input.kind}: ${input.reason.trim().slice(0, 300)}`),
  ]);
  await sendMail(
    `${input.kind[0]!.toUpperCase()}${input.kind.slice(1)} request for ${code}`,
    `${code}: ${input.reason.trim()}`,
  ).catch(() => {});
  return { ok: true };
}

export async function claims(status: string | undefined) {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT c.*, o.name, o.phone, o.city,
         (SELECT name FROM order_items i WHERE i.order_code = c.order_code AND i.product_id = c.product_id LIMIT 1) AS product_name
       FROM claims c JOIN orders o ON o.code = c.order_code
       ${status ? "WHERE c.status = ?" : ""}
       ORDER BY c.created_at DESC LIMIT 100`,
    )
    .bind(...(status ? [status] : []))
    .all<{
      id: number;
      order_code: string;
      kind: string;
      status: string;
      product_id: string;
      product_name: string | null;
      reason: string;
      resolution: string;
      created_at: string;
      updated_at: string;
      name: string;
      phone: string;
      city: string;
    }>();
  return results;
}

export async function updateClaim(
  actor: string,
  input: { id: number; status?: string | undefined; resolution?: string | undefined },
): Promise<Result> {
  const db = await getDb();
  const c = await db
    .prepare("SELECT order_code, status, kind FROM claims WHERE id = ?")
    .bind(input.id)
    .first<{ order_code: string; status: string; kind: string }>();
  if (!c) return { ok: false, error: "Claim not found." };
  if (input.status && input.status !== c.status && !CLAIM_NEXT[c.status]?.includes(input.status))
    return { ok: false, error: `A ${c.status} claim can't be marked ${input.status}.` };
  await db.batch([
    db
      .prepare(
        "UPDATE claims SET status = COALESCE(?, status), resolution = COALESCE(?, resolution), updated_at = datetime('now') WHERE id = ?",
      )
      .bind(input.status ?? null, input.resolution?.slice(0, 1000) ?? null, input.id),
    db
      .prepare(
        "INSERT INTO order_events (order_code, actor, kind, detail) VALUES (?, ?, 'note', ?)",
      )
      .bind(
        c.order_code,
        actor,
        `${c.kind} ${input.status ? `→ ${input.status}` : "updated"}${input.resolution ? `: ${input.resolution}` : ""}`,
      ),
  ]);
  return { ok: true };
}

/* ---------------- Reviews ---------------- */

export async function submitReview(input: {
  code: string;
  phone: string;
  productId: string;
  rating: number;
  text: string;
}): Promise<Result> {
  const db = await getDb();
  const code = input.code.trim().toUpperCase();
  const o = await db
    .prepare("SELECT name, city, status FROM orders WHERE code = ? AND phone = ?")
    .bind(code, normalisePhone(input.phone) ?? "")
    .first<{ name: string; city: string; status: string }>();
  if (!o) return { ok: false, error: "We couldn't find that order." };
  if (o.status !== "delivered")
    return { ok: false, error: "You can review a watch once it has been delivered." };
  const item = await db
    .prepare("SELECT 1 AS x FROM order_items WHERE order_code = ? AND product_id = ?")
    .bind(code, input.productId)
    .first();
  if (!item) return { ok: false, error: "That watch isn't in this order." };
  const parts = o.name.trim().split(/\s+/);
  const shown = `${parts[0]}${parts[1] ? ` ${parts[1][0]}.` : ""}`; // "Ayesha K."
  try {
    await db
      .prepare(
        "INSERT INTO reviews (order_code, product_id, name, city, rating, text) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .bind(code, input.productId, shown, o.city, input.rating, input.text.trim().slice(0, 800))
      .run();
  } catch {
    return { ok: false, error: "You've already reviewed this watch. Thank you!" };
  }
  return { ok: true };
}

export async function reviews(status: string | undefined) {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT r.*, (SELECT name FROM order_items i WHERE i.order_code = r.order_code AND i.product_id = r.product_id LIMIT 1) AS product_name
       FROM reviews r ${status ? "WHERE r.status = ?" : ""} ORDER BY r.created_at DESC LIMIT 100`,
    )
    .bind(...(status ? [status] : []))
    .all<{
      id: number;
      order_code: string;
      product_id: string;
      product_name: string | null;
      name: string;
      city: string;
      rating: number;
      text: string;
      status: string;
      created_at: string;
    }>();
  return results;
}

export async function moderateReview(
  actor: string,
  id: number,
  status: "approved" | "rejected" | "pending",
): Promise<Result> {
  const db = await getDb();
  await db.batch([
    db.prepare("UPDATE reviews SET status = ? WHERE id = ?").bind(status, id),
    audit(db, actor, `review.${status}`, String(id)),
  ]);
  return { ok: true };
}

/* ---------------- Cash on Delivery collection ---------------- */

export async function cashOwed() {
  const db = await getDb();
  const [pending, received, byCourier] = await Promise.all([
    db
      .prepare(
        `SELECT code, name, city, total, courier, tracking, updated_at FROM orders
         WHERE status = 'delivered' AND cod_status = 'pending' ORDER BY updated_at LIMIT 300`,
      )
      .all<{
        code: string;
        name: string;
        city: string;
        total: number;
        courier: string;
        tracking: string;
        updated_at: string;
      }>(),
    db
      .prepare(
        `SELECT code, name, total, courier, cod_received_at FROM orders
         WHERE cod_status = 'received' ORDER BY cod_received_at DESC LIMIT 50`,
      )
      .all<{
        code: string;
        name: string;
        total: number;
        courier: string;
        cod_received_at: string;
      }>(),
    db
      .prepare(
        `SELECT COALESCE(NULLIF(courier, ''), 'No courier') AS courier, COUNT(*) AS n, SUM(total) AS value
         FROM orders WHERE status = 'delivered' AND cod_status = 'pending' GROUP BY 1 ORDER BY value DESC`,
      )
      .all<{ courier: string; n: number; value: number }>(),
  ]);
  return { pending: pending.results, received: received.results, byCourier: byCourier.results };
}

export async function markCashReceived(
  actor: string,
  codes: string[],
): Promise<Result<{ total: number }>> {
  if (!codes.length) return { ok: true, total: 0 };
  const db = await getDb();
  const marks = codes.map(() => "?").join(",");
  const sum = await db
    .prepare(
      `SELECT COALESCE(SUM(total), 0) AS t FROM orders WHERE code IN (${marks}) AND status = 'delivered' AND cod_status = 'pending'`,
    )
    .bind(...codes)
    .first<{ t: number }>();
  await db.batch([
    db
      .prepare(
        `UPDATE orders SET cod_status = 'received', cod_received_at = datetime('now')
         WHERE code IN (${marks}) AND status = 'delivered' AND cod_status = 'pending'`,
      )
      .bind(...codes),
    ...codes.map((c) =>
      db
        .prepare(
          "INSERT INTO order_events (order_code, actor, kind, detail) VALUES (?, ?, 'note', 'Cash received from courier')",
        )
        .bind(c, actor),
    ),
    audit(db, actor, "cash.received", codes.join(","), rs(sum?.t ?? 0)),
  ]);
  return { ok: true, total: sum?.t ?? 0 };
}

/* ---------------- Reports ---------------- */

export async function reports(days: number) {
  const db = await getDb();
  const since = `datetime('now', '-${Math.max(1, Math.min(366, Math.round(days)))} days')`;
  // Dates are grouped by the day in Pakistan (UTC+5).
  const day = "date(created_at, '+5 hours')";
  const [daily, products, cities, couriers, totals] = await Promise.all([
    db
      .prepare(
        `SELECT ${day} AS day, COUNT(*) AS orders,
           COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total END), 0) AS value,
           COUNT(CASE WHEN status = 'delivered' THEN 1 END) AS delivered
         FROM orders WHERE created_at >= ${since} GROUP BY 1 ORDER BY 1`,
      )
      .all<{ day: string; orders: number; value: number; delivered: number }>(),
    db
      .prepare(
        `SELECT i.product_id, i.name, SUM(i.qty) AS qty, SUM(i.qty * i.unit_price) AS value
         FROM order_items i JOIN orders o ON o.code = i.order_code
         WHERE o.created_at >= ${since} AND o.status NOT IN ('cancelled')
         GROUP BY i.product_id ORDER BY qty DESC LIMIT 20`,
      )
      .all<{ product_id: string; name: string; qty: number; value: number }>(),
    db
      .prepare(
        `SELECT city, COUNT(*) AS orders,
           COUNT(CASE WHEN status = 'delivered' THEN 1 END) AS delivered,
           COUNT(CASE WHEN status = 'refused' THEN 1 END) AS refused
         FROM orders WHERE created_at >= ${since} AND status <> 'cancelled'
         GROUP BY lower(trim(city)) ORDER BY orders DESC LIMIT 25`,
      )
      .all<{ city: string; orders: number; delivered: number; refused: number }>(),
    db
      .prepare(
        `SELECT COALESCE(NULLIF(courier, ''), 'Not set') AS courier,
           COUNT(CASE WHEN status IN ('shipped', 'delivered', 'refused', 'returned') THEN 1 END) AS shipped,
           COUNT(CASE WHEN status = 'delivered' THEN 1 END) AS delivered,
           COUNT(CASE WHEN status = 'refused' THEN 1 END) AS refused
         FROM orders WHERE created_at >= ${since} GROUP BY 1 ORDER BY shipped DESC`,
      )
      .all<{ courier: string; shipped: number; delivered: number; refused: number }>(),
    db
      .prepare(
        `SELECT COUNT(*) AS orders,
           COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total END), 0) AS value,
           COALESCE(SUM(CASE WHEN status = 'delivered' THEN total END), 0) AS delivered,
           COALESCE(SUM(discount), 0) AS discounts,
           COUNT(CASE WHEN status = 'cancelled' THEN 1 END) AS cancelled,
           COUNT(CASE WHEN status = 'refused' THEN 1 END) AS refused
         FROM orders WHERE created_at >= ${since}`,
      )
      .first<{
        orders: number;
        value: number;
        delivered: number;
        discounts: number;
        cancelled: number;
        refused: number;
      }>(),
  ]);
  return {
    daily: daily.results,
    products: products.results,
    cities: cities.results,
    couriers: couriers.results,
    totals,
  };
}

/** Every order in the period with its items, for the CSV download. */
export async function ordersCsvRows(days: number) {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT o.code, o.created_at, o.status, o.name, o.phone, o.city, o.address, o.subtotal,
         o.discount, o.coupon, o.delivery, o.total, o.courier, o.tracking, o.cod_status, o.flags,
         (SELECT GROUP_CONCAT(i.qty || ' x ' || i.name, '; ') FROM order_items i WHERE i.order_code = o.code) AS items
       FROM orders o WHERE o.created_at >= datetime('now', ?) ORDER BY o.created_at`,
    )
    .bind(`-${Math.max(1, Math.min(3660, Math.round(days)))} days`)
    .all<Record<string, string | number | null>>();
  return results;
}

/* ---------------- Staff ---------------- */

export async function staff() {
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT email, role, active, last_login, created_at FROM staff ORDER BY created_at")
    .all<{
      email: string;
      role: string;
      active: number;
      last_login: string | null;
      created_at: string;
    }>();
  return results;
}

export async function saveStaff(
  actor: string,
  input: { email: string; role: "owner" | "manager" | "packer"; active: boolean },
): Promise<Result> {
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { ok: false, error: "Enter an email address." };
  if (email === actor && (!input.active || input.role !== "owner"))
    return { ok: false, error: "You can't remove your own owner access." };
  const db = await getDb();
  await db.batch([
    db
      .prepare(
        `INSERT INTO staff (email, role, active) VALUES (?, ?, ?)
         ON CONFLICT (email) DO UPDATE SET role = excluded.role, active = excluded.active`,
      )
      .bind(email, input.role, input.active ? 1 : 0),
    // Taking someone off ends their sessions straight away.
    ...(input.active ? [] : [db.prepare("DELETE FROM sessions WHERE email = ?").bind(email)]),
    audit(db, actor, "staff.save", email, `${input.role}${input.active ? "" : " (removed)"}`),
  ]);
  return { ok: true };
}

/* ---------------- Settings ---------------- */

export async function settings() {
  const content = await getSetting<Partial<SiteContent>>("content");
  return {
    content: { ...DEFAULT_CONTENT, ...content } as SiteContent,
    defaults: DEFAULT_CONTENT,
    courier: (await getSetting<CourierSettings>("courier")) ?? { postexPickupCode: "" },
    lastBackup: await getSetting<string>("backup_at"),
  };
}

export async function saveContent(actor: string, content: SiteContent): Promise<Result> {
  const db = await getDb();
  await db.batch([
    setSettingStmt(db, "content", content),
    audit(db, actor, "content.save", "site", ""),
  ]);
  return { ok: true };
}

export async function saveCourierSettings(actor: string, s: CourierSettings): Promise<Result> {
  const db = await getDb();
  await db.batch([
    setSettingStmt(db, "courier", s),
    audit(db, actor, "courier.settings", "postex"),
  ]);
  return { ok: true };
}

/* ---------------- Backups ---------------- */

const BACKUP_TABLES = [
  "products",
  "customers",
  "orders",
  "order_items",
  "order_events",
  "coupons",
  "claims",
  "reviews",
  "stock_alerts",
  "staff",
  "settings",
  "audit_log",
];

/** Every table as JSON. Sign-in codes and sessions are left out on purpose. */
export async function exportAll() {
  const db = await getDb();
  const out: Record<string, Record<string, string | number | null>[]> = {};
  for (const t of BACKUP_TABLES)
    out[t] = (
      await db.prepare(`SELECT * FROM ${t}`).all<Record<string, string | number | null>>()
    ).results;
  return { exportedAt: new Date().toISOString(), tables: out };
}

/**
 * Copies the database to R2 (backups/YYYY-MM-DD.json) once a day. Runs when the admin panel
 * opens, so a day with no visit to the panel has no new backup; D1's own Time Travel also
 * keeps point-in-time history.
 */
export async function dailyBackup(force = false): Promise<Result<{ key: string | null }>> {
  const last = await getSetting<string>("backup_at");
  if (!force && last && Date.now() - new Date(last).getTime() < 20 * 3600_000)
    return { ok: true, key: null };
  const media = await getMedia().catch(() => null);
  if (!media)
    return { ok: false, error: "Photo storage (R2) isn't connected, so backups can't be saved." };
  const data = await exportAll();
  const key = `backups/${data.exportedAt.slice(0, 10)}.json`;
  await media.put(key, JSON.stringify(data), { httpMetadata: { contentType: "application/json" } });
  const db = await getDb();
  await setSettingStmt(db, "backup_at", data.exportedAt).run();
  return { ok: true, key };
}
