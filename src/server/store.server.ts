// Store logic on the server: the live catalogue, site settings, placing orders, and the order
// and customer pages of the admin panel. Prices are always worked out here from the catalogue
// and the admin's changes, never taken from the browser.

import { getRequestHeader } from "@tanstack/react-start/server";

import {
  DEFAULT_CONTENT,
  type ApprovedReview,
  type SiteContent,
} from "@/components/aghorix/shop-content";
import { WATCHES, baseWatch, type CataloguePatch } from "@/components/aghorix/watches";
import { getDb, getEnv, type D1Database, type D1PreparedStatement } from "./env.server";
import { sendMail } from "./mail.server";

/* ---------------- Shared ---------------- */

export const STATUSES = [
  "new",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "refused",
  "returned",
] as const;
export type OrderStatus = (typeof STATUSES)[number];

/** Where an order can go next. Cancelled, refused and returned are final. */
export const NEXT: Record<OrderStatus, OrderStatus[]> = {
  new: ["confirmed", "cancelled"],
  confirmed: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered", "refused", "returned"],
  delivered: ["returned"],
  cancelled: [],
  refused: [],
  returned: [],
};
/** Moving into these puts any held stock back on the shelf. */
const RESTOCK: OrderStatus[] = ["cancelled", "refused", "returned"];

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** 03XXXXXXXXX from any common Pakistani mobile format, or null. */
export function normalisePhone(raw: string): string | null {
  const d = raw.replace(/[\s\-()]/g, "");
  const m = d.match(/^(?:\+92|0092|92|0)?(3\d{9})$/);
  return m ? `0${m[1]}` : null;
}

const CODE_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
function orderCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `AG-${Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("")}`;
}

export const audit = (db: D1Database, actor: string, action: string, target: string, detail = "") =>
  db
    .prepare("INSERT INTO audit_log (actor, action, target, detail) VALUES (?, ?, ?, ?)")
    .bind(actor, action, target, detail.slice(0, 2000));

export const rs = (n: number) => `Rs ${n.toLocaleString("en-IN")}`;

/* ---------------- Settings ---------------- */

export async function getSetting<T>(key: string): Promise<T | null> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT value FROM settings WHERE key = ?")
    .bind(key)
    .first<{ value: string }>();
  if (!row) return null;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return null;
  }
}

export const setSettingStmt = (db: D1Database, key: string, value: unknown) =>
  db
    .prepare(
      `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
    )
    .bind(key, JSON.stringify(value));

export async function siteContent(): Promise<SiteContent> {
  const saved = await getSetting<Partial<SiteContent>>("content");
  return { ...DEFAULT_CONTENT, ...saved };
}

function deliveryFee(content: SiteContent, amount: number) {
  const { fee, freeOver } = content.delivery ?? { fee: 0, freeOver: 0 };
  return fee > 0 && !(freeOver > 0 && amount >= freeOver) ? fee : 0;
}

/* ---------------- Catalogue ---------------- */

export type ProductRow = {
  id: string;
  price: number | null;
  stock: number | null;
  hidden: number;
  badge: string | null;
  name: string | null;
  family: string | null;
  gender: string | null;
  tagline: string | null;
  description: string | null;
  specs: string | null;
  images: string | null;
  sort: number | null;
  custom: number;
};

export async function productRows(): Promise<Map<string, ProductRow>> {
  const db = await getDb();
  const { results } = await db.prepare("SELECT * FROM products").all<ProductRow>();
  return new Map(results.map((r) => [r.id, r]));
}

export const parseJson = <T>(s: string | null): T | undefined => {
  if (!s) return undefined;
  try {
    return JSON.parse(s) as T;
  } catch {
    return undefined;
  }
};

export const toPatch = (r: ProductRow): CataloguePatch => ({
  id: r.id,
  custom: r.custom === 1,
  name: r.name ?? undefined,
  family: r.family ?? undefined,
  gender: r.gender ?? undefined,
  price: r.price ?? undefined,
  tagline: r.tagline ?? undefined,
  description: r.description ?? undefined,
  specs: parseJson(r.specs),
  images: parseJson(r.images),
  badge: r.badge,
  sort: r.sort ?? undefined,
  soldOut: r.stock !== null && r.stock <= 0,
  hidden: r.hidden === 1,
});

/** A watch as it is sold right now (name and price), or null if it can't be ordered. */
export function sellable(id: string, row: ProductRow | undefined) {
  if (row?.hidden === 1) return null;
  const base = baseWatch(id);
  if (base) return { name: row?.name || base.name, price: row?.price ?? base.price };
  if (row?.custom === 1 && row.name && row.price != null && parseJson<string[]>(row.images)?.length)
    return { name: row.name, price: row.price };
  return null;
}

export type ShopData = {
  catalogue: CataloguePatch[];
  content: Partial<SiteContent> | null;
  reviews: ApprovedReview[];
};

/** Everything the shop pages need from the database, in one read. */
export async function shopData(): Promise<ShopData> {
  const db = await getDb();
  const [rows, content, reviews] = await Promise.all([
    productRows(),
    getSetting<Partial<SiteContent>>("content"),
    db
      .prepare(
        "SELECT name, city, product_id, text, rating FROM reviews WHERE status = 'approved' ORDER BY created_at DESC LIMIT 12",
      )
      .all<{ name: string; city: string; product_id: string; text: string; rating: number }>(),
  ]);
  return {
    catalogue: [...rows.values()].map(toPatch),
    content,
    reviews: reviews.results.map((r) => ({
      name: r.name,
      city: r.city,
      watch: r.product_id,
      text: r.text,
      rating: r.rating,
    })),
  };
}

/* ---------------- Coupons ---------------- */

type CouponRow = {
  code: string;
  kind: "percent" | "fixed";
  value: number;
  min_total: number;
  max_uses: number | null;
  used: number;
  expires_at: string | null;
  active: number;
};

/** The discount a coupon gives on `subtotal`, or why it can't be used. */
export async function priceCoupon(
  raw: string,
  subtotal: number,
): Promise<Result<{ code: string; discount: number; label: string }>> {
  const code = raw.trim().toUpperCase();
  const db = await getDb();
  const c = await db.prepare("SELECT * FROM coupons WHERE code = ?").bind(code).first<CouponRow>();
  if (!c || c.active !== 1) return { ok: false, error: "That code isn't valid." };
  if (c.expires_at && new Date(`${c.expires_at.replace(" ", "T")}Z`) < new Date())
    return { ok: false, error: "That code has expired." };
  if (c.max_uses != null && c.used >= c.max_uses)
    return { ok: false, error: "That code has been fully used." };
  if (subtotal < c.min_total)
    return { ok: false, error: `That code works on orders of ${rs(c.min_total)} or more.` };
  const discount = Math.min(
    subtotal,
    c.kind === "percent" ? Math.round((subtotal * Math.min(c.value, 90)) / 100) : c.value,
  );
  const label = c.kind === "percent" ? `${c.value}% off` : `${rs(c.value)} off`;
  return { ok: true, code, discount, label };
}

/** Prices a cart the way placeOrder will, for the coupon and delivery preview at checkout. */
export async function quote(items: { id: string; qty: number }[], coupon: string) {
  const rows = await productRows();
  let subtotal = 0;
  for (const it of items) {
    const s = sellable(it.id, rows.get(it.id));
    if (s) subtotal += s.price * Math.min(9, it.qty);
  }
  const c = coupon.trim() ? await priceCoupon(coupon, subtotal) : null;
  const discount = c?.ok ? c.discount : 0;
  const delivery = deliveryFee(await siteContent(), subtotal - discount);
  return {
    subtotal,
    discount,
    delivery,
    total: subtotal - discount + delivery,
    coupon: c?.ok ? { code: c.code, label: c.label } : null,
    error: c && !c.ok ? c.error : null,
  };
}

/* ---------------- Public: placing an order ---------------- */

export type OrderInput = {
  items: { id: string; qty: number }[];
  name: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  gift: boolean;
  giftNote: string;
  recipientName: string;
  recipientPhone: string;
  hidePrices: boolean;
  notes: string;
  coupon?: string | undefined;
  turnstileToken?: string | undefined;
};

export type OrderLine = { id: string; name: string; qty: number; price: number };
export type OrderResult =
  | {
      ok: true;
      code: string;
      subtotal: number;
      discount: number;
      delivery: number;
      total: number;
      lines: OrderLine[];
    }
  | { ok: false; error: string; soldOut?: string[] };

async function passesTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  const { TURNSTILE_SECRET } = await getEnv();
  if (!TURNSTILE_SECRET) return true; // Bot check not set up yet.
  if (!token) return false;
  const form = new FormData();
  form.append("secret", TURNSTILE_SECRET);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
  });
  const out = (await res.json().catch(() => ({}))) as { success?: boolean };
  return out.success === true;
}

/** Shortest delivery address accepted; the checkout form uses the same rule. */
const MIN_ADDRESS = 6;

export async function placeOrder(input: OrderInput): Promise<OrderResult> {
  const db = await getDb();
  const ip = getRequestHeader("cf-connecting-ip") ?? "";
  if (!input.name.trim()) return { ok: false, error: "Enter your full name." };
  if (!input.city.trim()) return { ok: false, error: "Enter your city." };
  if (input.address.trim().length < MIN_ADDRESS)
    return { ok: false, error: "Enter the full delivery address, with house and street." };
  const phone = normalisePhone(input.phone);
  if (!phone)
    return { ok: false, error: "Enter a Pakistani mobile number, for example 0300 1234567." };
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120)
    return { ok: false, error: "Enter your email address, for example name@gmail.com." };

  if (!(await passesTurnstile(input.turnstileToken, ip)))
    return {
      ok: false,
      error: "We couldn't check that this order is from a person. Please try again.",
    };

  // Rate limits: a real customer rarely places more than a couple of orders an hour.
  const recent = await db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM orders WHERE phone = ?1 AND created_at > datetime('now', '-1 hour')) AS byPhone,
         (SELECT COUNT(*) FROM orders WHERE ?2 <> '' AND ip = ?2 AND created_at > datetime('now', '-1 hour')) AS byIp`,
    )
    .bind(phone, ip)
    .first<{ byPhone: number; byIp: number }>();
  if ((recent?.byPhone ?? 0) >= 3 || (recent?.byIp ?? 0) >= 6)
    return {
      ok: false,
      error:
        "You've placed several orders in the last hour. Message us on WhatsApp and we'll help.",
    };

  // Price every line from the catalogue plus the admin's changes.
  const rows = await productRows();
  const merged = new Map<string, number>();
  for (const it of input.items) merged.set(it.id, Math.min(9, (merged.get(it.id) ?? 0) + it.qty));
  const lines: OrderLine[] = [];
  const soldOut: string[] = [];
  for (const [id, qty] of merged) {
    const row = rows.get(id);
    const s = sellable(id, row);
    if (!s) return { ok: false, error: "A watch in your cart is no longer available." };
    if (row?.stock != null && row.stock < qty) soldOut.push(s.name);
    lines.push({ id, name: s.name, qty, price: s.price });
  }
  if (!lines.length) return { ok: false, error: "Your cart is empty." };
  if (soldOut.length)
    return {
      ok: false,
      soldOut,
      error: `Sorry, ${soldOut.join(" and ")} ${soldOut.length > 1 ? "are" : "is"} sold out or low on stock. Remove ${soldOut.length > 1 ? "them" : "it"} or lower the quantity.`,
    };
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);

  let coupon = "";
  let discount = 0;
  if (input.coupon?.trim()) {
    const c = await priceCoupon(input.coupon, subtotal);
    if (!c.ok) return { ok: false, error: `Coupon: ${c.error}` };
    coupon = c.code;
    discount = c.discount;
  }
  const delivery = deliveryFee(await siteContent(), subtotal - discount);
  const total = subtotal - discount + delivery;

  // Flags for the admin: COD orders from people who refused before, or a second open order.
  const history = await db
    .prepare(
      `SELECT
         (SELECT blocked FROM customers WHERE phone = ?1) AS blocked,
         (SELECT COUNT(*) FROM orders WHERE phone = ?1 AND status = 'refused') AS refused,
         (SELECT COUNT(*) FROM orders WHERE phone = ?1 AND status IN ('new', 'confirmed')
            AND created_at > datetime('now', '-1 day')) AS open`,
    )
    .bind(phone)
    .first<{ blocked: number | null; refused: number; open: number }>();
  const flags = [
    history?.blocked === 1 && "blocked",
    (history?.refused ?? 0) > 0 && "repeat-refuser",
    (history?.open ?? 0) > 0 && "duplicate",
  ].filter(Boolean);

  const code = orderCode();
  const tracked = lines.filter((l) => rows.get(l.id)?.stock != null);
  const clip = (s: string, n: number) => s.trim().slice(0, n);
  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO customers (phone, name, city) VALUES (?, ?, ?)
         ON CONFLICT (phone) DO UPDATE SET name = excluded.name, city = excluded.city, updated_at = datetime('now')`,
      )
      .bind(phone, clip(input.name, 80), clip(input.city, 60)),
    db
      .prepare(
        `INSERT INTO orders (code, name, phone, email, city, address, gift, gift_note, recipient_name,
           recipient_phone, hide_prices, notes, subtotal, delivery, total, flags, stock_taken, ip,
           coupon, discount)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        code,
        clip(input.name, 80),
        phone,
        email,
        clip(input.city, 60),
        clip(input.address, 400),
        input.gift ? 1 : 0,
        input.gift ? clip(input.giftNote, 300) : "",
        input.gift ? clip(input.recipientName, 80) : "",
        input.gift ? (normalisePhone(input.recipientPhone) ?? "") : "",
        input.gift && input.hidePrices ? 1 : 0,
        clip(input.notes, 500),
        subtotal,
        delivery,
        total,
        flags.join(","),
        tracked.length ? 1 : 0,
        ip,
        coupon,
        discount,
      ),
    ...lines.map((l) =>
      db
        .prepare(
          "INSERT INTO order_items (order_code, product_id, name, unit_price, qty) VALUES (?, ?, ?, ?, ?)",
        )
        .bind(code, l.id, l.name, l.price, l.qty),
    ),
    ...tracked.map((l) =>
      db
        .prepare(
          "UPDATE products SET stock = stock - ?, updated_at = datetime('now') WHERE id = ? AND stock IS NOT NULL",
        )
        .bind(l.qty, l.id),
    ),
    ...(coupon
      ? [db.prepare("UPDATE coupons SET used = used + 1 WHERE code = ?").bind(coupon)]
      : []),
    db
      .prepare(
        "INSERT INTO order_events (order_code, actor, kind, detail) VALUES (?, 'customer', 'placed', ?)",
      )
      .bind(code, flags.length ? `Flags: ${flags.join(", ")}` : ""),
  ];
  await db.batch(statements);

  // The alert must never hold up the customer for long.
  const alert = sendMail(
    `New order ${code}: ${lines.length} item${lines.length > 1 ? "s" : ""}, ${rs(total)}${flags.length ? ` [${flags.join(", ")}]` : ""}`,
    [
      `Order ${code}`,
      ...lines.map((l) => `${l.qty} × ${l.name}  ${rs(l.price * l.qty)}`),
      discount ? `Coupon ${coupon}: −${rs(discount)}` : "",
      delivery ? `Delivery: ${rs(delivery)}` : "",
      `Total: ${rs(total)} (Cash on Delivery)`,
      "",
      `${input.name.trim()}  ${phone}  ${email}`,
      `${input.address.trim()}, ${input.city.trim()}`,
      input.notes.trim() ? `Notes: ${input.notes.trim()}` : "",
      flags.length ? `Flags: ${flags.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
  ).catch((e) => console.error("[mail] order alert failed", e));
  const { mailCustomer } = await import("./customer-mail.server");
  await Promise.race([
    Promise.all([alert, mailCustomer(code, "placed")]),
    new Promise((r) => setTimeout(r, 7000)),
  ]);

  return { ok: true, code, subtotal, discount, delivery, total, lines };
}

/* ---------------- Public: tracking page ---------------- */

/** An order as its customer may see it: needs the order number and the phone it was placed with. */
export async function trackOrder(rawCode: string, rawPhone: string) {
  const db = await getDb();
  const code = rawCode.trim().toUpperCase();
  const phone = normalisePhone(rawPhone);
  if (!phone) return null;
  const o = await db
    .prepare(
      `SELECT code, status, name, city, total, courier, tracking, courier_status, created_at, updated_at
       FROM orders WHERE code = ? AND phone = ?`,
    )
    .bind(code, phone)
    .first<{
      code: string;
      status: OrderStatus;
      name: string;
      city: string;
      total: number;
      courier: string;
      tracking: string;
      courier_status: string;
      created_at: string;
      updated_at: string;
    }>();
  if (!o) return null;
  const [items, events, claims, reviews] = await Promise.all([
    db
      .prepare("SELECT product_id, name, qty FROM order_items WHERE order_code = ?")
      .bind(code)
      .all<{ product_id: string; name: string; qty: number }>(),
    db
      .prepare(
        "SELECT at, detail FROM order_events WHERE order_code = ? AND kind = 'status' ORDER BY id",
      )
      .bind(code)
      .all<{ at: string; detail: string }>(),
    db
      .prepare("SELECT kind, status, created_at FROM claims WHERE order_code = ? ORDER BY id")
      .bind(code)
      .all<{ kind: string; status: string; created_at: string }>(),
    db
      .prepare("SELECT product_id FROM reviews WHERE order_code = ?")
      .bind(code)
      .all<{ product_id: string }>(),
  ]);
  const deliveredEvent = [...events.results].reverse().find((e) => e.detail.includes("delivered"));
  return {
    order: { ...o, name: o.name.split(" ")[0] ?? "" },
    items: items.results,
    statusTimes: events.results,
    claims: claims.results,
    reviewed: reviews.results.map((r) => r.product_id),
    deliveredAt: o.status === "delivered" ? (deliveredEvent?.at ?? o.updated_at) : null,
  };
}

/* ---------------- Admin: orders ---------------- */

export type OrderRow = {
  code: string;
  status: OrderStatus;
  name: string;
  phone: string;
  email: string;
  mailed: string; // order emails already sent: placed, shipped, out, delivered
  city: string;
  address: string;
  gift: number;
  gift_note: string;
  recipient_name: string;
  recipient_phone: string;
  hide_prices: number;
  notes: string;
  subtotal: number;
  discount: number;
  coupon: string;
  delivery: number;
  total: number;
  flags: string;
  courier: string;
  tracking: string;
  courier_status: string;
  booked_via_api: number;
  cod_status: string;
  cod_received_at: string | null;
  created_at: string;
  updated_at: string;
  items: string; // "2 × Nova Classic, 1 × Azure Facet"
};

const PK_MIDNIGHT = "datetime('now', '+5 hours', 'start of day', '-5 hours')";

export async function overview() {
  const db = await getDb();
  const [counts, today, month, lowStock, claims, reviews, cash] = await Promise.all([
    db
      .prepare("SELECT status, COUNT(*) AS n FROM orders GROUP BY status")
      .all<{ status: OrderStatus; n: number }>(),
    db
      .prepare(
        `SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS value FROM orders
         WHERE created_at >= ${PK_MIDNIGHT} AND status <> 'cancelled'`,
      )
      .first<{ orders: number; value: number }>(),
    db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN status = 'delivered' THEN total END), 0) AS delivered,
           COUNT(CASE WHEN status = 'delivered' THEN 1 END) AS deliveredCount,
           COUNT(CASE WHEN status = 'refused' THEN 1 END) AS refusedCount
         FROM orders WHERE created_at >= datetime('now', '-30 days')`,
      )
      .first<{ delivered: number; deliveredCount: number; refusedCount: number }>(),
    db
      .prepare(
        "SELECT id, stock, name FROM products WHERE stock IS NOT NULL AND stock <= 2 AND hidden = 0",
      )
      .all<{ id: string; stock: number; name: string | null }>(),
    db
      .prepare("SELECT COUNT(*) AS n FROM claims WHERE status IN ('requested', 'approved')")
      .first<{ n: number }>(),
    db.prepare("SELECT COUNT(*) AS n FROM reviews WHERE status = 'pending'").first<{ n: number }>(),
    db
      .prepare(
        "SELECT COUNT(*) AS n, COALESCE(SUM(total), 0) AS value FROM orders WHERE status = 'delivered' AND cod_status = 'pending'",
      )
      .first<{ n: number; value: number }>(),
  ]);
  return {
    counts: Object.fromEntries(counts.results.map((r) => [r.status, r.n])) as Partial<
      Record<OrderStatus, number>
    >,
    today: today ?? { orders: 0, value: 0 },
    month: month ?? { delivered: 0, deliveredCount: 0, refusedCount: 0 },
    lowStock: lowStock.results.map((r) => ({
      id: r.id,
      name: r.name || WATCHES.find((w) => w.id === r.id)?.name || r.id,
      stock: r.stock,
    })),
    openClaims: claims?.n ?? 0,
    pendingReviews: reviews?.n ?? 0,
    cashOwed: cash ?? { n: 0, value: 0 },
  };
}

export async function listOrders(opts: {
  status?: OrderStatus | "flagged" | undefined;
  q?: string | undefined;
  page: number;
}) {
  const db = await getDb();
  const where: string[] = [];
  const args: unknown[] = [];
  if (opts.status === "flagged") where.push("o.flags <> '' AND o.status IN ('new', 'confirmed')");
  else if (opts.status) {
    where.push("o.status = ?");
    args.push(opts.status);
  }
  const q = opts.q?.trim();
  if (q) {
    const phone = normalisePhone(q);
    where.push(
      "(o.code LIKE ? OR o.name LIKE ? OR o.city LIKE ? OR o.phone = ? OR o.tracking = ?)",
    );
    args.push(`%${q.toUpperCase()}%`, `%${q}%`, `%${q}%`, phone ?? q, q);
  }
  const size = 25;
  const { results } = await db
    .prepare(
      `SELECT o.*, (SELECT GROUP_CONCAT(i.qty || ' × ' || i.name, ', ') FROM order_items i WHERE i.order_code = o.code) AS items
       FROM orders o ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
       ORDER BY o.created_at DESC LIMIT ${size + 1} OFFSET ${Math.max(0, opts.page) * size}`,
    )
    .bind(...args)
    .all<OrderRow>();
  return { orders: results.slice(0, size), more: results.length > size };
}

export type OrderLineRow = {
  order_code: string;
  product_id: string;
  name: string;
  unit_price: number;
  qty: number;
};

/** Full orders with their lines, for printing invoices and packing slips. */
export async function ordersByCode(codes: string[]) {
  if (!codes.length) return [];
  const db = await getDb();
  const marks = codes.map(() => "?").join(",");
  const [orders, items] = await Promise.all([
    db
      .prepare(`SELECT * FROM orders WHERE code IN (${marks}) ORDER BY created_at`)
      .bind(...codes)
      .all<Omit<OrderRow, "items">>(),
    db
      .prepare(
        `SELECT order_code, product_id, name, unit_price, qty FROM order_items WHERE order_code IN (${marks})`,
      )
      .bind(...codes)
      .all<OrderLineRow>(),
  ]);
  return orders.results.map((o) => ({
    ...o,
    lines: items.results.filter((i) => i.order_code === o.code),
  }));
}

export async function orderDetail(code: string) {
  const db = await getDb();
  const order = await db
    .prepare("SELECT * FROM orders WHERE code = ?")
    .bind(code)
    .first<Omit<OrderRow, "items">>();
  if (!order) return null;
  const [items, events, customer, stats, claims] = await Promise.all([
    db
      .prepare("SELECT product_id, name, unit_price, qty FROM order_items WHERE order_code = ?")
      .bind(code)
      .all<{ product_id: string; name: string; unit_price: number; qty: number }>(),
    db
      .prepare("SELECT at, actor, kind, detail FROM order_events WHERE order_code = ? ORDER BY id")
      .bind(code)
      .all<{ at: string; actor: string; kind: string; detail: string }>(),
    db
      .prepare("SELECT blocked, block_reason, notes FROM customers WHERE phone = ?")
      .bind(order.phone)
      .first<{ blocked: number; block_reason: string; notes: string }>(),
    db
      .prepare(
        `SELECT COUNT(*) AS orders,
           COUNT(CASE WHEN status = 'delivered' THEN 1 END) AS delivered,
           COUNT(CASE WHEN status = 'refused' THEN 1 END) AS refused
         FROM orders WHERE phone = ?`,
      )
      .bind(order.phone)
      .first<{ orders: number; delivered: number; refused: number }>(),
    db
      .prepare("SELECT id, kind, status FROM claims WHERE order_code = ? ORDER BY id")
      .bind(code)
      .all<{ id: number; kind: string; status: string }>(),
  ]);
  return {
    order,
    items: items.results,
    events: events.results,
    claims: claims.results,
    customer: {
      blocked: customer?.blocked === 1,
      reason: customer?.block_reason ?? "",
      orders: stats?.orders ?? 0,
      delivered: stats?.delivered ?? 0,
      refused: stats?.refused ?? 0,
    },
    next: NEXT[order.status],
  };
}

/** Packers may only move an order along the packing line. */
export const PACKER_MOVES: OrderStatus[] = ["packed", "shipped"];

/** Statements that move an order to `to`, putting held stock back when it ends unsold. */
export function statusStatements(
  db: D1Database,
  code: string,
  actor: string,
  order: { status: OrderStatus; stock_taken: number },
  to: OrderStatus,
  why = "",
): D1PreparedStatement[] {
  const restock = RESTOCK.includes(to) && order.stock_taken === 1;
  const st = [
    db
      .prepare(
        `UPDATE orders SET status = ?, ${restock ? "stock_taken = 0," : ""} updated_at = datetime('now') WHERE code = ? AND status = ?`,
      )
      .bind(to, code, order.status),
    db
      .prepare(
        "INSERT INTO order_events (order_code, actor, kind, detail) VALUES (?, ?, 'status', ?)",
      )
      .bind(
        code,
        actor,
        `${order.status} → ${to}${restock ? " (stock returned)" : ""}${why ? ` · ${why}` : ""}`,
      ),
  ];
  if (restock)
    st.push(
      db
        .prepare(
          `UPDATE products SET stock = stock + (SELECT COALESCE(SUM(qty), 0) FROM order_items
             WHERE order_code = ? AND product_id = products.id), updated_at = datetime('now')
           WHERE stock IS NOT NULL AND id IN (SELECT product_id FROM order_items WHERE order_code = ?)`,
        )
        .bind(code, code),
    );
  return st;
}

export async function updateOrder(
  actor: string,
  input: {
    code: string;
    status?: OrderStatus | undefined;
    courier?: string | undefined;
    tracking?: string | undefined;
    note?: string | undefined;
  },
  opts: { allowedMoves?: OrderStatus[] } = {},
): Promise<Result> {
  const db = await getDb();
  const order = await db
    .prepare("SELECT status, stock_taken, courier, tracking FROM orders WHERE code = ?")
    .bind(input.code)
    .first<{ status: OrderStatus; stock_taken: number; courier: string; tracking: string }>();
  if (!order) return { ok: false, error: "Order not found." };
  const st: D1PreparedStatement[] = [];
  const event = (kind: string, detail: string) =>
    db
      .prepare("INSERT INTO order_events (order_code, actor, kind, detail) VALUES (?, ?, ?, ?)")
      .bind(input.code, actor, kind, detail);

  if (input.status && input.status !== order.status) {
    if (!NEXT[order.status].includes(input.status))
      return {
        ok: false,
        error: `An order that is ${order.status} can't be marked ${input.status}.`,
      };
    if (opts.allowedMoves && !opts.allowedMoves.includes(input.status))
      return { ok: false, error: "Your role can't make that change." };
    st.push(...statusStatements(db, input.code, actor, order, input.status));
  }
  const courier = input.courier?.trim().slice(0, 40);
  const tracking = input.tracking?.trim().slice(0, 60);
  if (
    (courier !== undefined && courier !== order.courier) ||
    (tracking !== undefined && tracking !== order.tracking)
  ) {
    st.push(
      db
        .prepare(
          "UPDATE orders SET courier = ?, tracking = ?, updated_at = datetime('now') WHERE code = ?",
        )
        .bind(courier ?? order.courier, tracking ?? order.tracking, input.code),
      event(
        "courier",
        [courier ?? order.courier, tracking ?? order.tracking].filter(Boolean).join(" · "),
      ),
    );
  }
  const note = input.note?.trim().slice(0, 1000);
  if (note) st.push(event("note", note));
  if (st.length) await db.batch(st);
  if (input.status === "shipped" || input.status === "delivered") {
    const { mailSoon } = await import("./customer-mail.server");
    await mailSoon(input.code, input.status);
  }
  return { ok: true };
}

/* ---------------- Admin: customers ---------------- */

export async function customers(opts: { q?: string | undefined; blockedOnly: boolean }) {
  const db = await getDb();
  const where: string[] = [];
  const args: unknown[] = [];
  if (opts.blockedOnly) where.push("c.blocked = 1");
  const q = opts.q?.trim();
  if (q) {
    where.push("(c.phone = ? OR c.name LIKE ? OR c.city LIKE ?)");
    args.push(normalisePhone(q) ?? q, `%${q}%`, `%${q}%`);
  }
  const { results } = await db
    .prepare(
      `SELECT c.phone, c.name, c.city, c.blocked, c.block_reason, c.created_at,
         (SELECT COUNT(*) FROM orders o WHERE o.phone = c.phone) AS orders,
         (SELECT COUNT(*) FROM orders o WHERE o.phone = c.phone AND o.status = 'delivered') AS delivered,
         (SELECT COUNT(*) FROM orders o WHERE o.phone = c.phone AND o.status = 'refused') AS refused,
         (SELECT COALESCE(SUM(total), 0) FROM orders o WHERE o.phone = c.phone AND o.status = 'delivered') AS spent
       FROM customers c ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
       ORDER BY c.updated_at DESC LIMIT 100`,
    )
    .bind(...args)
    .all<{
      phone: string;
      name: string;
      city: string;
      blocked: number;
      block_reason: string;
      created_at: string;
      orders: number;
      delivered: number;
      refused: number;
      spent: number;
    }>();
  return results;
}

export async function setBlocked(
  actor: string,
  input: { phone: string; blocked: boolean; reason: string },
): Promise<Result> {
  const phone = normalisePhone(input.phone);
  if (!phone) return { ok: false, error: "Enter a Pakistani mobile number." };
  const db = await getDb();
  const reason = input.blocked ? input.reason.trim().slice(0, 200) : "";
  await db.batch([
    db
      .prepare(
        `INSERT INTO customers (phone, blocked, block_reason) VALUES (?, ?, ?)
         ON CONFLICT (phone) DO UPDATE SET blocked = excluded.blocked, block_reason = excluded.block_reason,
           updated_at = datetime('now')`,
      )
      .bind(phone, input.blocked ? 1 : 0, reason),
    audit(db, actor, input.blocked ? "customer.block" : "customer.unblock", phone, reason),
  ]);
  return { ok: true };
}

export async function auditLog() {
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT at, actor, action, target, detail FROM audit_log ORDER BY id DESC LIMIT 200")
    .all<{ at: string; actor: string; action: string; target: string; detail: string }>();
  return results;
}
