// Server functions the shop calls from the browser. The handlers run only on the server.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { ShopData } from "@/server/store.server";

const store = () => import("@/server/store.server");
const extras = () => import("@/server/extras.server");

/** The admin panel's catalogue, site text and approved reviews. Empty if the store DB is down. */
export const getShopData = createServerFn({ method: "GET" }).handler(
  async (): Promise<ShopData> => {
    try {
      return await (await store()).shopData();
    } catch (e) {
      console.error("[shop] store data unavailable", e);
      return { catalogue: [], content: null, reviews: [] };
    }
  },
);

const text = (max: number) =>
  z
    .string()
    .max(max * 2)
    .default("");
const Items = z
  .array(z.object({ id: z.string().min(1).max(60), qty: z.number().int().min(1).max(9) }))
  .min(1)
  .max(20);
const Phone = z.string().min(10).max(20);
const Code = z.string().min(4).max(20);

/** Prices the cart with a coupon and delivery, for the checkout summary. */
export const quoteCart = createServerFn({ method: "POST" })
  .validator(z.object({ items: Items, coupon: text(20) }))
  .handler(async ({ data }) => (await store()).quote(data.items, data.coupon));

/** Saves a Cash on Delivery order and returns its code, or a message to show the customer. */
export const submitOrder = createServerFn({ method: "POST" })
  .validator(
    z.object({
      items: Items,
      // Kept lenient: placeOrder checks these and answers with a message the customer can act on.
      name: text(160),
      phone: text(40),
      email: text(200),
      city: text(120),
      address: text(800),
      gift: z.boolean().default(false),
      giftNote: text(300),
      recipientName: text(80),
      recipientPhone: text(20),
      hidePrices: z.boolean().default(false),
      notes: text(500),
      coupon: text(20),
      turnstileToken: z.string().max(4096).optional(),
    }),
  )
  .handler(async ({ data }) => (await store()).placeOrder(data));

/** The tracking page: an order, for whoever knows its number and phone. */
export const trackOrder = createServerFn({ method: "POST" })
  .validator(z.object({ code: Code, phone: Phone }))
  .handler(async ({ data }) => (await store()).trackOrder(data.code, data.phone));

export const requestClaim = createServerFn({ method: "POST" })
  .validator(
    z.object({
      code: Code,
      phone: Phone,
      kind: z.enum(["exchange", "return", "warranty"]),
      productId: z.string().max(60),
      reason: z.string().trim().min(5).max(1000),
    }),
  )
  .handler(async ({ data }) => (await extras()).requestClaim(data));

export const submitReview = createServerFn({ method: "POST" })
  .validator(
    z.object({
      code: Code,
      phone: Phone,
      productId: z.string().max(60),
      rating: z.number().int().min(1).max(5),
      text: z.string().trim().min(10).max(800),
    }),
  )
  .handler(async ({ data }) => (await extras()).submitReview(data));

/** "Tell me when it's back" on a sold-out watch. */
export const notifyWhenBack = createServerFn({ method: "POST" })
  .validator(z.object({ productId: z.string().max(60), phone: Phone }))
  .handler(async ({ data }) => {
    const { requestStockAlert } = await import("@/server/catalogue.server");
    return requestStockAlert(data.productId, data.phone);
  });
