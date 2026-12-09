// Shared pieces of the admin panel: buttons, fields, status pills, list states and the
// "do it, toast it, refresh it" mutation helper. Styled with the shop's own tokens so the panel
// reads as the back room of the same showroom.

import { createContext, useContext, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Star } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import type { Admin, Perm } from "@/server/admin-auth.server";

/* ---------------- Who is signed in ---------------- */

export type { Perm };
export type AdminInfo = Admin;

const AdminCtx = createContext<AdminInfo | null>(null);
export const AdminProvider = AdminCtx.Provider;
export function useAdmin() {
  const a = useContext(AdminCtx);
  if (!a) throw new Error("useAdmin outside the admin panel");
  return a;
}
export const useCan = () => {
  const a = useAdmin();
  return (p: Perm) => a.perms.includes(p);
};

export type TabId =
  | "today"
  | "orders"
  | "cash"
  | "watches"
  | "customers"
  | "claims"
  | "reviews"
  | "coupons"
  | "reports"
  | "content"
  | "settings"
  | "staff"
  | "activity";
/** Opens another section, optionally with an order filter (`go("orders", "new")`). */
export type Go = (tab: TabId, status?: string) => void;

/* ---------------- Styles ---------------- */

export const btn =
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-[color,background-color,border-color,filter] disabled:pointer-events-none disabled:opacity-45";
export const btnPrimary = cn(btn, "bg-gold text-on-gold hover:bg-gold-soft");
export const btnGhost = cn(
  btn,
  "border border-foreground/15 text-foreground hover:border-foreground/40 hover:bg-foreground/[0.03]",
);
export const btnDanger = cn(
  btn,
  "border border-destructive/30 text-destructive hover:border-destructive/60 hover:bg-destructive/5",
);
export const btnSm = "h-8 px-3 text-xs";
export const input =
  "h-10 w-full rounded-xl border border-foreground/15 bg-foreground/[0.03] px-3 text-sm text-foreground placeholder:text-foreground/40 transition-colors focus:border-gold focus:outline-none disabled:opacity-60";
export const textarea = cn(input, "h-auto min-h-20 resize-y py-2.5 leading-relaxed");
export const panel = "rounded-2xl border border-foreground/10 bg-card/60";

/* ---------------- Formatting ---------------- */

/** "12 Dec, 4:05 pm" in Pakistan time, from D1's UTC "YYYY-MM-DD HH:MM:SS" or an ISO string. */
export const when = (utc: string | null | undefined) => {
  if (!utc) return "";
  const d = new Date(utc.includes("T") ? utc : `${utc.replace(" ", "T")}Z`);
  return d.toLocaleString("en-GB", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};
export const waNumber = (phone: string) => `92${phone.replace(/^0/, "")}`;
export const waLink = (phone: string, text: string) =>
  `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;
export const errText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
export const digits = (s: string) => s.replace(/[^\d]/g, "");

/** Saves text as a file the browser downloads. */
export function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ---------------- Order status ---------------- */

export type Status =
  "new" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled" | "refused" | "returned";
export const STATUS_LABEL: Record<Status, string> = {
  new: "New",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refused: "Refused",
  returned: "Returned",
};
const STATUS_TONE: Record<Status, string> = {
  new: "bg-gold-ink/15 text-gold-ink",
  confirmed: "bg-sky-500/15 text-sky-300 light:text-sky-700",
  packed: "bg-violet-500/15 text-violet-300 light:text-violet-700",
  shipped: "bg-amber-500/15 text-amber-300 light:text-amber-700",
  delivered: "bg-emerald-500/15 text-emerald-300 light:text-emerald-700",
  cancelled: "bg-foreground/10 text-muted-foreground",
  refused: "bg-destructive/15 text-destructive",
  returned: "bg-foreground/10 text-muted-foreground",
};

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusPill({ s }: { s: Status }) {
  return <Pill className={STATUS_TONE[s]}>{STATUS_LABEL[s]}</Pill>;
}

const FLAG_LABEL: Record<string, string> = {
  blocked: "Blocked number",
  "repeat-refuser": "Refused before",
  duplicate: "Second open order",
};
export function Flags({ flags }: { flags: string }) {
  if (!flags) return null;
  return (
    <span className="inline-flex flex-wrap gap-1">
      {flags.split(",").map((f) => (
        <Pill key={f} className="bg-destructive/12 text-[11px] text-destructive">
          <AlertTriangle className="h-3 w-3" aria-hidden />
          {FLAG_LABEL[f] ?? f}
        </Pill>
      ))}
    </span>
  );
}

export function Stars({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cn("inline-flex", className)} aria-label={`${n} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden
          className={cn(
            "h-3.5 w-3.5",
            i <= n ? "fill-gold-ink text-gold-ink" : "text-foreground/25",
          )}
        />
      ))}
    </span>
  );
}

/* ---------------- Layout ---------------- */

/** The heading every section opens with: title, one line of help, and its actions. */
export function PageHead({
  title,
  note,
  children,
}: {
  title: string;
  note?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-4xl leading-none tracking-[-0.01em] md:text-[2.75rem]">
          {title}
        </h1>
        {note && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted-foreground/80">{hint}</span>}
    </label>
  );
}

/** A row of chips where exactly one is chosen (filters, periods, kinds). */
export function Chips<T extends string | number | undefined>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { v: T; label: string; n?: number | undefined }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          type="button"
          key={o.label}
          onClick={() => onChange(o.v)}
          aria-pressed={value === o.v}
          className={cn(
            "h-9 shrink-0 rounded-full border px-3.5 text-sm transition-colors",
            value === o.v
              ? "border-foreground bg-foreground text-background"
              : "border-foreground/15 text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
          {o.n ? (
            <span className="ml-1.5 font-mono text-xs tabular-nums opacity-70">{o.n}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

/** Loading, error and empty states for a query-backed list. Returns null when there is data. */
export function ListState({
  q,
  empty,
  isEmpty,
}: {
  q: { isPending: boolean; isError: boolean; error: unknown };
  empty: string;
  isEmpty: boolean;
}) {
  if (q.isPending) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>;
  if (q.isError) return <p className="p-6 text-sm text-destructive">{errText(q.error)}</p>;
  if (isEmpty) return <p className="p-6 text-sm text-muted-foreground">{empty}</p>;
  return null;
}

/* ---------------- Mutations ---------------- */

type Res = { ok: true } | { ok: false; error: string };

/**
 * A server action from a button: shows the error or a success toast, then refreshes the named
 * queries so every count on screen stays true.
 */
export function useAct<A, R extends Res>(
  fn: (a: A) => Promise<R>,
  opts: {
    success?: string | ((r: Extract<R, { ok: true }>) => string) | undefined;
    invalidate?: string[] | undefined;
    onOk?: ((r: Extract<R, { ok: true }>) => void) | undefined;
  } = {},
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r) => {
      const res = r as Res;
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const ok = r as Extract<R, { ok: true }>;
      const msg = typeof opts.success === "function" ? opts.success(ok) : opts.success;
      if (msg) toast.success(msg);
      for (const key of opts.invalidate ?? []) void qc.invalidateQueries({ queryKey: [key] });
      opts.onOk?.(ok);
    },
    onError: (e) => toast.error(errText(e)),
  });
}
