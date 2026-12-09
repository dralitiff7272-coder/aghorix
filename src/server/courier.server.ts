// Courier booking and tracking through the PostEx merchant API.
//
// Endpoints and field names follow PostEx's merchant API (v3 create-order, v1 track-order) as
// used by public integrations; they have not been tried against a live PostEx account yet.
// Needs the POSTEX_TOKEN secret, and the pickup address code from the Settings page.
// Other couriers (TCS, Leopards, M&P) are entered by hand on the order.

import { mailSoon } from "./customer-mail.server";
import { getDb, getEnv } from "./env.server";
import {
  getSetting,
  setSettingStmt,
  statusStatements,
  type OrderStatus,
  type Result,
} from "./store.server";

const BASE = "https://api.postex.pk/services/integration/api/order";

export type CourierSettings = { postexPickupCode: string };

async function token() {
  const t = (await getEnv()).POSTEX_TOKEN;
  if (!t) throw new Error("PostEx isn't connected yet (add the POSTEX_TOKEN secret).");
  return t;
}

async function postex<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { token: await token(), "content-type": "application/json", ...init.headers },
  });
  const body = (await res.json().catch(() => ({}))) as {
    statusCode?: string | number;
    statusMessage?: string;
    message?: string;
    dist?: unknown;
  };
  const code = String(body.statusCode ?? res.status);
  if (!res.ok || !["200", "SUCCESS"].includes(code))
    throw new Error(`PostEx: ${body.statusMessage || body.message || `HTTP ${res.status}`}`);
  return body as T;
}

/** Finds the first string field whose name mentions "tracking" anywhere in a response. */
function findTracking(v: unknown): string | null {
  if (!v || typeof v !== "object") return null;
  for (const [k, val] of Object.entries(v)) {
    if (/tracking/i.test(k) && typeof val === "string" && val.trim()) return val.trim();
    const inner = findTracking(val);
    if (inner) return inner;
  }
  return null;
}

/** Cities PostEx delivers to (for matching the customer's city when booking). */
export async function postexCities(): Promise<string[]> {
  const body = await postex<{ dist?: { operationalCityName?: string }[] }>(
    "/v2/get-operational-city?operationalCityType=delivery",
  );
  return (body.dist ?? [])
    .map((c) => c.operationalCityName ?? "")
    .filter(Boolean)
    .sort();
}

/** Books a confirmed or packed order with PostEx and saves the tracking number. */
export async function bookPostex(
  actor: string,
  code: string,
  city: string,
): Promise<Result<{ tracking: string }>> {
  const db = await getDb();
  const o = await db.prepare("SELECT * FROM orders WHERE code = ?").bind(code).first<{
    status: OrderStatus;
    name: string;
    phone: string;
    address: string;
    total: number;
    notes: string;
    tracking: string;
  }>();
  if (!o) return { ok: false, error: "Order not found." };
  if (o.tracking) return { ok: false, error: "This order already has a tracking number." };
  if (o.status !== "confirmed" && o.status !== "packed")
    return { ok: false, error: "Confirm the order before booking the courier." };
  const items = await db
    .prepare("SELECT name, qty FROM order_items WHERE order_code = ?")
    .bind(code)
    .all<{ name: string; qty: number }>();
  const settings = await getSetting<CourierSettings>("courier");
  try {
    const body = await postex<unknown>("/v3/create-order", {
      method: "POST",
      body: JSON.stringify({
        orderRefNumber: code,
        invoicePayment: String(o.total),
        customerName: o.name,
        customerPhone: o.phone,
        deliveryAddress: o.address,
        cityName: city,
        invoiceDivision: 1,
        items: items.results.reduce((n, i) => n + i.qty, 0),
        orderDetail: items.results.map((i) => `${i.qty} x ${i.name}`).join(", "),
        orderType: "Normal",
        transactionNotes: o.notes || "Handle with care. Watch.",
        ...(settings?.postexPickupCode ? { pickupAddressCode: settings.postexPickupCode } : {}),
      }),
    });
    const tracking = findTracking(body);
    if (!tracking)
      return {
        ok: false,
        error: "PostEx accepted the order but sent no tracking number. Check the PostEx portal.",
      };
    await db.batch([
      db
        .prepare(
          "UPDATE orders SET courier = 'PostEx', tracking = ?, booked_via_api = 1, courier_status = 'Booked', updated_at = datetime('now') WHERE code = ?",
        )
        .bind(tracking, code),
      db
        .prepare(
          "INSERT INTO order_events (order_code, actor, kind, detail) VALUES (?, ?, 'courier', ?)",
        )
        .bind(code, actor, `Booked with PostEx · ${tracking} · ${city}`),
    ]);
    return { ok: true, tracking };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "PostEx booking failed." };
  }
}

/** The PostEx airway bill (shipping label) as a PDF, base64-encoded. */
export async function postexLabel(trackings: string[]): Promise<Result<{ pdf: string }>> {
  try {
    const res = await fetch(
      `${BASE}/v1/get-invoice?trackingNumbers=${encodeURIComponent(trackings.slice(0, 10).join(","))}`,
      { headers: { token: await token() } },
    );
    if (!res.ok) return { ok: false, error: `PostEx label: HTTP ${res.status}` };
    const bytes = new Uint8Array(await res.arrayBuffer());
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000)
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { ok: true, pdf: btoa(bin) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't get the label." };
  }
}

/** PostEx status codes (from its tracking history) and what they mean for the order. */
const POSTEX_CODES: Record<string, { text: string; to?: OrderStatus }> = {
  "0001": { text: "At merchant's warehouse" },
  "0003": { text: "At PostEx warehouse" },
  "0004": { text: "Out for delivery" },
  "0005": { text: "Delivered", to: "delivered" },
  "0002": { text: "Returned", to: "refused" },
  "0006": { text: "Returned", to: "refused" },
  "0007": { text: "Returned", to: "refused" },
  "0008": { text: "Delivery under review" },
  "0013": { text: "Delivery attempted" },
};

type TrackBody = {
  dist?: {
    transactionStatus?: string;
    transactionStatusHistory?: {
      transactionStatusMessage?: string;
      transactionStatusMessageCode?: string;
    }[];
  };
};

/**
 * Checks every shipped PostEx parcel and moves orders to Delivered or Refused when PostEx says
 * so. Runs when the admin presses "Update tracking", and on its own at most every 3 hours
 * when the admin panel is opened.
 */
export async function syncTracking(
  actor = "courier-sync",
  force = false,
): Promise<Result<{ checked: number; changed: number }>> {
  const env = await getEnv();
  if (!env.POSTEX_TOKEN) return { ok: true, checked: 0, changed: 0 };
  const db = await getDb();
  if (!force) {
    const last = await getSetting<string>("tracking_synced_at");
    if (last && Date.now() - new Date(last).getTime() < 3 * 3600_000)
      return { ok: true, checked: 0, changed: 0 };
  }
  await setSettingStmt(db, "tracking_synced_at", new Date().toISOString()).run();
  const { results } = await db
    .prepare(
      "SELECT code, status, stock_taken, tracking FROM orders WHERE status = 'shipped' AND courier = 'PostEx' AND tracking <> '' LIMIT 50",
    )
    .all<{ code: string; status: OrderStatus; stock_taken: number; tracking: string }>();
  let changed = 0;
  for (const o of results) {
    try {
      const body = await postex<TrackBody>(`/v1/track-order/${encodeURIComponent(o.tracking)}`);
      const hist = body.dist?.transactionStatusHistory ?? [];
      const lastCode = hist.at(-1)?.transactionStatusMessageCode ?? "";
      const known = POSTEX_CODES[lastCode];
      const text =
        known?.text || body.dist?.transactionStatus || hist.at(-1)?.transactionStatusMessage || "";
      const st = [
        db
          .prepare(
            "UPDATE orders SET courier_status = ?, tracking_synced_at = datetime('now') WHERE code = ?",
          )
          .bind(text.slice(0, 80), o.code),
      ];
      if (known?.to) {
        st.push(...statusStatements(db, o.code, actor, o, known.to, `PostEx: ${known.text}`));
        changed++;
      }
      await db.batch(st);
      // Tell the customer when the rider has the parcel, and when it's delivered.
      if (lastCode === "0004") await mailSoon(o.code, "out");
      if (known?.to === "delivered") await mailSoon(o.code, "delivered");
    } catch (e) {
      console.error(`[courier] tracking ${o.tracking} failed`, e);
    }
  }
  return { ok: true, checked: results.length, changed };
}
