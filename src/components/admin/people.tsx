// People: customers (and blocked numbers), the team who can sign in, and the record of changes.

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Ban, Plus, Search } from "lucide-react";

import {
  adminAudit,
  adminCustomers,
  adminSaveStaff,
  adminSetBlocked,
  adminStaff,
} from "@/lib/admin.functions";
import { formatPrice } from "@/components/aghorix/watches";
import { cn } from "@/lib/utils";

import {
  Field,
  ListState,
  PageHead,
  Pill,
  btnGhost,
  btnPrimary,
  btnSm,
  input,
  panel,
  useAct,
  useAdmin,
  useCan,
  when,
} from "./ui";

/* ---------------- Customers ---------------- */

export function CustomersTab() {
  const can = useCan();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [blockedOnly, setBlockedOnly] = useState(false);
  const [newBlock, setNewBlock] = useState("");
  const list = useQuery({
    queryKey: ["customers", search, blockedOnly],
    queryFn: () => adminCustomers({ data: { q: search || undefined, blockedOnly } }),
  });
  const block = useAct(
    (data: { phone: string; blocked: boolean; reason: string }) => adminSetBlocked({ data }),
    { invalidate: ["customers", "order"], onOk: () => setNewBlock("") },
  );

  return (
    <div>
      <PageHead
        title="Customers"
        note="Everyone who has ordered. Orders from a blocked number still arrive, flagged, so you can decide."
      />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <form
          className="relative md:w-72"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(q.trim());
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
            placeholder="Phone, name or city"
            aria-label="Search customers"
          />
        </form>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={blockedOnly}
            onChange={(e) => setBlockedOnly(e.target.checked)}
            className="h-4 w-4 accent-[var(--gold-ink)]"
          />
          Blocked only
        </label>
        {can("orders.manage") && (
          <form
            className="flex gap-2 md:ml-auto"
            onSubmit={(e) => {
              e.preventDefault();
              if (newBlock.trim())
                block.mutate({ phone: newBlock, blocked: true, reason: "Added by hand" });
            }}
          >
            <input
              className={cn(input, "md:w-44")}
              value={newBlock}
              onChange={(e) => setNewBlock(e.target.value)}
              placeholder="03XX XXXXXXX"
              aria-label="Number to block"
              inputMode="tel"
            />
            <button className={btnGhost} disabled={block.isPending}>
              <Ban className="h-4 w-4" /> Block
            </button>
          </form>
        )}
      </div>
      <div className={cn(panel, "overflow-hidden")}>
        <ListState q={list} empty="No customers here yet." isEmpty={!list.data?.length} />
        {!!list.data?.length && (
          <ul className="divide-y divide-foreground/10">
            {list.data.map((c) => (
              <li
                key={c.phone}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm"
              >
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{c.name || "Unknown"}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · <span className="font-mono">{c.phone}</span>
                    {c.city && ` · ${c.city}`}
                  </span>
                  {c.blocked === 1 && (
                    <span className="block text-xs text-destructive">
                      Blocked{c.block_reason && `: ${c.block_reason}`}
                    </span>
                  )}
                </span>
                <span className="text-xs text-muted-foreground">
                  {c.orders} orders · {c.delivered} delivered ·{" "}
                  <span className={c.refused ? "text-destructive" : ""}>{c.refused} refused</span> ·{" "}
                  {formatPrice(c.spent)}
                </span>
                {can("orders.manage") && (
                  <button
                    className={cn(btnGhost, btnSm)}
                    disabled={block.isPending}
                    onClick={() =>
                      block.mutate({
                        phone: c.phone,
                        blocked: c.blocked !== 1,
                        reason: c.blocked === 1 ? "" : "Blocked by admin",
                      })
                    }
                  >
                    {c.blocked === 1 ? "Unblock" : "Block"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ---------------- Staff ---------------- */

type Role = "owner" | "manager" | "packer";
const ROLE_NOTE: Record<Role, string> = {
  owner: "Everything, including site text, settings, backups and the team",
  manager: "Orders, courier, cash, watches, customers, coupons, requests, reviews, reports",
  packer: "Sees orders and marks them packed or shipped",
};

export function StaffTab() {
  const me = useAdmin();
  const list = useQuery({ queryKey: ["staff"], queryFn: () => adminStaff() });
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("packer");
  const save = useAct(
    (data: { email: string; role: Role; active: boolean }) => adminSaveStaff({ data }),
    { success: "Team updated", invalidate: ["staff"], onOk: () => setEmail("") },
  );

  return (
    <div>
      <PageHead
        title="Team"
        note="People who can sign in. They enter their email and get a 6-digit code by email. Owner emails set on the server (OWNER_EMAILS) can always sign in."
      />
      <form
        className={cn(panel, "mb-6 grid gap-4 p-5 md:grid-cols-[1fr_12rem_auto] md:items-end")}
        onSubmit={(e) => {
          e.preventDefault();
          if (email.trim()) save.mutate({ email, role, active: true });
        }}
      >
        <Field label="Email">
          <input
            type="email"
            className={input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@gmail.com"
            autoComplete="off"
          />
        </Field>
        <Field label="Role">
          <select className={input} value={role} onChange={(e) => setRole(e.target.value as Role)}>
            <option value="packer">Packer</option>
            <option value="manager">Manager</option>
            <option value="owner">Owner</option>
          </select>
        </Field>
        <button className={btnPrimary} disabled={!email.trim() || save.isPending}>
          <Plus className="h-4 w-4" /> Add
        </button>
        <p className="text-xs text-muted-foreground md:col-span-3">{ROLE_NOTE[role]}.</p>
      </form>

      <div className={cn(panel, "overflow-hidden")}>
        <ListState
          q={list}
          empty="Only the owner emails can sign in so far."
          isEmpty={!list.data?.length}
        />
        {!!list.data?.length && (
          <ul className="divide-y divide-foreground/10">
            {list.data.map((s) => {
              const r = s.role as Role;
              return (
                <li
                  key={s.email}
                  className={cn(
                    "flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm",
                    !s.active && "opacity-55",
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {s.email}
                      {s.email === me.email && (
                        <span className="text-muted-foreground"> (you)</span>
                      )}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {s.active
                        ? s.last_login
                          ? `Last signed in ${when(s.last_login)}`
                          : "Hasn't signed in yet"
                        : "Removed"}
                    </span>
                  </span>
                  <select
                    className={cn(input, "h-8 w-32 text-xs")}
                    value={r}
                    disabled={save.isPending || !s.active}
                    onChange={(e) =>
                      save.mutate({ email: s.email, role: e.target.value as Role, active: true })
                    }
                    aria-label={`Role for ${s.email}`}
                  >
                    <option value="packer">Packer</option>
                    <option value="manager">Manager</option>
                    <option value="owner">Owner</option>
                  </select>
                  {s.active ? (
                    <button
                      className={cn(btnGhost, btnSm, "text-destructive")}
                      disabled={save.isPending}
                      onClick={() => {
                        if (window.confirm(`Remove ${s.email}? They are signed out at once.`))
                          save.mutate({ email: s.email, role: r, active: false });
                      }}
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      className={cn(btnGhost, btnSm)}
                      disabled={save.isPending}
                      onClick={() => save.mutate({ email: s.email, role: r, active: true })}
                    >
                      Restore
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ---------------- Activity ---------------- */

export function ActivityTab() {
  const log = useQuery({ queryKey: ["audit"], queryFn: () => adminAudit() });
  return (
    <div>
      <PageHead
        title="Activity"
        note="Every change made in this panel: watches, prices, stock, coupons, content, the team and blocked numbers. Order changes are also in each order's timeline."
      />
      <div className={cn(panel, "overflow-hidden")}>
        <ListState q={log} empty="Nothing changed yet." isEmpty={!log.data?.length} />
        {!!log.data?.length && (
          <ul className="divide-y divide-foreground/10 text-sm">
            {log.data.map((a, i) => (
              <li key={i} className="grid gap-1 px-4 py-3 md:grid-cols-[9rem_14rem_1fr] md:gap-4">
                <span className="text-xs text-muted-foreground">{when(a.at)}</span>
                <span className="truncate">{a.actor}</span>
                <span className="min-w-0">
                  <Pill className="mr-2 bg-foreground/[0.07] font-mono text-[11px]">
                    {a.action}
                  </Pill>
                  {a.target}
                  {a.detail && (
                    <span
                      className="mt-0.5 block truncate text-xs text-muted-foreground"
                      title={a.detail}
                    >
                      {a.detail}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
