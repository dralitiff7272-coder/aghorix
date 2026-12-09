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
      base,
      kind,
      code: o.code,
      heading: m.heading,
      greeting: `Hi ${first},`,
      lines: m.lines,
      button: m.button,
      items: items.map((i) => ({ name: i.name, qty: i.qty, amount: i.unit_price * i.qty })),
      discount: o.discount ? { label: `Coupon ${o.coupon}`, amount: o.discount } : null,
      delivery: o.delivery,
      total: o.total,
      deliverTo: `${o.address}, ${o.city}`,
      strip: content.announcements.slice(0, 3),
      wa,
      waDisplay,
      address: content.contacts.address,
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
        subject: `We've received your order ${o.code}`,
        heading: "Thank you for your order",
        lines: [
          "We've received your order and our team is getting it ready. Keep your order number above: you'll need it to track your order.",
          `We'll call or WhatsApp you on ${o.phone} to confirm the details before dispatch. You pay when the watch arrives.`,
          `You can track it any time at ${trackUrl.replace(/^https?:\/\//, "").replace(/\?.*$/, "")} with your order number and phone number.`,
        ],
        button: track,
      };
    case "shipped":
      return {
        subject: `Your AG HORIX order ${o.code} is on its way`,
        heading: "Your watch is on its way",
        lines: [
          "Your order has been dispatched and is now with the courier.",
          courierLine,
          `Please keep ${rs(o.total)} ready for the rider.`,
        ].filter(Boolean),
        button: courierUrl ? { label: "Track with the courier", url: courierUrl } : track,
      };
    case "out":
      return {
        subject: `Your AG HORIX order ${o.code} is out for delivery`,
        heading: "Out for delivery today",
        lines: [
          `The rider has your order and will reach ${who} today.`,
          `Please keep your phone on and ${rs(o.total)} ready.`,
        ],
        button: courierUrl ? { label: "Track with the courier", url: courierUrl } : track,
      };
    case "delivered":
      return {
        subject: `Your AG HORIX order ${o.code} is delivered`,
        heading: "Delivered. Enjoy your watch",
        lines: [
          "Your order has been delivered. Thank you for choosing AG HORIX.",
          "If you have a minute, tell us what you think. Your review helps other buyers.",
        ],
        button: { label: "Leave a review", url: trackUrl },
      };
  }
}

/* ---------------- The email itself: the site's light theme, built for email apps ---------------- */

// The light theme's colours (src/styles.css), as hex for email apps.
const C = {
  page: "#e9e7e6", // background
  card: "#fbfaf9",
  soft: "#f3f1ef", // panels inside the card
  line: "#dedbd8",
  ink: "#0a0908", // headings
  text: "#403c39", // body text
  quiet: "#6f6a66",
  button: "#232120",
  onButton: "#faf8f6",
  peach: "#efc5a6", // the hero peach
  peachSoft: "#f7e4d6",
  bronze: "#874723", // accent text
};
const SERIF = "'Bodoni Moda','Bodoni 72',Didot,Georgia,'Times New Roman',serif";
const SANS = "Montserrat,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "'Geist Mono',Menlo,Consolas,'Courier New',monospace";

const STEPS = ["Placed", "Confirmed", "On its way", "Delivered"];
const STEP_AT: Record<MailKind, number> = { placed: 0, shipped: 2, out: 2, delivered: 3 };

function progress(kind: MailKind) {
  const at = STEP_AT[kind];
  const cells = STEPS.map((label, i) => {
    const done = i < at || kind === "delivered";
    const now = i === at && kind !== "delivered";
    const dot = done
      ? `<td width="26" height="26" align="center" style="width:26px;height:26px;border-radius:13px;background:${C.button};color:${C.onButton};font-size:13px;line-height:26px">&#10003;</td>`
      : now
        ? `<td width="26" height="26" align="center" style="width:26px;height:26px;border-radius:13px;background:${C.peach};color:${C.ink};font-size:12px;font-weight:700;line-height:26px">${i + 1}</td>`
        : `<td width="24" height="24" align="center" style="width:24px;height:24px;border-radius:13px;border:1px solid ${C.line};color:${C.quiet};font-size:12px;line-height:24px">${i + 1}</td>`;
    const name = kind === "out" && i === 2 ? "Out for delivery" : label;
    return `<td align="center" valign="top" width="25%" style="padding:0 2px">
      <table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr>${dot}</tr></table>
      <div style="margin-top:8px;font-family:${SANS};font-size:11px;line-height:1.3;color:${done || now ? C.ink : C.quiet};font-weight:${now ? 700 : 500}">${name}</div>
    </td>`;
  });
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${`<tr>${cells.join("")}</tr>`}</table>`;
}

function layout(p: {
  base: string;
  kind: MailKind;
  code: string;
  heading: string;
  greeting: string;
  lines: string[];
  button: { label: string; url: string };
  items: { name: string; qty: number; amount: number }[];
  discount: { label: string; amount: number } | null;
  delivery: number;
  total: number;
  deliverTo: string;
  strip: string[];
  wa: string;
  waDisplay: string;
  address: string;
}) {
  const row = (left: string, right: string, style = "") =>
    `<tr><td style="padding:6px 0;${style}">${left}</td><td align="right" style="padding:6px 0;white-space:nowrap;${style}">${right}</td></tr>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>${esc(p.heading)}</title></head>
<body style="margin:0;padding:0;background:${C.page};font-family:${SANS};color:${C.text};-webkit-text-size-adjust:100%">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page}"><tr><td align="center" style="padding:28px 12px 36px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px">

  ${
    p.strip.length
      ? `<tr><td align="center" style="background:${C.peach};border-radius:18px 18px 0 0;padding:9px 16px;font-family:${SANS};font-size:11px;font-weight:600;letter-spacing:.04em;color:${C.ink}">${p.strip.map(esc).join(" &nbsp;&middot;&nbsp; ")}</td></tr>`
      : ""
  }

  <tr><td style="background:${C.card};border:1px solid ${C.line};border-top:0;border-radius:${p.strip.length ? "0 0 20px 20px" : "20px"};padding:36px 32px 32px">

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center">
        <a href="${esc(p.base)}" style="text-decoration:none"><img src="${esc(p.base)}/email-logo.png" width="84" alt="AG HORIX" style="display:block;width:84px;height:auto;border:0"></a>
      </td></tr>
      <tr><td align="center" style="padding-top:26px">
        <h1 style="margin:0;font-family:${SERIF};font-weight:400;font-size:32px;line-height:1.12;color:${C.ink}">${esc(p.heading)}</h1>
      </td></tr>
      <tr><td align="center" style="padding-top:20px">
        <table role="presentation" cellpadding="0" cellspacing="0" style="background:${C.peachSoft};border:1px solid ${C.peach};border-radius:14px"><tr><td align="center" style="padding:12px 26px">
          <div style="font-family:${SANS};font-size:10px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:${C.bronze}">Order number</div>
          <div style="margin-top:4px;font-family:${MONO};font-size:24px;font-weight:700;letter-spacing:.08em;color:${C.ink}">${esc(p.code)}</div>
        </td></tr></table>
      </td></tr>
      <tr><td style="padding-top:28px">${progress(p.kind)}</td></tr>
    </table>

    <div style="height:1px;background:${C.line};margin:28px 0 24px;line-height:1px;font-size:1px">&nbsp;</div>

    <p style="margin:0 0 12px;font-size:15px;line-height:1.65;color:${C.ink};font-weight:600">${esc(p.greeting)}</p>
    ${p.lines.map((l) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.65;color:${C.text}">${esc(l)}</p>`).join("")}

    <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:22px auto 4px"><tr><td align="center" style="background:${C.button};border-radius:999px">
      <a href="${esc(p.button.url)}" style="display:inline-block;padding:15px 34px;font-family:${SANS};font-size:14px;font-weight:600;letter-spacing:.02em;color:${C.onButton};text-decoration:none">${esc(p.button.label)}</a>
    </td></tr></table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:28px;background:${C.soft};border-radius:16px"><tr><td style="padding:20px 22px">
      <div style="font-family:${SANS};font-size:10px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:${C.bronze};padding-bottom:6px">Your order</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-family:${SANS};font-size:14px;color:${C.ink}">
        ${p.items.map((i) => row(`${esc(i.name)}${i.qty > 1 ? ` <span style="color:${C.quiet}">&times; ${i.qty}</span>` : ""}`, rs(i.amount))).join("")}
        ${p.discount ? row(esc(p.discount.label), `&minus;${rs(p.discount.amount)}`, `color:${C.quiet}`) : ""}
        ${row("Delivery", p.delivery ? rs(p.delivery) : "Free", `color:${C.quiet}`)}
        ${row("Pay on delivery", rs(p.total), `border-top:1px solid ${C.line};padding-top:12px;font-weight:700;font-size:15px`)}
      </table>
      <div style="margin-top:14px;font-family:${SANS};font-size:13px;line-height:1.5;color:${C.quiet}"><strong style="color:${C.text};font-weight:600">Delivering to</strong><br>${esc(p.deliverTo)}</div>
    </td></tr></table>

  </td></tr>

  <tr><td align="center" style="padding:26px 24px 0;font-family:${SANS};font-size:12px;line-height:1.7;color:${C.quiet}">
    Questions? WhatsApp us on <a href="https://wa.me/${p.wa}" style="color:${C.ink};font-weight:600;text-decoration:none">${esc(p.waDisplay)}</a> or reply to this email.<br>
    <a href="${esc(p.base)}" style="color:${C.ink};text-decoration:none;font-family:${SERIF};font-size:14px;letter-spacing:.2em">AG HORIX</a><br>
    ${esc(p.address)}
  </td></tr>

</table>
</td></tr></table>
</body></html>`;
}
