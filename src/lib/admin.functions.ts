// Server functions behind the admin panel. Every handler checks the signed-in admin and their
// role first (see src/server/admin-auth.server.ts), so they are closed to everyone else.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { Perm } from "@/server/admin-auth.server";

const STATUS = z.enum([
  "new",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "refused",
  "returned",
]);

async function admin(perm: Perm = "orders") {
  const { requireAdmin } = await import("@/server/admin-auth.server");
  return requireAdmin(perm);
}
const store = () => import("@/server/store.server");
const catalogue = () => import("@/server/catalogue.server");
const courier = () => import("@/server/courier.server");
const extras = () => import("@/server/extras.server");

/* ---------------- Sign-in ---------------- */

/** Who is signed in (null when nobody), for the panel's first screen. */
export const adminSession = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { currentAdmin } = await import("@/server/admin-auth.server");
    return { admin: await currentAdmin(), error: null };
  } catch (e) {
    return {
      admin: null,
      error: e instanceof Error ? e.message : "The admin panel is unavailable.",
    };
  }
});

export const adminRequestCode = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().max(200) }))
  .handler(async ({ data }) => {
    const { requestCode } = await import("@/server/admin-auth.server");
    return requestCode(data.email);
  });

export const adminVerifyCode = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().max(200), code: z.string().max(12) }))
  .handler(async ({ data }) => {
    const { verifyCode } = await import("@/server/admin-auth.server");
    return verifyCode(data.email, data.code);
  });

export const adminSignOut = createServerFn({ method: "POST" }).handler(async () => {
  const { signOut } = await import("@/server/admin-auth.server");
  await signOut();
  return { ok: true };
});

/* ---------------- Dashboard and orders ---------------- */

/** Dashboard figures. Also runs the 3-hourly tracking update and the daily backup when due. */
export const adminHome = createServerFn({ method: "GET" }).handler(async () => {
  const a = await admin();
  const jobs: string[] = [];
  if (a.perms.includes("orders.manage")) {
    const r = await (await courier()).syncTracking().catch(() => null);
    if (r?.ok && r.changed)
      jobs.push(`Tracking moved ${r.changed} order${r.changed > 1 ? "s" : ""} on.`);
  }
  if (a.perms.includes("backups")) await (await extras()).dailyBackup().catch(() => null);
  return { overview: await (await store()).overview(), jobs };
});

export const adminOrders = createServerFn({ method: "GET" })
  .validator(
    z.object({
      status: z.union([STATUS, z.literal("flagged")]).optional(),
      q: z.string().max(80).optional(),
      page: z.number().int().min(0).max(1000).default(0),
    }),
  )
  .handler(async ({ data }) => {
    await admin();
    return (await store()).listOrders(data);
  });

export const adminOrder = createServerFn({ method: "GET" })
  .validator(z.object({ code: z.string().max(20) }))
  .handler(async ({ data }) => {
    await admin();
    return (await store()).orderDetail(data.code);
  });

export const adminPrintOrders = createServerFn({ method: "GET" })
  .validator(z.object({ codes: z.array(z.string().max(20)).max(50) }))
  .handler(async ({ data }) => {
    await admin();
    const s = await store();
    return { orders: await s.ordersByCode(data.codes), content: await s.siteContent() };
  });

export const adminUpdateOrder = createServerFn({ method: "POST" })
  .validator(
    z.object({
      code: z.string().max(20),
      status: STATUS.optional(),
      courier: z.string().max(40).optional(),
      tracking: z.string().max(60).optional(),
      note: z.string().max(1000).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const a = await admin();
    const s = await store();
    const full = a.perms.includes("orders.manage");
    return s.updateOrder(a.email, data, full ? {} : { allowedMoves: s.PACKER_MOVES });
  });

/** Emails the customer that the rider has their parcel (couriers that don't report it themselves). */
export const adminMailOutForDelivery = createServerFn({ method: "POST" })
  .validator(z.object({ code: z.string().max(20) }))
  .handler(async ({ data }) => {
    const a = await admin("orders.manage");
    const { getDb } = await import("@/server/env.server");
    const db = await getDb();
    const o = await db
      .prepare("SELECT status, email, mailed FROM orders WHERE code = ?")
      .bind(data.code)
      .first<{ status: string; email: string; mailed: string }>();
    if (!o) return { ok: false as const, error: "Order not found." };
    if (o.status !== "shipped")
      return {
        ok: false as const,
        error: "Only an order with the courier can be out for delivery.",
      };
    if (!o.email) return { ok: false as const, error: "This order has no email address." };
    if (o.mailed.split(",").includes("out"))
      return { ok: false as const, error: "The customer already has this email." };
    const { mailCustomer } = await import("@/server/customer-mail.server");
    await mailCustomer(data.code, "out");
    const after = await db
      .prepare("SELECT mailed FROM orders WHERE code = ?")
      .bind(data.code)
      .first<{ mailed: string }>();
    if (!after?.mailed.split(",").includes("out"))
      return { ok: false as const, error: "The email couldn't be sent. Try again in a minute." };
    await db
      .prepare(
        "INSERT INTO order_events (order_code, actor, kind, detail) VALUES (?, ?, 'note', 'Emailed: out for delivery')",
      )
      .bind(data.code, a.email)
      .run();
    return { ok: true as const };
  });

/* ---------------- Courier ---------------- */

export const adminPostexCities = createServerFn({ method: "GET" }).handler(async () => {
  await admin("orders.manage");
  try {
    return { ok: true as const, cities: await (await courier()).postexCities() };
  } catch (e) {
    return { ok: false as const, error: e instanceof Error ? e.message : "PostEx unavailable." };
  }
});

export const adminBookPostex = createServerFn({ method: "POST" })
  .validator(z.object({ code: z.string().max(20), city: z.string().min(2).max(60) }))
  .handler(async ({ data }) => {
    const a = await admin("orders.manage");
    return (await courier()).bookPostex(a.email, data.code, data.city);
  });

export const adminPostexLabel = createServerFn({ method: "GET" })
  .validator(z.object({ trackings: z.array(z.string().max(40)).min(1).max(10) }))
  .handler(async ({ data }) => {
    await admin();
    return (await courier()).postexLabel(data.trackings);
  });

export const adminSyncTracking = createServerFn({ method: "POST" }).handler(async () => {
  const a = await admin("orders.manage");
  return (await courier()).syncTracking(a.email, true);
});

/* ---------------- Watches ---------------- */

export const adminWatches = createServerFn({ method: "GET" }).handler(async () => {
  await admin("catalogue");
  return (await catalogue()).adminWatches();
});

const Spec = z.object({ label: z.string().max(40), value: z.string().max(200) });
export const adminSaveWatch = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().max(60).optional(),
      name: z.string().max(80),
      family: z.string().max(20),
      gender: z.string().max(10),
      price: z.number().int().min(0).max(10_000_000),
      tagline: z.string().max(120),
      description: z.string().max(2000),
      specs: z.array(Spec).max(12),
      images: z.array(z.string().max(200)).max(8),
      badge: z.string().max(20).nullable(),
      stock: z.number().int().min(0).max(100_000).nullable(),
      hidden: z.boolean(),
      sort: z.number().int().min(0).max(100_000).nullable(),
    }),
  )
  .handler(async ({ data }) => {
    const a = await admin("catalogue");
    return (await catalogue()).saveWatch(a.email, data);
  });

export const adminDeleteWatch = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().max(60) }))
  .handler(async ({ data }) => {
    const a = await admin("catalogue");
    return (await catalogue()).deleteWatch(a.email, data.id);
  });

export const adminReorderWatches = createServerFn({ method: "POST" })
  .validator(z.object({ ids: z.array(z.string().max(60)).max(200) }))
  .handler(async ({ data }) => {
    const a = await admin("catalogue");
    return (await catalogue()).reorderWatches(a.email, data.ids);
  });

export const adminUploadPhoto = createServerFn({ method: "POST" })
  .validator((d: unknown) => {
    if (!(d instanceof FormData)) throw new Error("Expected a form upload.");
    const f = d.get("file");
    if (!(f instanceof File)) throw new Error("No file in the upload.");
    return d;
  })
  .handler(async ({ data }) => {
    const a = await admin("catalogue");
    return (await catalogue()).uploadPhoto(a.email, data.get("file") as File);
  });

export const adminStockAlerts = createServerFn({ method: "GET" })
  .validator(z.object({ id: z.string().max(60) }))
  .handler(async ({ data }) => {
    await admin("marketing");
    return (await catalogue()).stockAlerts(data.id);
  });

export const adminMarkAlerts = createServerFn({ method: "POST" })
  .validator(z.object({ ids: z.array(z.number().int()).max(500) }))
  .handler(async ({ data }) => {
    const a = await admin("marketing");
    return (await catalogue()).markAlertsNotified(a.email, data.ids);
  });

/* ---------------- Customers ---------------- */

export const adminCustomers = createServerFn({ method: "GET" })
  .validator(
    z.object({ q: z.string().max(80).optional(), blockedOnly: z.boolean().default(false) }),
  )
  .handler(async ({ data }) => {
    await admin("customers");
    return (await store()).customers(data);
  });

export const adminSetBlocked = createServerFn({ method: "POST" })
  .validator(
    z.object({
      phone: z.string().max(20),
      blocked: z.boolean(),
      reason: z.string().max(200).default(""),
    }),
  )
  .handler(async ({ data }) => {
    const a = await admin("orders.manage");
    return (await store()).setBlocked(a.email, data);
  });

/* ---------------- Cash ---------------- */

export const adminCash = createServerFn({ method: "GET" }).handler(async () => {
  await admin("cash");
  return (await extras()).cashOwed();
});

export const adminCashReceived = createServerFn({ method: "POST" })
  .validator(z.object({ codes: z.array(z.string().max(20)).min(1).max(300) }))
  .handler(async ({ data }) => {
    const a = await admin("cash");
    return (await extras()).markCashReceived(a.email, data.codes);
  });

/* ---------------- Coupons, reviews, claims ---------------- */

export const adminCoupons = createServerFn({ method: "GET" }).handler(async () => {
  await admin("marketing");
  return (await extras()).coupons();
});

export const adminSaveCoupon = createServerFn({ method: "POST" })
  .validator(
    z.object({
      code: z.string().max(20),
      kind: z.enum(["percent", "fixed"]),
      value: z.number().int().min(1).max(10_000_000),
      minTotal: z.number().int().min(0).max(10_000_000),
      maxUses: z.number().int().min(1).max(1_000_000).nullable(),
      expiresAt: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .nullable(),
      active: z.boolean(),
    }),
  )
  .handler(async ({ data }) => {
    const a = await admin("marketing");
    return (await extras()).saveCoupon(a.email, data);
  });

export const adminReviews = createServerFn({ method: "GET" })
  .validator(z.object({ status: z.enum(["pending", "approved", "rejected"]).optional() }))
  .handler(async ({ data }) => {
    await admin("marketing");
    return (await extras()).reviews(data.status);
  });

export const adminModerateReview = createServerFn({ method: "POST" })
  .validator(
    z.object({ id: z.number().int(), status: z.enum(["pending", "approved", "rejected"]) }),
  )
  .handler(async ({ data }) => {
    const a = await admin("marketing");
    return (await extras()).moderateReview(a.email, data.id, data.status);
  });

export const adminClaims = createServerFn({ method: "GET" })
  .validator(
    z.object({
      status: z.enum(["requested", "approved", "received", "resolved", "rejected"]).optional(),
    }),
  )
  .handler(async ({ data }) => {
    await admin("claims");
    return (await extras()).claims(data.status);
  });

export const adminUpdateClaim = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.number().int(),
      status: z.enum(["approved", "received", "resolved", "rejected"]).optional(),
      resolution: z.string().max(1000).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const a = await admin("claims");
    return (await extras()).updateClaim(a.email, data);
  });

/* ---------------- Reports ---------------- */

export const adminReports = createServerFn({ method: "GET" })
  .validator(z.object({ days: z.number().int().min(1).max(366) }))
  .handler(async ({ data }) => {
    await admin("reports");
    return (await extras()).reports(data.days);
  });

export const adminOrdersCsv = createServerFn({ method: "GET" })
  .validator(z.object({ days: z.number().int().min(1).max(3660) }))
  .handler(async ({ data }) => {
    await admin("reports");
    return (await extras()).ordersCsvRows(data.days);
  });

/* ---------------- Staff, settings, backups, activity ---------------- */

export const adminStaff = createServerFn({ method: "GET" }).handler(async () => {
  await admin("staff");
  return (await extras()).staff();
});

export const adminSaveStaff = createServerFn({ method: "POST" })
  .validator(
    z.object({
      email: z.string().max(200),
      role: z.enum(["owner", "manager", "packer"]),
      active: z.boolean(),
    }),
  )
  .handler(async ({ data }) => {
    const a = await admin("staff");
    return (await extras()).saveStaff(a.email, data);
  });

export const adminSettings = createServerFn({ method: "GET" }).handler(async () => {
  await admin("content");
  return (await extras()).settings();
});

const Policy = z.object({
  title: z.string().max(80),
  body: z.array(z.string().max(600)).max(12),
});
export const adminSaveContent = createServerFn({ method: "POST" })
  .validator(
    z.object({
      announcements: z.array(z.string().max(80)).max(6),
      heroOrder: z.array(z.string().max(60)).max(20),
      showcase: z.object({
        automatic: z.object({ watch: z.string().max(60), title: z.string().trim().max(24) }),
        jewellery: z.object({ watch: z.string().max(60), title: z.string().trim().max(24) }),
        every: z.array(z.string().max(60)).min(1).max(3),
        details: z.string().max(60),
        story: z.string().max(60),
      }),
      contacts: z.object({
        whatsapp: z.string().max(20),
        whatsappDisplay: z.string().max(30),
        email: z.string().max(120),
        instagram: z.string().max(200),
        address: z.string().max(200),
      }),
      faq: z.array(z.object({ q: z.string().max(200), a: z.string().max(1200) })).max(30),
      policies: z.object({
        shipping: Policy,
        exchange: Policy,
        warranty: Policy,
        privacy: Policy,
        terms: Policy,
      }),
      warrantyPeriod: z.string().max(30),
      giftWrapNote: z.string().max(120),
      deliveryEstimate: z.string().max(120),
      courier: z.object({ name: z.string().max(40), trackingUrl: z.string().max(200) }),
      delivery: z.object({
        fee: z.number().int().min(0).max(100_000),
        freeOver: z.number().int().min(0).max(10_000_000),
      }),
    }),
  )
  .handler(async ({ data }) => {
    const a = await admin("content");
    return (await extras()).saveContent(a.email, data);
  });

export const adminSaveCourierSettings = createServerFn({ method: "POST" })
  .validator(z.object({ postexPickupCode: z.string().max(40) }))
  .handler(async ({ data }) => {
    const a = await admin("content");
    return (await extras()).saveCourierSettings(a.email, data);
  });

export const adminExport = createServerFn({ method: "GET" }).handler(async () => {
  await admin("backups");
  return (await extras()).exportAll();
});

export const adminBackupNow = createServerFn({ method: "POST" }).handler(async () => {
  await admin("backups");
  return (await extras()).dailyBackup(true);
});

export const adminAudit = createServerFn({ method: "GET" }).handler(async () => {
  await admin("audit");
  return (await store()).auditLog();
});
