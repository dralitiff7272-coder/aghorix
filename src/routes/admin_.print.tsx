import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";

import { adminPrintOrders } from "@/lib/admin.functions";
import { formatPrice } from "@/components/aghorix/watches";

// Packing slips: one page per order, to go inside the parcel. Opened from the admin panel as
// /admin/print?codes=AG-XXXXXX,AG-YYYYYY. Black on white whatever the site theme is.

export const Route = createFileRoute("/admin_/print")({
  head: () => ({
    meta: [{ title: "Packing slips · AG HORIX" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  validateSearch: (s: Record<string, unknown>) => ({
    codes: typeof s["codes"] === "string" ? s["codes"] : "",
  }),
  loaderDeps: ({ search }) => ({ codes: search.codes }),
  loader: async ({ deps }) => {
    const codes = deps.codes
      .split(",")
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean)
      .slice(0, 50);
    try {
      return { ...(await adminPrintOrders({ data: { codes } })), error: null };
    } catch (e) {
      return {
        orders: [],
        content: null,
        error: e instanceof Error ? e.message : "Sign in to the admin panel first.",
      };
    }
  },
  component: PrintPage,
});

const day = (utc: string) =>
  new Date(`${utc.replace(" ", "T")}Z`).toLocaleDateString("en-GB", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

function PrintPage() {
  const { orders, content, error } = Route.useLoaderData();
  useEffect(() => {
    if (orders.length) setTimeout(() => window.print(), 400);
  }, [orders.length]);

  if (error || !orders.length)
    return (
      <main className="grid min-h-screen place-items-center bg-white p-8 text-center text-neutral-700">
        <p>{error ?? "No orders to print. Tick orders in the admin panel first."}</p>
      </main>
    );

  return (
    <div className="min-h-screen bg-neutral-200 py-8 text-neutral-900 print:bg-white print:py-0">
      <style>{`@page { size: A5; margin: 12mm; } @media print { html, body { background: #fff !important; } }`}</style>
      <div className="mx-auto mb-6 flex max-w-[148mm] items-center justify-between print:hidden">
        <p className="text-sm text-neutral-600">
          {orders.length} slip{orders.length > 1 ? "s" : ""}, one per page (A5)
        </p>
        <button
          onClick={() => window.print()}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-neutral-900 px-5 text-sm font-medium text-white"
        >
          <Printer className="h-4 w-4" /> Print
        </button>
      </div>

      {orders.map((o) => {
        const hide = o.hide_prices === 1;
        return (
          <article
            key={o.code}
            className="mx-auto mb-8 flex min-h-[200mm] max-w-[148mm] flex-col bg-white p-[10mm] shadow-sm [break-after:page] print:m-0 print:min-h-0 print:max-w-none print:p-0 print:shadow-none"
          >
            <header className="flex items-start justify-between border-b border-neutral-300 pb-4">
              <div>
                <img src="/aghorix-logo.png" alt="AG HORIX" className="h-14 w-auto" />
              </div>
              <div className="text-right text-sm">
                <p className="font-mono text-lg font-semibold">{o.code}</p>
                <p className="text-neutral-600">{day(o.created_at)}</p>
                {o.tracking && (
                  <p className="mt-1 font-mono text-xs">
                    {o.courier} {o.tracking}
                  </p>
                )}
              </div>
            </header>

            <section className="grid grid-cols-2 gap-6 py-5 text-sm">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Deliver to
                </p>
                <p className="text-base font-semibold">
                  {o.gift === 1 && o.recipient_name ? o.recipient_name : o.name}
                </p>
                <p className="font-mono">
                  {o.gift === 1 && o.recipient_phone ? o.recipient_phone : o.phone}
                </p>
                <p className="mt-1">
                  {o.address}
                  <br />
                  {o.city}
                </p>
              </div>
              {content && (
                <div className="text-right">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    From
                  </p>
                  <p className="font-semibold">AG HORIX</p>
                  <p>WhatsApp {content.contacts.whatsappDisplay}</p>
                  {content.contacts.address && <p>{content.contacts.address}</p>}
                </div>
              )}
            </section>

            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-neutral-300 text-left text-xs uppercase tracking-wider text-neutral-500">
                  <th className="py-2 font-semibold">Watch</th>
                  <th className="py-2 text-right font-semibold">Qty</th>
                  {!hide && <th className="py-2 text-right font-semibold">Amount</th>}
                </tr>
              </thead>
              <tbody>
                {o.lines.map((l) => (
                  <tr key={l.product_id} className="border-b border-neutral-200">
                    <td className="py-2">{l.name}</td>
                    <td className="py-2 text-right tabular-nums">{l.qty}</td>
                    {!hide && (
                      <td className="py-2 text-right tabular-nums">
                        {formatPrice(l.unit_price * l.qty)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>

            {!hide && (
              <dl className="ml-auto mt-3 w-60 space-y-1 text-sm">
                {(o.discount > 0 || o.delivery > 0) && (
                  <div className="flex justify-between">
                    <dt>Watches</dt>
                    <dd className="tabular-nums">{formatPrice(o.subtotal)}</dd>
                  </div>
                )}
                {o.discount > 0 && (
                  <div className="flex justify-between">
                    <dt>Coupon {o.coupon}</dt>
                    <dd className="tabular-nums">−{formatPrice(o.discount)}</dd>
                  </div>
                )}
                {o.delivery > 0 && (
                  <div className="flex justify-between">
                    <dt>Delivery</dt>
                    <dd className="tabular-nums">{formatPrice(o.delivery)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t-2 border-neutral-900 pt-2 text-base font-semibold">
                  <dt>Cash on Delivery</dt>
                  <dd className="tabular-nums">{formatPrice(o.total)}</dd>
                </div>
              </dl>
            )}

            {o.gift === 1 && o.gift_note && (
              <section className="mt-8 rounded-lg border border-neutral-300 p-5 text-center">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  A message for you
                </p>
                <p className="font-display text-xl italic leading-snug">“{o.gift_note}”</p>
              </section>
            )}

            {o.notes && (
              <p className="mt-6 text-xs text-neutral-600 print:hidden">Customer note: {o.notes}</p>
            )}

            <footer className="mt-auto border-t border-neutral-300 pt-4 text-center text-xs text-neutral-600">
              Thank you for choosing AG HORIX.
              {content?.warrantyPeriod &&
                ` Your watch has a ${content.warrantyPeriod} warranty.`}{" "}
              For an exchange, return or repair, use “Track my order” on our website or message us
              on WhatsApp {content?.contacts.whatsappDisplay}.
            </footer>
          </article>
        );
      })}
    </div>
  );
}
