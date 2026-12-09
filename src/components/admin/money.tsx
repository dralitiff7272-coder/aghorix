// Money: cash the couriers still owe, coupons, and how the shop is doing.

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";

import {
  adminCash,
  adminCashReceived,
  adminCoupons,
  adminOrdersCsv,
  adminReports,
  adminSaveCoupon,
} from "@/lib/admin.functions";
import { formatPrice } from "@/components/aghorix/watches";
import { cn } from "@/lib/utils";

import {
  Chips,
  Field,
  ListState,
  PageHead,
  Pill,
  btnGhost,
  btnPrimary,
  btnSm,
  digits,
  download,
  errText,
  input,
  panel,
  useAct,
  when,
} from "./ui";

/* ---------------- Cash on Delivery ---------------- */

export function CashTab() {
  const cash = useQuery({ queryKey: ["cash"], queryFn: () => adminCash() });
  const [picked, setPicked] = useState<string[]>([]);
  const received = useAct((codes: string[]) => adminCashReceived({ data: { codes } }), {
    success: (r) => `Marked ${formatPrice(r.total)} as received`,
    invalidate: ["cash", "overview", "orders", "order"],
    onOk: () => setPicked([]),
  });
  const pending = cash.data?.pending ?? [];
  const pickedTotal = pending
    .filter((p) => picked.includes(p.code))
    .reduce((s, p) => s + p.total, 0);
  const all = pending.length > 0 && picked.length === pending.length;

  return (
    <div>
      <PageHead
        title="Cash"
        note="Delivered orders whose cash the courier hasn't paid you yet. When a courier payment lands in your bank, tick the orders it covers and mark them received."
      >
        {picked.length > 0 && (
          <button
            className={btnPrimary}
            disabled={received.isPending}
            onClick={() => {
              if (
                window.confirm(
                  `Mark ${picked.length} order${picked.length > 1 ? "s" : ""}, ${formatPrice(pickedTotal)}, as received?`,
                )
              )
                received.mutate(picked);
            }}
          >
            Mark {formatPrice(pickedTotal)} received
          </button>
        )}
      </PageHead>

      {!!cash.data?.byCourier.length && (
        <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/10 md:grid-cols-4">
          {cash.data.byCourier.map((c) => (
            <div key={c.courier} className="bg-background/80 px-4 py-3.5">
              <dt className="text-xs text-muted-foreground">{c.courier} owes</dt>
              <dd className="mt-1 font-mono text-lg tabular-nums">{formatPrice(c.value)}</dd>
              <dd className="text-xs text-muted-foreground">
                {c.n} order{c.n > 1 ? "s" : ""}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <div className={cn(panel, "overflow-hidden")}>
        <ListState
          q={cash}
          empty="Every delivered order has been paid for."
          isEmpty={!pending.length}
        />
        {pending.length > 0 && (
          <table className="w-full text-sm">
            <thead className="border-b border-foreground/10 text-left text-xs text-muted-foreground">
              <tr>
                <th className="w-11 py-2.5 pl-4">
                  <input
                    type="checkbox"
                    checked={all}
                    onChange={() => setPicked(all ? [] : pending.map((p) => p.code))}
                    className="h-4 w-4 accent-[var(--gold-ink)]"
                    aria-label="Select all"
                  />
                </th>
                <th className="py-2.5 font-medium">Order</th>
                <th className="hidden py-2.5 font-medium md:table-cell">Courier</th>
                <th className="hidden py-2.5 font-medium sm:table-cell">Delivered</th>
                <th className="py-2.5 pr-4 text-right font-medium">Cash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-foreground/10">
              {pending.map((p) => (
                <tr
                  key={p.code}
                  className={cn(
                    "cursor-pointer hover:bg-foreground/[0.03]",
                    picked.includes(p.code) && "bg-gold-ink/[0.06]",
                  )}
                  onClick={() =>
                    setPicked((x) =>
                      x.includes(p.code) ? x.filter((c) => c !== p.code) : [...x, p.code],
                    )
                  }
                >
                  <td className="py-3 pl-4">
                    <input
                      type="checkbox"
                      checked={picked.includes(p.code)}
                      readOnly
                      tabIndex={-1}
                      className="pointer-events-none h-4 w-4 accent-[var(--gold-ink)]"
                      aria-label={`Select ${p.code}`}
                    />
                  </td>
                  <td className="py-3">
                    <span className="block font-mono">{p.code}</span>
                    <span className="block text-xs text-muted-foreground">
                      {p.name} · {p.city}
                    </span>
                  </td>
                  <td className="hidden py-3 md:table-cell">
                    {p.courier || "—"}
                    {p.tracking && (
                      <span className="block font-mono text-xs text-muted-foreground">
                        {p.tracking}
                      </span>
                    )}
                  </td>
                  <td className="hidden py-3 text-muted-foreground sm:table-cell">
                    {when(p.updated_at)}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono tabular-nums">
                    {formatPrice(p.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {!!cash.data?.received.length && (
        <section className="mt-8">
          <h2 className="mb-3 font-display text-2xl">Received lately</h2>
          <ul className={cn(panel, "divide-y divide-foreground/10 text-sm")}>
            {cash.data.received.map((r) => (
              <li key={r.code} className="flex items-center gap-3 px-4 py-2.5">
                <span className="font-mono">{r.code}</span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground">
                  {r.name} · {r.courier || "No courier"} · {when(r.cod_received_at)}
                </span>
                <span className="font-mono tabular-nums">{formatPrice(r.total)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ---------------- Coupons ---------------- */

type Coupon = Awaited<ReturnType<typeof adminCoupons>>[number];
type CouponDraft = {
  code: string;
  kind: "percent" | "fixed";
  value: string;
  minTotal: string;
  maxUses: string;
  expiresAt: string;
  active: boolean;
};
const blankCoupon: CouponDraft = {
  code: "",
  kind: "percent",
  value: "",
  minTotal: "",
  maxUses: "",
  expiresAt: "",
  active: true,
};
/** "2026-12-31 18:59:59" (end of that day in Pakistan, in UTC) back to "2026-12-31". */
const pkDate = (utc: string | null) =>
  utc
    ? new Date(new Date(`${utc.replace(" ", "T")}Z`).getTime() + 5 * 3600_000)
        .toISOString()
        .slice(0, 10)
    : "";

export function CouponsTab() {
  const list = useQuery({ queryKey: ["coupons"], queryFn: () => adminCoupons() });
  const [d, setD] = useState<CouponDraft | null>(null);
  const [editing, setEditing] = useState(false);
  const save = useAct(
    (x: CouponDraft) =>
      adminSaveCoupon({
        data: {
          code: x.code,
          kind: x.kind,
          value: Number(x.value),
          minTotal: Number(x.minTotal) || 0,
          maxUses: x.maxUses ? Number(x.maxUses) : null,
          expiresAt: x.expiresAt || null,
          active: x.active,
        },
      }),
    { success: "Coupon saved", invalidate: ["coupons"], onOk: () => setD(null) },
  );
  const edit = (c: Coupon) => {
    setEditing(true);
    setD({
      code: c.code,
      kind: c.kind,
      value: String(c.value),
      minTotal: c.min_total ? String(c.min_total) : "",
      maxUses: c.max_uses ? String(c.max_uses) : "",
      expiresAt: pkDate(c.expires_at),
      active: c.active === 1,
    });
  };
  const set = <K extends keyof CouponDraft>(k: K, v: CouponDraft[K]) =>
    setD((x) => (x ? { ...x, [k]: v } : x));
  const valueOk = d && Number(d.value) > 0 && (d.kind === "fixed" || Number(d.value) <= 90);

  return (
    <div>
      <PageHead
        title="Coupons"
        note="Customers type the code at checkout. The discount comes off the watches, before delivery."
      >
        {!d && (
          <button
            className={btnPrimary}
            onClick={() => {
              setEditing(false);
              setD(blankCoupon);
            }}
          >
            <Plus className="h-4 w-4" /> New coupon
          </button>
        )}
      </PageHead>

      {d && (
        <form
          className={cn(panel, "mb-6 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4")}
          onSubmit={(e) => {
            e.preventDefault();
            if (valueOk && d.code.trim()) save.mutate(d);
          }}
        >
          <Field label="Code" hint="3–20 letters, numbers or dashes">
            <input
              className={cn(input, "font-mono uppercase")}
              value={d.code}
              disabled={editing}
              onChange={(e) => set("code", e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))}
              maxLength={20}
              placeholder="EID10"
            />
          </Field>
          <Field label="Discount">
            <div className="flex gap-2">
              <input
                className={input}
                inputMode="numeric"
                value={d.value}
                onChange={(e) => set("value", digits(e.target.value))}
                placeholder={d.kind === "percent" ? "10" : "1000"}
                aria-invalid={!valueOk}
              />
              <select
                className={cn(input, "w-28 shrink-0")}
                value={d.kind}
                onChange={(e) => set("kind", e.target.value as CouponDraft["kind"])}
                aria-label="Discount kind"
              >
                <option value="percent">% off</option>
                <option value="fixed">Rs off</option>
              </select>
            </div>
          </Field>
          <Field label="Minimum order (Rs)" hint="Empty = any order">
            <input
              className={input}
              inputMode="numeric"
              value={d.minTotal}
              onChange={(e) => set("minTotal", digits(e.target.value))}
            />
          </Field>
          <Field label="Uses allowed" hint="Empty = no limit">
            <input
              className={input}
              inputMode="numeric"
              value={d.maxUses}
              onChange={(e) => set("maxUses", digits(e.target.value))}
            />
          </Field>
          <Field label="Last day" hint="Works until the end of this day. Empty = no end.">
            <input
              type="date"
              className={input}
              value={d.expiresAt}
              onChange={(e) => set("expiresAt", e.target.value)}
            />
          </Field>
          <label className="flex items-center gap-3 self-center pt-4 text-sm">
            <input
              type="checkbox"
              checked={d.active}
              onChange={(e) => set("active", e.target.checked)}
              className="h-4 w-4 accent-[var(--gold-ink)]"
            />
            Switched on
          </label>
          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-2 lg:justify-end lg:self-end">
            <button type="button" className={btnGhost} onClick={() => setD(null)}>
              Cancel
            </button>
            <button className={btnPrimary} disabled={!valueOk || !d.code.trim() || save.isPending}>
              {editing ? "Save coupon" : "Create coupon"}
            </button>
          </div>
        </form>
      )}

      <div className={cn(panel, "overflow-hidden")}>
        <ListState q={list} empty="No coupons yet." isEmpty={!list.data?.length} />
        {!!list.data?.length && (
          <ul className="divide-y divide-foreground/10">
            {list.data.map((c) => {
              const expired =
                c.expires_at && new Date(`${c.expires_at.replace(" ", "T")}Z`) < new Date();
              const usedUp = c.max_uses !== null && c.used >= c.max_uses;
              return (
                <li
                  key={c.code}
                  className={cn(
                    "flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3",
                    (!c.active || expired || usedUp) && "opacity-60",
                  )}
                >
                  <span className="font-mono text-base">{c.code}</span>
                  <span className="text-sm">
                    {c.kind === "percent" ? `${c.value}% off` : `${formatPrice(c.value)} off`}
                    {c.min_total > 0 && (
                      <span className="text-muted-foreground">
                        {" "}
                        over {formatPrice(c.min_total)}
                      </span>
                    )}
                  </span>
                  {!c.active ? (
                    <Pill className="bg-foreground/10 text-muted-foreground">Off</Pill>
                  ) : expired ? (
                    <Pill className="bg-foreground/10 text-muted-foreground">Ended</Pill>
                  ) : usedUp ? (
                    <Pill className="bg-foreground/10 text-muted-foreground">Used up</Pill>
                  ) : (
                    <Pill className="bg-emerald-500/15 text-emerald-300 light:text-emerald-700">
                      Live
                    </Pill>
                  )}
                  <span className="ml-auto text-xs text-muted-foreground">
                    Used {c.used}
                    {c.max_uses ? ` of ${c.max_uses}` : ""} · {formatPrice(c.given)} given
                    {c.expires_at && ` · until ${pkDate(c.expires_at)}`}
                  </span>
                  <button className={cn(btnGhost, btnSm)} onClick={() => edit(c)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ---------------- Reports ---------------- */

type Bucket = { label: string; title: string; value: number; orders: number };

/** Daily figures for short periods, weekly for longer ones, with empty days filled in. */
function buckets(daily: { day: string; orders: number; value: number }[], days: number): Bucket[] {
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const today = new Date(Date.now() + 5 * 3600_000);
  const out: Bucket[] = [];
  const weekly = days > 45;
  const step = weekly ? 7 : 1;
  for (let back = days - 1; back >= 0; back -= step) {
    let value = 0;
    let orders = 0;
    let first = "";
    for (let k = 0; k < step && back - k >= 0; k++) {
      const day = new Date(today.getTime() - (back - k) * 86_400_000).toISOString().slice(0, 10);
      if (!first) first = day;
      const r = byDay.get(day);
      value += r?.value ?? 0;
      orders += r?.orders ?? 0;
    }
    const dt = new Date(`${first}T00:00:00Z`);
    const label = dt.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
    out.push({
      label,
      title: `${weekly ? "Week of " : ""}${label}: ${orders} order${orders === 1 ? "" : "s"}, ${formatPrice(value)}`,
      value,
      orders,
    });
  }
  return out;
}

export function ReportsTab() {
  const [days, setDays] = useState(30);
  const rep = useQuery({
    queryKey: ["reports", days],
    queryFn: () => adminReports({ data: { days } }),
  });
  const [csvBusy, setCsvBusy] = useState(false);

  const csv = async () => {
    setCsvBusy(true);
    try {
      const rows = await adminOrdersCsv({ data: { days } });
      if (!rows.length) toast("No orders in this period.");
      else {
        const cols = Object.keys(rows[0]!);
        const cell = (v: unknown) => {
          const s = v === null || v === undefined ? "" : String(v);
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        };
        const text = [
          cols.join(","),
          ...rows.map((r) => cols.map((c) => cell(r[c])).join(",")),
        ].join("\n");
        download(
          `aghorix-orders-${days}d-${new Date().toISOString().slice(0, 10)}.csv`,
          "﻿" + text,
          "text/csv",
        );
      }
    } catch (e) {
      toast.error(errText(e));
    }
    setCsvBusy(false);
  };

  const r = rep.data;
  const series = r ? buckets(r.daily, days) : [];
  const peak = Math.max(1, ...series.map((b) => b.value));
  const topQty = Math.max(1, ...(r?.products.map((p) => p.qty) ?? [1]));
  const t = r?.totals;

  return (
    <div>
      <PageHead
        title="Reports"
        note="Orders are counted on the day they were placed, Pakistan time."
      >
        <Chips
          label="Period"
          value={days}
          onChange={setDays}
          options={[
            { v: 7, label: "7 days" },
            { v: 30, label: "30 days" },
            { v: 90, label: "90 days" },
            { v: 365, label: "1 year" },
          ]}
        />
        <button className={btnGhost} disabled={csvBusy} onClick={csv}>
          <Download className="h-4 w-4" /> {csvBusy ? "Preparing…" : "Orders CSV"}
        </button>
      </PageHead>

      {!r ? (
        <ListState q={rep} empty="" isEmpty={false} />
      ) : (
        <div className="space-y-8">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/10 md:grid-cols-5">
            {[
              { k: "Orders", v: String(t?.orders ?? 0) },
              { k: "Ordered value", v: formatPrice(t?.value ?? 0) },
              { k: "Delivered value", v: formatPrice(t?.delivered ?? 0) },
              { k: "Coupon discounts", v: formatPrice(t?.discounts ?? 0) },
              { k: "Refused / cancelled", v: `${t?.refused ?? 0} / ${t?.cancelled ?? 0}` },
            ].map((s) => (
              <div key={s.k} className="bg-background/80 px-4 py-3.5">
                <dt className="text-xs text-muted-foreground">{s.k}</dt>
                <dd className="mt-1 font-mono text-lg tabular-nums">{s.v}</dd>
              </div>
            ))}
          </dl>

          <section className={cn(panel, "p-5")}>
            <h2 className="font-display text-2xl">Orders by {days > 45 ? "week" : "day"}</h2>
            <p className="mb-4 text-xs text-muted-foreground">
              Value of orders placed, not counting cancelled ones.
            </p>
            <div
              className="flex h-44 items-end gap-[3px]"
              role="img"
              aria-label={`Order value by ${days > 45 ? "week" : "day"}`}
            >
              {series.map((b) => (
                <div
                  key={b.label}
                  className="group relative flex h-full flex-1 items-end"
                  title={b.title}
                >
                  <div
                    className={cn(
                      "w-full rounded-t-[3px] transition-colors",
                      b.value ? "bg-gold-ink/70 group-hover:bg-gold-ink" : "bg-foreground/10",
                    )}
                    style={{ height: b.value ? `${Math.max(3, (b.value / peak) * 100)}%` : "2px" }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
              <span>{series[0]?.label}</span>
              <span>Peak {formatPrice(peak === 1 ? 0 : peak)}</span>
              <span>{series.at(-1)?.label}</span>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className={cn(panel, "p-5")}>
              <h2 className="mb-4 font-display text-2xl">Best sellers</h2>
              {!r.products.length ? (
                <p className="text-sm text-muted-foreground">No sales in this period.</p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {r.products.map((p) => (
                    <li key={p.product_id}>
                      <div className="flex justify-between gap-3">
                        <span className="truncate">{p.name}</span>
                        <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                          {p.qty} · {formatPrice(p.value)}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-foreground/[0.06]">
                        <div
                          className="h-full rounded-full bg-gold-ink/70"
                          style={{ width: `${(p.qty / topQty) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={cn(panel, "p-5")}>
              <h2 className="mb-4 font-display text-2xl">Cities</h2>
              {!r.cities.length ? (
                <p className="text-sm text-muted-foreground">No orders in this period.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="pb-2 font-medium">City</th>
                      <th className="pb-2 text-right font-medium">Orders</th>
                      <th className="pb-2 text-right font-medium">Delivered</th>
                      <th className="pb-2 text-right font-medium">Refused</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-foreground/10 tabular-nums">
                    {r.cities.map((c) => (
                      <tr key={c.city}>
                        <td className="py-1.5 capitalize">{c.city.toLowerCase()}</td>
                        <td className="py-1.5 text-right font-mono">{c.orders}</td>
                        <td className="py-1.5 text-right font-mono">{c.delivered}</td>
                        <td
                          className={cn(
                            "py-1.5 text-right font-mono",
                            c.refused && "text-destructive",
                          )}
                        >
                          {c.refused}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </div>

          {!!r.couriers.length && (
            <section className={cn(panel, "p-5")}>
              <h2 className="mb-4 font-display text-2xl">Couriers</h2>
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="pb-2 font-medium">Courier</th>
                    <th className="pb-2 text-right font-medium">Shipped</th>
                    <th className="pb-2 text-right font-medium">Delivered</th>
                    <th className="pb-2 text-right font-medium">Refused</th>
                    <th className="pb-2 text-right font-medium">Refusal rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-foreground/10 tabular-nums">
                  {r.couriers.map((c) => {
                    const decided = c.delivered + c.refused;
                    return (
                      <tr key={c.courier}>
                        <td className="py-1.5">{c.courier}</td>
                        <td className="py-1.5 text-right font-mono">{c.shipped}</td>
                        <td className="py-1.5 text-right font-mono">{c.delivered}</td>
                        <td className="py-1.5 text-right font-mono">{c.refused}</td>
                        <td className="py-1.5 text-right font-mono">
                          {decided ? `${Math.round((c.refused / decided) * 100)}%` : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
