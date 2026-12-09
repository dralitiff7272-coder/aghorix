// Today (what needs doing), the order list, and the order sheet where an order is confirmed,
// booked with the courier, printed and followed to delivery.

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  ChevronLeft,
  ChevronRight,
  FileText,
  Mail,
  Phone,
  Printer,
  RefreshCw,
  Search,
  Truck,
} from "lucide-react";
import { toast } from "sonner";

import {
  adminBookPostex,
  adminHome,
  adminMailOutForDelivery,
  adminOrder,
  adminOrders,
  adminPostexCities,
  adminPostexLabel,
  adminSetBlocked,
  adminSyncTracking,
  adminUpdateOrder,
} from "@/lib/admin.functions";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { WhatsAppIcon } from "@/components/aghorix/social";
import { formatPrice } from "@/components/aghorix/watches";
import { cn } from "@/lib/utils";

import {
  Chips,
  Flags,
  ListState,
  PageHead,
  Pill,
  STATUS_LABEL,
  StatusPill,
  btnGhost,
  btnPrimary,
  btnSm,
  errText,
  input,
  panel,
  textarea,
  useAct,
  useCan,
  waLink,
  when,
  type Go,
  type Status,
} from "./ui";

/* ---------------- Today ---------------- */

export function TodayTab({ go }: { go: Go }) {
  const can = useCan();
  const home = useQuery({ queryKey: ["overview"], queryFn: () => adminHome() });
  const [shown, setShown] = useState<string[]>([]);
  // The background jobs (tracking update, backup) report once, not on every refresh.
  useEffect(() => {
    for (const j of home.data?.jobs ?? []) if (!shown.includes(j)) toast.success(j);
    if (home.data?.jobs.length) setShown((s) => [...s, ...home.data!.jobs]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [home.data]);

  if (!home.data)
    return (
      <>
        <PageHead title="Today" />
        <ListState q={home} empty="" isEmpty={false} />
      </>
    );
  const o = home.data.overview;
  const c = o.counts;
  const decided = o.month.deliveredCount + o.month.refusedCount;
  const refusalRate = decided ? Math.round((o.month.refusedCount / decided) * 100) : 0;

  const todo: {
    n: number;
    text: string;
    hint?: string | undefined;
    act: () => void;
    show: boolean;
  }[] = [
    {
      n: c.new ?? 0,
      text: c.new === 1 ? "order to confirm" : "orders to confirm",
      hint: "Call or WhatsApp the customer, then confirm",
      act: () => go("orders", "new"),
      show: true,
    },
    {
      n: c.confirmed ?? 0,
      text: c.confirmed === 1 ? "confirmed order to pack" : "confirmed orders to pack",
      act: () => go("orders", "confirmed"),
      show: true,
    },
    {
      n: c.packed ?? 0,
      text:
        c.packed === 1
          ? "packed parcel to hand to the courier"
          : "packed parcels to hand to the courier",
      act: () => go("orders", "packed"),
      show: true,
    },
    {
      n: o.cashOwed.n,
      text:
        o.cashOwed.n === 1
          ? "delivered order with cash still to collect"
          : "delivered orders with cash still to collect",
      hint: o.cashOwed.n ? `${formatPrice(o.cashOwed.value)} owed by couriers` : undefined,
      act: () => go("cash"),
      show: can("cash"),
    },
    {
      n: o.openClaims,
      text:
        o.openClaims === 1
          ? "exchange, return or warranty request open"
          : "exchange, return or warranty requests open",
      act: () => go("claims"),
      show: can("claims"),
    },
    {
      n: o.pendingReviews,
      text: o.pendingReviews === 1 ? "review waiting to be read" : "reviews waiting to be read",
      act: () => go("reviews"),
      show: can("marketing"),
    },
  ];
  const visible = todo.filter((t) => t.show);
  const clear = visible.every((t) => !t.n) && !o.lowStock.length;
  const date = new Date().toLocaleDateString("en-GB", {
    timeZone: "Asia/Karachi",
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div>
      <PageHead title="Today" note={date} />

      <section className={cn(panel, "overflow-hidden")} aria-label="Needs doing">
        {clear ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">
            Nothing is waiting. New orders show up here as they come in.
          </p>
        ) : (
          <ul className="divide-y divide-foreground/10">
            {visible.map((t) => (
              <li key={t.text}>
                <button
                  onClick={t.act}
                  className={cn(
                    "group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-foreground/[0.03]",
                    !t.n && "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "w-10 shrink-0 font-display text-3xl tabular-nums leading-none",
                      t.n ? "text-gold-ink" : "text-foreground/25",
                    )}
                  >
                    {t.n}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm md:text-base">{t.text}</span>
                    {t.hint && t.n > 0 && (
                      <span className="block text-xs text-muted-foreground">{t.hint}</span>
                    )}
                  </span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </button>
              </li>
            ))}
            {o.lowStock.length > 0 && (
              <li>
                <button
                  onClick={() => go("watches")}
                  disabled={!can("catalogue")}
                  className="group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-foreground/[0.03] disabled:pointer-events-none"
                >
                  <AlertTriangle className="mx-2.5 h-5 w-5 shrink-0 text-gold-ink" aria-hidden />
                  <span className="min-w-0 flex-1 text-sm md:text-base">
                    Running low: {o.lowStock.map((s) => `${s.name} (${s.stock} left)`).join(", ")}
                  </span>
                  {can("catalogue") && (
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                  )}
                </button>
              </li>
            )}
          </ul>
        )}
      </section>

      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/10 md:grid-cols-4">
        {[
          { k: "Orders today", v: String(o.today.orders), h: formatPrice(o.today.value) },
          {
            k: "Delivered, last 30 days",
            v: formatPrice(o.month.delivered),
            h: `${o.month.deliveredCount} order${o.month.deliveredCount === 1 ? "" : "s"}`,
          },
          {
            k: "Refused, last 30 days",
            v: `${refusalRate}%`,
            h: `${o.month.refusedCount} parcel${o.month.refusedCount === 1 ? "" : "s"}`,
          },
          { k: "Shipped, on the way", v: String(c.shipped ?? 0), h: "with the courier" },
        ].map((s) => (
          <div key={s.k} className="bg-background/80 px-4 py-3.5">
            <dt className="text-xs text-muted-foreground">{s.k}</dt>
            <dd className="mt-1 font-mono text-lg tabular-nums">{s.v}</dd>
            <dd className="text-xs text-muted-foreground">{s.h}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ---------------- Orders ---------------- */

type Filter = Status | "flagged" | undefined;

export function OrdersTab({
  filter,
  setFilter,
}: {
  filter: Filter;
  setFilter: (f: Filter) => void;
}) {
  const can = useCan();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);

  const home = useQuery({ queryKey: ["overview"], queryFn: () => adminHome() });
  const list = useQuery({
    queryKey: ["orders", filter, search, page],
    queryFn: () => adminOrders({ data: { status: filter, q: search || undefined, page } }),
  });
  const sync = useAct(() => adminSyncTracking(), {
    success: (r) =>
      r.checked
        ? `Checked ${r.checked} parcel${r.checked > 1 ? "s" : ""}, ${r.changed} moved on.`
        : "Nothing to check. Tracking updates PostEx parcels that are shipped.",
    invalidate: ["orders", "overview"],
  });
  const c = home.data?.overview.counts ?? {};

  const toggle = (code: string) =>
    setPicked((p) => (p.includes(code) ? p.filter((x) => x !== code) : [...p, code]));

  return (
    <div>
      <PageHead
        title="Orders"
        note="Confirm every order with the customer before packing. Cash on Delivery only."
      >
        {picked.length > 0 && (
          <a
            href={`/admin/print?codes=${picked.join(",")}`}
            target="_blank"
            rel="noopener"
            className={btnPrimary}
          >
            <Printer className="h-4 w-4" /> Print {picked.length} slip{picked.length > 1 ? "s" : ""}
          </a>
        )}
        {can("orders.manage") && (
          <button className={btnGhost} disabled={sync.isPending} onClick={() => sync.mutate()}>
            <Truck className="h-4 w-4" /> {sync.isPending ? "Checking…" : "Update tracking"}
          </button>
        )}
      </PageHead>

      <div className="mb-4 flex flex-col gap-3 2xl:flex-row 2xl:items-center">
        <Chips
          label="Show orders"
          value={filter}
          onChange={(f) => {
            setFilter(f);
            setPage(0);
            setPicked([]);
          }}
          options={[
            { v: "new" as Filter, label: "To confirm", n: c.new },
            { v: "flagged" as Filter, label: "Flagged" },
            { v: "confirmed" as Filter, label: "Confirmed", n: c.confirmed },
            { v: "packed" as Filter, label: "Packed", n: c.packed },
            { v: "shipped" as Filter, label: "Shipped", n: c.shipped },
            { v: "delivered" as Filter, label: "Delivered" },
            { v: "refused" as Filter, label: "Refused" },
            { v: "cancelled" as Filter, label: "Cancelled" },
            { v: "returned" as Filter, label: "Returned" },
            { v: undefined as Filter, label: "All" },
          ]}
        />
        <form
          className="relative md:w-80 2xl:ml-auto 2xl:w-72"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(q.trim());
            setPage(0);
          }}
        >
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            className={cn(input, "pl-9")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Order number, phone, name, city"
            aria-label="Search orders"
          />
        </form>
      </div>

      <div className={cn(panel, "overflow-hidden")}>
        <ListState q={list} empty="No orders here." isEmpty={!list.data?.orders.length} />
        {!!list.data?.orders.length && (
          <ul className="divide-y divide-foreground/10">
            {list.data.orders.map((o) => (
              <li key={o.code} className="flex items-stretch">
                <label className="grid w-11 shrink-0 cursor-pointer place-items-center pl-2">
                  <input
                    type="checkbox"
                    checked={picked.includes(o.code)}
                    onChange={() => toggle(o.code)}
                    className="h-4 w-4 accent-[var(--gold-ink)]"
                    aria-label={`Select ${o.code} for printing`}
                  />
                </label>
                <button
                  onClick={() => setOpen(o.code)}
                  className="grid min-w-0 flex-1 gap-1 py-3.5 pr-4 text-left transition-colors hover:bg-foreground/[0.03] md:grid-cols-[8rem_1fr_7rem_6.5rem] md:items-center md:gap-4"
                >
                  <span>
                    <span className="block font-mono text-sm">{o.code}</span>
                    <span className="block text-xs text-muted-foreground">
                      {when(o.created_at)}
                    </span>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm">
                      <span className="font-medium">{o.name}</span>
                      <span className="text-muted-foreground">
                        {" "}
                        · {o.city} · {o.phone}
                      </span>
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {o.items}
                      {o.tracking && ` · ${o.courier} ${o.tracking}`}
                    </span>
                    <Flags flags={o.status === "new" || o.status === "confirmed" ? o.flags : ""} />
                  </span>
                  <span className="font-mono text-sm tabular-nums md:text-right">
                    {formatPrice(o.total)}
                  </span>
                  <span className="md:text-right">
                    <StatusPill s={o.status} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {(page > 0 || list.data?.more) && (
        <div className="mt-4 flex justify-end gap-2">
          <button className={btnGhost} disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="h-4 w-4" /> Newer
          </button>
          <button
            className={btnGhost}
            disabled={!list.data?.more}
            onClick={() => setPage((p) => p + 1)}
          >
            Older <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
      <OrderSheet code={open} onClose={() => setOpen(null)} />
    </div>
  );
}

/* ---------------- One order ---------------- */

const REFRESH = ["order", "orders", "overview", "cash", "customers"];

const MAILED_LABEL: Record<string, string> = {
  placed: "order placed",
  shipped: "dispatched",
  out: "out for delivery",
  delivered: "delivered",
};

export function OrderSheet({ code, onClose }: { code: string | null; onClose: () => void }) {
  const can = useCan();
  const manage = can("orders.manage");
  const detail = useQuery({
    queryKey: ["order", code],
    queryFn: () => adminOrder({ data: { code: code! } }),
    enabled: !!code,
  });
  const [note, setNote] = useState("");
  const [courier, setCourier] = useState<string | null>(null);
  const [tracking, setTracking] = useState<string | null>(null);
  const reset = () => {
    setCourier(null);
    setTracking(null);
    setNote("");
  };

  const update = useAct(
    (data: Parameters<typeof adminUpdateOrder>[0]["data"]) => adminUpdateOrder({ data }),
    { success: "Order updated", invalidate: REFRESH, onOk: reset },
  );
  const block = useAct(
    (data: { phone: string; blocked: boolean; reason: string }) => adminSetBlocked({ data }),
    { invalidate: REFRESH },
  );
  const outMail = useAct((c: string) => adminMailOutForDelivery({ data: { code: c } }), {
    success: "Emailed the customer: out for delivery",
    invalidate: REFRESH,
  });

  const d = detail.data;
  const o = d?.order;
  const firstName = o?.name.split(" ")[0] ?? "";
  const confirmText = o
    ? `Assalam o Alaikum ${firstName}, this is AG HORIX. Please confirm your order ${o.code} for ${formatPrice(o.total)}, Cash on Delivery, to: ${o.address}, ${o.city}. Reply YES to confirm.`
    : "";
  const shippedText =
    o && o.tracking
      ? `Assalam o Alaikum ${firstName}, your AG HORIX order ${o.code} is on its way with ${o.courier || "the courier"}. Tracking number: ${o.tracking}. Please keep ${formatPrice(o.total)} ready in cash. Track it any time: ${typeof location === "undefined" ? "" : location.origin}/track`
      : "";

  return (
    <Sheet
      open={!!code}
      onOpenChange={(v) => {
        if (!v) {
          onClose();
          reset();
        }
      }}
    >
      <SheetContent
        side="right"
        className="page-ambient flex w-full flex-col gap-0 overflow-y-auto border-foreground/10 bg-background p-0 sm:max-w-xl [&>button.absolute]:top-[26px] [&>button.absolute]:z-20"
      >
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-foreground/10 bg-background/90 px-6 py-4 backdrop-blur">
          <SheetTitle className="font-mono text-lg">{code}</SheetTitle>
          {o && <StatusPill s={o.status} />}
          <button
            onClick={() => detail.refetch()}
            className="ml-auto mr-8 grid h-9 w-9 place-items-center rounded-full hover:bg-foreground/5"
            aria-label="Reload order"
          >
            <RefreshCw className={cn("h-4 w-4", detail.isFetching && "animate-spin")} />
          </button>
        </div>
        <SheetDescription className="sr-only">Order details and actions</SheetDescription>
        {!d || !o ? (
          <p className="p-6 text-sm text-muted-foreground">
            {detail.isError ? errText(detail.error) : "Loading…"}
          </p>
        ) : (
          <div className="space-y-7 px-6 py-6">
            <Flags flags={o.flags} />

            <section className="space-y-1 text-sm">
              <p className="font-display text-2xl leading-tight">{o.name}</p>
              <p className="font-mono">{o.phone}</p>
              {o.email && (
                <p>
                  <a href={`mailto:${o.email}`} className="hover:text-gold-ink">
                    {o.email}
                  </a>
                </p>
              )}
              <p className="text-muted-foreground">
                {o.address}, {o.city}
              </p>
              {o.email && (
                <p className="text-xs text-muted-foreground">
                  Emailed:{" "}
                  {o.mailed
                    ? o.mailed
                        .split(",")
                        .map((k) => MAILED_LABEL[k] ?? k)
                        .join(", ")
                    : "nothing yet"}
                </p>
              )}
              <p className="pt-1 text-xs text-muted-foreground">
                {d.customer.orders} order{d.customer.orders === 1 ? "" : "s"} ·{" "}
                {d.customer.delivered} delivered ·{" "}
                <span className={d.customer.refused ? "text-destructive" : ""}>
                  {d.customer.refused} refused
                </span>
                {d.customer.blocked && (
                  <span className="text-destructive">
                    {" "}
                    · Blocked{d.customer.reason && `: ${d.customer.reason}`}
                  </span>
                )}
              </p>
              <div className="flex flex-wrap gap-2 pt-3">
                <a href={`tel:${o.phone}`} className={btnGhost}>
                  <Phone className="h-4 w-4" /> Call
                </a>
                {o.status === "new" && (
                  <a
                    href={waLink(o.phone, confirmText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={btnGhost}
                  >
                    <WhatsAppIcon className="h-4 w-4" /> Ask to confirm
                  </a>
                )}
                {shippedText && o.status === "shipped" && (
                  <a
                    href={waLink(o.phone, shippedText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={btnGhost}
                  >
                    <WhatsAppIcon className="h-4 w-4" /> Send tracking
                  </a>
                )}
                {manage && o.status === "shipped" && o.email && !o.mailed.includes("out") && (
                  <button
                    className={btnGhost}
                    disabled={outMail.isPending}
                    onClick={() => outMail.mutate(o.code)}
                  >
                    <Mail className="h-4 w-4" />
                    {outMail.isPending ? "Sending…" : "Email: out for delivery"}
                  </button>
                )}
                <a
                  href={`/admin/print?codes=${o.code}`}
                  target="_blank"
                  rel="noopener"
                  className={btnGhost}
                >
                  <Printer className="h-4 w-4" /> Print slip
                </a>
                {manage && (
                  <button
                    className={cn(btnGhost, !d.customer.blocked && "text-destructive")}
                    disabled={block.isPending}
                    onClick={() => {
                      if (d.customer.blocked)
                        return block.mutate({ phone: o.phone, blocked: false, reason: "" });
                      const reason = window.prompt(
                        `Block ${o.phone}? Their next orders will be flagged. Reason:`,
                        "Refused delivery",
                      );
                      if (reason !== null) block.mutate({ phone: o.phone, blocked: true, reason });
                    }}
                  >
                    <Ban className="h-4 w-4" /> {d.customer.blocked ? "Unblock" : "Block number"}
                  </button>
                )}
              </div>
            </section>

            <section className={cn(panel, "p-4")}>
              <ul className="space-y-2 text-sm">
                {d.items.map((it) => (
                  <li key={it.product_id} className="flex justify-between gap-3">
                    <span>
                      {it.qty} × {it.name}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatPrice(it.unit_price * it.qty)}
                    </span>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 space-y-1 border-t border-foreground/10 pt-3 text-sm">
                {(o.discount > 0 || o.delivery > 0) && (
                  <div className="flex justify-between text-muted-foreground">
                    <dt>Watches</dt>
                    <dd className="font-mono tabular-nums">{formatPrice(o.subtotal)}</dd>
                  </div>
                )}
                {o.discount > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <dt>Coupon {o.coupon}</dt>
                    <dd className="font-mono tabular-nums">−{formatPrice(o.discount)}</dd>
                  </div>
                )}
                {o.delivery > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <dt>Delivery</dt>
                    <dd className="font-mono tabular-nums">{formatPrice(o.delivery)}</dd>
                  </div>
                )}
                <div className="flex justify-between font-medium">
                  <dt>Cash to collect</dt>
                  <dd className="font-mono tabular-nums">{formatPrice(o.total)}</dd>
                </div>
                {o.status === "delivered" && (
                  <p className="pt-1 text-xs text-muted-foreground">
                    {o.cod_status === "received"
                      ? `Cash received from the courier ${when(o.cod_received_at)}`
                      : "Cash not yet received from the courier"}
                  </p>
                )}
              </dl>
              {(o.gift === 1 || o.notes) && (
                <div className="mt-3 space-y-1 border-t border-foreground/10 pt-3 text-xs text-muted-foreground">
                  {o.gift === 1 && (
                    <p>
                      Gift{o.recipient_name && ` for ${o.recipient_name}`}
                      {o.recipient_phone && ` (${o.recipient_phone})`}
                      {o.hide_prices === 1 && ", no prices in parcel"}
                      {o.gift_note && `. Message: "${o.gift_note}"`}
                    </p>
                  )}
                  {o.notes && <p>Customer note: {o.notes}</p>}
                </div>
              )}
            </section>

            {d.next.length > 0 && (
              <section>
                <h3 className="mb-2 text-xs font-medium text-muted-foreground">Move to</h3>
                <div className="flex flex-wrap gap-2">
                  {d.next
                    .filter((s) => manage || s === "packed" || s === "shipped")
                    .map((s) => {
                      const bad = s === "cancelled" || s === "refused" || s === "returned";
                      return (
                        <button
                          key={s}
                          disabled={update.isPending}
                          onClick={() => {
                            if (bad && !window.confirm(`Mark ${o.code} as ${STATUS_LABEL[s]}?`))
                              return;
                            update.mutate({ code: o.code, status: s });
                          }}
                          className={bad ? btnGhost : btnPrimary}
                        >
                          {STATUS_LABEL[s]}
                        </button>
                      );
                    })}
                </div>
              </section>
            )}

            <CourierBox
              order={o}
              manage={manage}
              courier={courier}
              tracking={tracking}
              setCourier={setCourier}
              setTracking={setTracking}
              onSave={() =>
                update.mutate({
                  code: o.code,
                  courier: courier ?? o.courier,
                  tracking: tracking ?? o.tracking,
                })
              }
              saving={update.isPending}
            />

            {d.claims.length > 0 && (
              <section>
                <h3 className="mb-2 text-xs font-medium text-muted-foreground">Requests</h3>
                <ul className="space-y-1 text-sm">
                  {d.claims.map((cl) => (
                    <li key={cl.id} className="flex items-center gap-2 capitalize">
                      {cl.kind} <Pill className="bg-foreground/10">{cl.status}</Pill>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="space-y-2">
              <textarea
                className={textarea}
                placeholder="Add a note (e.g. confirmed on call, deliver after 5 pm)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                aria-label="Note"
              />
              <button
                className={btnGhost}
                disabled={!note.trim() || update.isPending}
                onClick={() => update.mutate({ code: o.code, note })}
              >
                Add note
              </button>
            </section>

            <section>
              <h3 className="mb-2 text-xs font-medium text-muted-foreground">Timeline</h3>
              <ol className="space-y-2.5 border-l border-foreground/15 pl-4 text-sm">
                {d.events.map((ev, i) => (
                  <li key={i}>
                    <p>
                      {ev.kind === "placed"
                        ? "Order placed"
                        : ev.kind === "status"
                          ? `Status: ${ev.detail}`
                          : ev.kind === "courier"
                            ? `Courier: ${ev.detail}`
                            : ev.detail}
                      {ev.kind === "placed" && ev.detail && (
                        <span className="text-destructive"> · {ev.detail}</span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {when(ev.at)} · {ev.actor}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

type OrderInfo = NonNullable<Awaited<ReturnType<typeof adminOrder>>>["order"];

/** Book with PostEx in one press, or type in another courier's tracking number by hand. */
function CourierBox({
  order: o,
  manage,
  courier,
  tracking,
  setCourier,
  setTracking,
  onSave,
  saving,
}: {
  order: OrderInfo;
  manage: boolean;
  courier: string | null;
  tracking: string | null;
  setCourier: (v: string) => void;
  setTracking: (v: string) => void;
  onSave: () => void;
  saving: boolean;
}) {
  const qc = useQueryClient();
  const bookable = manage && !o.tracking && (o.status === "confirmed" || o.status === "packed");
  const cities = useQuery({
    queryKey: ["postex-cities"],
    queryFn: () => adminPostexCities(),
    enabled: bookable,
    staleTime: 6 * 3600_000,
  });
  const list = cities.data?.ok ? cities.data.cities : [];
  const match = list.find((c) => c.toLowerCase() === o.city.trim().toLowerCase()) ?? "";
  const [city, setCity] = useState("");
  const chosen = city || match;

  const book = useAct(() => adminBookPostex({ data: { code: o.code, city: chosen } }), {
    success: (r) => `Booked with PostEx. Tracking ${r.tracking}`,
    invalidate: REFRESH,
  });
  const [labelBusy, setLabelBusy] = useState(false);
  const label = async () => {
    setLabelBusy(true);
    try {
      const r = await adminPostexLabel({ data: { trackings: [o.tracking] } });
      if (!r.ok) toast.error(r.error);
      else {
        const bin = Uint8Array.from(atob(r.pdf), (ch) => ch.charCodeAt(0));
        window.open(URL.createObjectURL(new Blob([bin], { type: "application/pdf" })), "_blank");
      }
    } catch (e) {
      toast.error(errText(e));
    }
    setLabelBusy(false);
  };

  return (
    <section className={cn(panel, "space-y-3 p-4")}>
      <h3 className="flex items-center gap-2 text-sm font-medium">
        <Truck className="h-4 w-4 text-gold-ink" aria-hidden /> Courier
        {o.courier_status && (
          <span className="font-normal text-muted-foreground">· {o.courier_status}</span>
        )}
      </h3>

      {bookable && (
        <div className="space-y-2">
          {cities.isPending ? (
            <p className="text-xs text-muted-foreground">Loading PostEx cities…</p>
          ) : cities.data && !cities.data.ok ? (
            <p className="text-xs text-muted-foreground">
              {cities.data.error} You can still enter the courier and tracking number below.
            </p>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                className={input}
                value={chosen}
                onChange={(e) => setCity(e.target.value)}
                aria-label="PostEx delivery city"
              >
                <option value="">Choose the PostEx city…</option>
                {list.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                className={btnPrimary}
                disabled={!chosen || book.isPending}
                onClick={() => {
                  if (window.confirm(`Book ${o.code} with PostEx to ${chosen}?`)) book.mutate();
                }}
              >
                {book.isPending ? "Booking…" : "Book PostEx"}
              </button>
            </div>
          )}
          {!match && list.length > 0 && !city && (
            <p className="text-xs text-gold-ink">
              "{o.city}" isn't a PostEx city name. Pick the nearest one.
            </p>
          )}
          <button
            type="button"
            className="text-xs text-muted-foreground underline underline-offset-4"
            onClick={() => void qc.invalidateQueries({ queryKey: ["postex-cities"] })}
          >
            Reload cities
          </button>
        </div>
      )}

      {o.tracking && o.courier === "PostEx" && (
        <button className={cn(btnGhost, btnSm)} disabled={labelBusy} onClick={label}>
          <FileText className="h-3.5 w-3.5" /> {labelBusy ? "Getting label…" : "PostEx label (PDF)"}
        </button>
      )}

      {manage ? (
        <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
          <input
            className={input}
            placeholder="Courier (e.g. TCS)"
            value={courier ?? o.courier}
            onChange={(e) => setCourier(e.target.value)}
            aria-label="Courier"
          />
          <input
            className={input}
            placeholder="Tracking number"
            value={tracking ?? o.tracking}
            onChange={(e) => setTracking(e.target.value)}
            aria-label="Tracking number"
          />
          <button
            className={btnGhost}
            disabled={saving || (courier === null && tracking === null)}
            onClick={onSave}
          >
            Save
          </button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {o.tracking ? `${o.courier} · ${o.tracking}` : "Not booked yet."}
        </p>
      )}
    </section>
  );
}
