import { useState, type ComponentType } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Banknote,
  ArrowLeft,
  ClipboardList,
  History,
  LifeBuoy,
  LogOut,
  MessageSquareQuote,
  Moon,
  Settings2,
  Sun,
  Sunrise,
  Tag,
  Type,
  UserCog,
  Users,
  Watch,
} from "lucide-react";
import { toast } from "sonner";

import {
  adminHome,
  adminRequestCode,
  adminSession,
  adminSignOut,
  adminVerifyCode,
} from "@/lib/admin.functions";
import { CashTab, CouponsTab, ReportsTab } from "@/components/admin/money";
import { ClaimsTab, ReviewsTab } from "@/components/admin/care";
import { OrdersTab, TodayTab } from "@/components/admin/orders";
import { ActivityTab, CustomersTab, StaffTab } from "@/components/admin/people";
import { ContentTab, SettingsTab } from "@/components/admin/site";
import {
  AdminProvider,
  btnGhost,
  btnPrimary,
  errText,
  input,
  type AdminInfo,
  type Perm,
  type Status,
  type TabId,
} from "@/components/admin/ui";
import { WatchesTab } from "@/components/admin/watches";
import { Logo, Wordmark } from "@/components/aghorix/brand";
import { useTheme } from "@/components/aghorix/hooks";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";

type Search = { tab?: TabId | undefined; status?: string | undefined };

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Admin · AG HORIX" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  validateSearch: (s: Record<string, unknown>): Search => ({
    tab: typeof s["tab"] === "string" ? (s["tab"] as TabId) : undefined,
    status: typeof s["status"] === "string" ? s["status"] : undefined,
  }),
  loader: () => adminSession(),
  component: AdminPage,
});

/* ---------------- Sections ---------------- */

type Section = {
  id: TabId;
  label: string;
  perm: Perm;
  icon: ComponentType<{ className?: string }>;
  group: string;
};
const SECTIONS: Section[] = [
  { id: "today", label: "Today", perm: "orders", icon: Sunrise, group: "Shop" },
  { id: "orders", label: "Orders", perm: "orders", icon: ClipboardList, group: "Shop" },
  { id: "cash", label: "Cash", perm: "cash", icon: Banknote, group: "Shop" },
  { id: "watches", label: "Watches", perm: "catalogue", icon: Watch, group: "Shop" },
  { id: "customers", label: "Customers", perm: "customers", icon: Users, group: "Customers" },
  { id: "claims", label: "Requests", perm: "claims", icon: LifeBuoy, group: "Customers" },
  {
    id: "reviews",
    label: "Reviews",
    perm: "marketing",
    icon: MessageSquareQuote,
    group: "Customers",
  },
  { id: "coupons", label: "Coupons", perm: "marketing", icon: Tag, group: "Customers" },
  { id: "reports", label: "Reports", perm: "reports", icon: BarChart3, group: "Insight" },
  { id: "activity", label: "Activity", perm: "audit", icon: History, group: "Insight" },
  { id: "content", label: "Site text", perm: "content", icon: Type, group: "Setup" },
  { id: "settings", label: "Settings", perm: "content", icon: Settings2, group: "Setup" },
  { id: "staff", label: "Team", perm: "staff", icon: UserCog, group: "Setup" },
];

const ORDER_FILTERS = [
  "new",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "refused",
  "returned",
  "flagged",
];

/* ---------------- Page ---------------- */

function AdminPage() {
  const { admin, error } = Route.useLoaderData();
  if (!admin) return <SignIn error={error} />;
  return (
    <AdminProvider value={admin}>
      <Panel admin={admin} />
    </AdminProvider>
  );
}

function Panel({ admin }: { admin: AdminInfo }) {
  const router = useRouter();
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  const { theme, toggle } = useTheme();
  const sections = SECTIONS.filter((s) => admin.perms.includes(s.perm));
  const tab = sections.find((s) => s.id === search.tab)?.id ?? "today";
  const status =
    search.status === "all"
      ? undefined
      : ORDER_FILTERS.includes(search.status ?? "")
        ? (search.status as Status | "flagged")
        : "new";

  const go = (t: TabId, st?: string) =>
    void navigate({ search: { tab: t, ...(st ? { status: st } : {}) } });

  // Badge counts in the navigation, from the same figures as Today.
  const home = useQuery({ queryKey: ["overview"], queryFn: () => adminHome() });
  const o = home.data?.overview;
  const badge: Partial<Record<TabId, number>> = o
    ? {
        orders: o.counts.new ?? 0,
        cash: o.cashOwed.n,
        claims: o.openClaims,
        reviews: o.pendingReviews,
      }
    : {};

  const signOut = async () => {
    try {
      await adminSignOut();
      await router.invalidate();
    } catch (e) {
      toast.error(errText(e));
    }
  };

  const groups = [...new Set(sections.map((s) => s.group))];

  return (
    <div className="page-ambient min-h-screen bg-background text-foreground">
      <Toaster position="top-center" richColors closeButton />
      <header className="sticky top-0 z-40 border-b border-white/5 bg-header-bar backdrop-blur-xl light:border-black/10 light:bg-[var(--header-bar-light)]">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-4 md:px-6">
          <a href="/" className="flex items-center gap-3" title="Open the shop">
            <Wordmark />
          </a>
          <span className="hidden rounded-full border border-foreground/15 px-2.5 py-0.5 text-[11px] font-medium tracking-[0.14em] text-muted-foreground sm:inline">
            ADMIN
          </span>
          <div className="ml-auto flex items-center gap-1">
            <span className="mr-2 hidden max-w-56 truncate text-right text-xs text-muted-foreground md:block">
              {admin.email}
              <span className="block capitalize text-foreground/60">{admin.role}</span>
            </span>
            <button
              onClick={toggle}
              className="grid h-10 w-10 place-items-center rounded-full hover:bg-foreground/5"
              aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
              title={theme === "light" ? "Dark theme" : "Light theme"}
            >
              <Moon className="hidden h-4 w-4 light:block" />
              <Sun className="h-4 w-4 light:hidden" />
            </button>
            <button
              onClick={signOut}
              className="grid h-10 w-10 place-items-center rounded-full hover:bg-foreground/5"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
        {/* Phones: the sections as one scrolling row. */}
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden" aria-label="Admin sections">
          {sections.map((s) => (
            <button
              key={s.id}
              onClick={() => go(s.id)}
              aria-current={tab === s.id ? "page" : undefined}
              className={cn(
                "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors",
                tab === s.id
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {s.label}
              {!!badge[s.id] && (
                <span className="font-mono text-xs tabular-nums opacity-70">{badge[s.id]}</span>
              )}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto flex max-w-[1400px] gap-8 px-4 md:px-6">
        <nav
          className="sticky top-16 hidden h-[calc(100vh-4rem)] w-56 shrink-0 overflow-y-auto py-8 lg:block"
          aria-label="Admin sections"
        >
          {groups.map((g) => (
            <div key={g} className="mb-6">
              <p className="mb-1.5 px-3 text-[11px] font-medium tracking-[0.14em] text-muted-foreground/70">
                {g.toUpperCase()}
              </p>
              <ul className="space-y-0.5">
                {sections
                  .filter((s) => s.group === g)
                  .map((s) => (
                    <li key={s.id}>
                      <button
                        onClick={() => go(s.id)}
                        aria-current={tab === s.id ? "page" : undefined}
                        className={cn(
                          "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm transition-colors",
                          tab === s.id
                            ? "bg-foreground/[0.08] text-foreground"
                            : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground",
                        )}
                      >
                        <s.icon
                          className={cn("h-4 w-4", tab === s.id ? "text-gold-ink" : "opacity-70")}
                        />
                        {s.label}
                        {!!badge[s.id] && (
                          <span className="ml-auto rounded-full bg-gold-ink/15 px-2 font-mono text-xs tabular-nums text-gold-ink">
                            {badge[s.id]}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </nav>

        <main className="min-w-0 flex-1 py-8 pb-24">
          {tab === "today" && <TodayTab go={go} />}
          {tab === "orders" && (
            <OrdersTab filter={status} setFilter={(f) => go("orders", f ?? "all")} />
          )}
          {tab === "cash" && <CashTab />}
          {tab === "watches" && <WatchesTab />}
          {tab === "customers" && <CustomersTab />}
          {tab === "claims" && <ClaimsTab />}
          {tab === "reviews" && <ReviewsTab />}
          {tab === "coupons" && <CouponsTab />}
          {tab === "reports" && <ReportsTab />}
          {tab === "activity" && <ActivityTab />}
          {tab === "content" && <ContentTab />}
          {tab === "settings" && <SettingsTab />}
          {tab === "staff" && <StaffTab />}
        </main>
      </div>
    </div>
  );
}

/* ---------------- Sign in ---------------- */

function SignIn({ error }: { error: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const ask = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await adminRequestCode({ data: { email } });
      setMsg(r.message);
      setStep("code");
    } catch (x) {
      setErr(errText(x));
    }
    setBusy(false);
  };
  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await adminVerifyCode({ data: { email, code } });
      if (r.ok) await router.invalidate();
      else setErr(r.error);
    } catch (x) {
      setErr(errText(x));
    }
    setBusy(false);
  };

  return (
    <main className="page-ambient grid min-h-screen place-items-center bg-background px-5 py-16 text-foreground">
      <Toaster position="top-center" />
      <div className="w-full max-w-sm">
        <Logo className="mx-auto h-16" />
        <h1 className="mt-8 text-center font-display text-4xl">Admin</h1>
        {error ? (
          <p className="mt-4 text-center text-sm text-destructive">{error}</p>
        ) : step === "email" ? (
          <form onSubmit={ask} className="mt-8 space-y-3">
            <p className="text-center text-sm text-muted-foreground">
              Enter your email. We'll send you a 6-digit code to sign in.
            </p>
            <input
              type="email"
              required
              autoFocus
              autoComplete="email"
              className={cn(input, "h-12 rounded-full px-5")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              aria-label="Email"
            />
            <button className={cn(btnPrimary, "h-12 w-full")} disabled={busy || !email.trim()}>
              {busy ? "Sending…" : "Email me a code"}
            </button>
          </form>
        ) : (
          <form onSubmit={verify} className="mt-8 space-y-3">
            <p className="text-center text-sm text-muted-foreground">{msg}</p>
            <input
              required
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              className={cn(
                input,
                "h-14 rounded-full text-center font-mono text-2xl tracking-[0.5em]",
              )}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="······"
              aria-label="6-digit code"
            />
            <button className={cn(btnPrimary, "h-12 w-full")} disabled={busy || code.length !== 6}>
              {busy ? "Checking…" : "Sign in"}
            </button>
            <div className="flex justify-between pt-1 text-xs">
              <button
                type="button"
                className="text-muted-foreground underline underline-offset-4 hover:text-foreground"
                onClick={() => {
                  setStep("email");
                  setCode("");
                  setErr(null);
                }}
              >
                Use another email
              </button>
              <button
                type="button"
                className="text-muted-foreground underline underline-offset-4 hover:text-foreground"
                disabled={busy}
                onClick={() => void ask()}
              >
                Send a new code
              </button>
            </div>
          </form>
        )}
        {err && <p className="mt-4 text-center text-sm text-destructive">{err}</p>}
        <a href="/" className={cn(btnGhost, "mx-auto mt-10 flex w-fit")}>
          <ArrowLeft className="h-4 w-4" /> Back to the shop
        </a>
      </div>
    </main>
  );
}
