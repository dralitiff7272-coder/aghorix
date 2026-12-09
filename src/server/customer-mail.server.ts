// Emails to the customer about their order: placed, dispatched, out for delivery, delivered.
// Each goes out at most once per order (the `mailed` column), and only when the order has an
// email. Sending never blocks or fails the action that triggered it.

import { getRequestHeader } from "@tanstack/react-start/server";

import { getDb } from "./env.server";
import { sendMail } from "./mail.server";
import { rs, siteContent } from "./store.server";

export type MailKind = "placed" | "shipped" | "out" | "delivered";

type Order = {
  code: string;
  email: string;
  mailed: string;
  name: string;
  phone: string;
  city: string;
  address: string;
  gift: number;
  recipient_name: string;
  subtotal: number;
  discount: number;
  coupon: string;
  delivery: number;
  total: number;
  courier: string;
  tracking: string;
};

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

/** The address the customer reached the shop on, so links in the email open the same site. */
function siteUrl() {
  const host = getRequestHeader("x-forwarded-host") ?? getRequestHeader("host") ?? "aghorixpk.com";
  return `${/^(localhost|127\.)/.test(host) ? "http" : "https"}://${host}`;
}

/** Sends one order email if the order has an email and it hasn't had this one yet. */
export async function mailCustomer(code: string, kind: MailKind): Promise<void> {
  try {
    const db = await getDb();
    const o = await db
      .prepare(
        `SELECT code, email, mailed, name, phone, city, address, gift, recipient_name, subtotal,
           discount, coupon, delivery, total, courier, tracking FROM orders WHERE code = ?`,
      )
      .bind(code)
      .first<Order>();
    if (!o?.email || o.mailed.split(",").includes(kind)) return;
    const { results: items } = await db
      .prepare("SELECT name, unit_price, qty FROM order_items WHERE order_code = ? ORDER BY rowid")
      .bind(code)
      .all<{ name: string; unit_price: number; qty: number }>();
    const content = await siteContent();
    const base = siteUrl();
    const trackUrl = `${base}/track?code=${encodeURIComponent(o.code)}`;
    const courierUrl =
      o.tracking && content.courier.trackingUrl.includes("{tracking}")
        ? content.courier.trackingUrl.replace("{tracking}", encodeURIComponent(o.tracking))
        : "";
    const wa = content.contacts.whatsapp.replace(/\D/g, "");
    const waDisplay = content.contacts.whatsappDisplay;
    const first = o.name.trim().split(/\s+/)[0] || "there";
    const who = o.gift && o.recipient_name ? o.recipient_name : "you";

    const m = message(kind, { o, first, who, trackUrl, courierUrl });
    const summary = [
      ...items.map((i) => `${i.qty} × ${i.name}  ${rs(i.unit_price * i.qty)}`),
      o.discount ? `Coupon ${o.coupon}: −${rs(o.discount)}` : "",
      `Delivery: ${o.delivery ? rs(o.delivery) : "Free"}`,
      `Total to pay on delivery: ${rs(o.total)}`,
    ].filter(Boolean);

    const text = [
      `Hi ${first},`,
      "",
      ...m.lines,
      "",
      `Order ${o.code}`,
      ...summary,
      "",
      `Delivering to: ${o.address}, ${o.city}`,
      "",
      `${m.button.label}: ${m.button.url}`,
      "",
      `Questions? WhatsApp us on ${waDisplay}: https://wa.me/${wa}`,
      "AG HORIX",
    ].join("\n");

    const html = layout({
      preheader: m.lines[0] ?? "",
      heading: m.heading,
      body: `<p style="margin:0 0 14px">Hi ${esc(first)},</p>${m.lines
        .map((l) => `<p style="margin:0 0 14px">${esc(l)}</p>`)
        .join("")}`,
      button: m.button,
      details: `
        <p style="margin:0;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#6b6f76">Order number</p>
        <p style="margin:2px 0 14px;font-family:Menlo,Consolas,monospace;font-size:22px;font-weight:600;letter-spacing:.06em;color:#1d1f22">${esc(o.code)}</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;color:#1d1f22">
          ${items
            .map(
              (i) =>
                `<tr><td style="padding:4px 0">${esc(i.name)}${i.qty > 1 ? ` <span style="color:#6b6f76">× ${i.qty}</span>` : ""}</td><td align="right" style="padding:4px 0;white-space:nowrap">${rs(i.unit_price * i.qty)}</td></tr>`,
            )
            .join("")}
          ${o.discount ? `<tr><td style="padding:4px 0;color:#6b6f76">Coupon ${esc(o.coupon)}</td><td align="right" style="padding:4px 0;color:#6b6f76">−${rs(o.discount)}</td></tr>` : ""}
          <tr><td style="padding:4px 0;color:#6b6f76">Delivery</td><td align="right" style="padding:4px 0;color:#6b6f76">${o.delivery ? rs(o.delivery) : "Free"}</td></tr>
          <tr><td style="padding:10px 0 0;border-top:1px solid #e4e5e7;font-weight:600">Pay on delivery</td><td align="right" style="padding:10px 0 0;border-top:1px solid #e4e5e7;font-weight:600;white-space:nowrap">${rs(o.total)}</td></tr>
        </table>
        <p style="margin:16px 0 0;font-size:13px;color:#6b6f76">Delivering to ${esc(o.address)}, ${esc(o.city)}</p>`,
      footer: `Questions? WhatsApp us on <a href="https://wa.me/${wa}" style="color:#1d1f22">${esc(waDisplay)}</a>, or just reply to this email.`,
    });

    await sendMail(m.subject, text, o.email, html);
    await db
      .prepare("UPDATE orders SET mailed = ? WHERE code = ?")
      .bind([...o.mailed.split(",").filter(Boolean), kind].join(","), code)
      .run();
  } catch (e) {
    console.error(`[mail] ${kind} email for ${code} failed`, e);
  }
}

/** Waits for an email at most a few seconds, so the customer or admin is never held up. */
export const mailSoon = (code: string, kind: MailKind) =>
  Promise.race([mailCustomer(code, kind), new Promise((r) => setTimeout(r, 6000))]);

function message(
  kind: MailKind,
  v: { o: Order; first: string; who: string; trackUrl: string; courierUrl: string },
) {
  const { o, who, trackUrl, courierUrl } = v;
  const track = { label: "Track your order", url: trackUrl };
  const courierLine = o.tracking
    ? `Courier: ${o.courier || "our courier"}, tracking number ${o.tracking}.`
    : "";
  switch (kind) {
    case "placed":
      return {
        subject: `Your AG HORIX order ${o.code} is placed`,
        heading: "Thank you for your order",
        lines: [
          `We've received your order. Your order number is ${o.code}. Please keep it: you'll need it to track your order.`,
          `We'll call or WhatsApp you on ${o.phone} to confirm it before we dispatch. You pay in cash when the watch arrives. No advance payment.`,
          `Track it any time at ${trackUrl.replace(/^https?:\/\//, "").replace(/\?.*$/, "")} with your order number and phone number, or press the button below.`,
        ],
        button: track,
      };
    case "shipped":
      return {
        subject: `Your AG HORIX order ${o.code} is on its way`,
        heading: "Your watch is on its way",
        lines: [
          `Good news: order ${o.code} has been dispatched and is with the courier.`,
          courierLine,
          `Please keep ${rs(o.total)} in cash ready for the rider.`,
        ].filter(Boolean),
        button: courierUrl ? { label: "Track with the courier", url: courierUrl } : track,
      };
    case "out":
      return {
        subject: `Your AG HORIX order ${o.code} is out for delivery`,
        heading: "Out for delivery today",
        lines: [
          `The rider has your order ${o.code} and will reach ${who} today.`,
          `Please keep your phone on and ${rs(o.total)} in cash ready.`,
        ],
        button: courierUrl ? { label: "Track with the courier", url: courierUrl } : track,
      };
    case "delivered":
      return {
        subject: `Your AG HORIX order ${o.code} is delivered`,
        heading: "Delivered. Enjoy your watch",
        lines: [
          `Order ${o.code} has been delivered. Thank you for choosing AG HORIX.`,
          "If you have a minute, tell us what you think. Your review helps other buyers.",
        ],
        button: { label: "Leave a review", url: trackUrl },
      };
  }
}

function layout(p: {
  preheader: string;
  heading: string;
  body: string;
  button: { label: string; url: string };
  details: string;
  footer: string;
}) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(p.heading)}</title></head>
<body style="margin:0;padding:0;background:#eceef1;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1d1f22">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(p.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eceef1"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
  <tr><td style="background:#1d1f22;padding:22px 28px">
    <span style="font-family:'Bodoni Moda',Didot,'Times New Roman',serif;font-size:22px;letter-spacing:.28em;color:#dfe1e4">AG HORIX</span>
  </td></tr>
  <tr><td style="padding:30px 28px 8px">
    <h1 style="margin:0 0 18px;font-family:'Bodoni Moda',Didot,'Times New Roman',serif;font-weight:400;font-size:28px;line-height:1.15;color:#1d1f22">${esc(p.heading)}</h1>
    <div style="font-size:15px;line-height:1.6;color:#33363b">${p.body}</div>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 26px"><tr><td style="background:#1d1f22;border-radius:999px">
      <a href="${esc(p.button.url)}" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:600;color:#f3d9c2;text-decoration:none">${esc(p.button.label)}</a>
    </td></tr></table>
  </td></tr>
  <tr><td style="padding:0 28px 28px"><div style="border:1px solid #e4e5e7;border-radius:12px;padding:18px">${p.details}</div></td></tr>
  <tr><td style="padding:18px 28px 26px;border-top:1px solid #eceef1;font-size:13px;line-height:1.5;color:#6b6f76">${p.footer}</td></tr>
</table>
</td></tr></table>
</body></html>`;
}
