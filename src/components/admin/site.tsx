// Owner-only setup: the words on the site (announcements, contacts, FAQ, policies, delivery), the
// PostEx pickup address code, and backups.

import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, DatabaseBackup, Download, Plus, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";

import {
  adminBackupNow,
  adminExport,
  adminSaveContent,
  adminSaveCourierSettings,
  adminSettings,
  adminWatches,
} from "@/lib/admin.functions";
import type { SiteContent } from "@/components/aghorix/shop-content";
import { formatPrice } from "@/components/aghorix/watches";
import { cn } from "@/lib/utils";

import {
  Field,
  ListState,
  PageHead,
  btnGhost,
  btnPrimary,
  btnSm,
  digits,
  download,
  errText,
  input,
  panel,
  textarea,
  useAct,
  useCan,
  when,
} from "./ui";

/* ---------------- Site content ---------------- */

export function ContentTab() {
  const s = useQuery({ queryKey: ["settings"], queryFn: () => adminSettings() });
  if (!s.data)
    return (
      <>
        <PageHead title="Site text" />
        <ListState q={s} empty="" isEmpty={false} />
      </>
    );
  return (
    <ContentForm
      key={JSON.stringify(s.data.content)}
      initial={s.data.content}
      defaults={s.data.defaults}
    />
  );
}

function Block({
  title,
  note,
  children,
  onReset,
}: {
  title: string;
  note?: string;
  children: ReactNode;
  onReset?: () => void;
}) {
  return (
    <section className={cn(panel, "p-5 md:p-6")}>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl leading-tight">{title}</h2>
          {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
        </div>
        {onReset && (
          <button type="button" className={cn(btnGhost, btnSm)} onClick={onReset}>
            <RotateCcw className="h-3.5 w-3.5" /> Original
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

const POLICY_LABEL: Record<keyof SiteContent["policies"], string> = {
  shipping: "Delivery",
  exchange: "Exchanges and returns",
  warranty: "Warranty",
  privacy: "Privacy",
  terms: "Terms",
};

function ContentForm({ initial, defaults }: { initial: SiteContent; defaults: SiteContent }) {
  const can = useCan();
  const [c, setC] = useState<SiteContent>(initial);
  const set = <K extends keyof SiteContent>(k: K, v: SiteContent[K]) =>
    setC((x) => ({ ...x, [k]: v }));
  const reset = <K extends keyof SiteContent>(k: K) => set(k, structuredClone(defaults[k]));
  const dirty = JSON.stringify(c) !== JSON.stringify(initial);
  const clean = (x: SiteContent): SiteContent => ({
    ...x,
    announcements: x.announcements.map((a) => a.trim()).filter(Boolean),
    faq: x.faq.filter((f) => f.q.trim() && f.a.trim()),
    policies: Object.fromEntries(
      Object.entries(x.policies).map(([k, p]) => [
        k,
        { ...p, body: p.body.map((b) => b.trim()).filter(Boolean) },
      ]),
    ) as SiteContent["policies"],
  });
  const save = useAct(() => adminSaveContent({ data: clean(c) }), {
    success: "Saved. The site shows the new text within a minute.",
    invalidate: ["settings"],
  });
  const watches = useQuery({
    queryKey: ["watches"],
    queryFn: () => adminWatches(),
    enabled: can("catalogue"),
  });
  const names = new Map((watches.data ?? []).map((w) => [w.id, w.name]));
  const [addHero, setAddHero] = useState("");

  const moveHero = (i: number, by: number) => {
    const next = [...c.heroOrder];
    const [it] = next.splice(i, 1);
    next.splice(i + by, 0, it!);
    set("heroOrder", next);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(undefined);
      }}
    >
      <PageHead
        title="Site text"
        note="The words customers read. Changes show on the site within a minute of saving."
      >
        <button className={btnPrimary} disabled={!dirty || save.isPending}>
          {save.isPending ? "Saving…" : dirty ? "Save changes" : "Saved"}
        </button>
      </PageHead>

      <div className="space-y-6">
        <Block
          title="Announcement bar"
          note="The lines that scroll across the top of the shop."
          onReset={() => reset("announcements")}
        >
          <div className="space-y-2">
            {c.announcements.map((a, i) => (
              <div key={i} className="flex gap-2">
                <input
                  className={input}
                  value={a}
                  maxLength={80}
                  aria-label={`Announcement ${i + 1}`}
                  onChange={(e) =>
                    set(
                      "announcements",
                      c.announcements.map((x, j) => (j === i ? e.target.value : x)),
                    )
                  }
                />
                <RemoveBtn
                  label={`Remove announcement ${i + 1}`}
                  onClick={() =>
                    set(
                      "announcements",
                      c.announcements.filter((_, j) => j !== i),
                    )
                  }
                />
              </div>
            ))}
          </div>
          {c.announcements.length < 6 && (
            <AddBtn onClick={() => set("announcements", [...c.announcements, ""])}>
              Add a line
            </AddBtn>
          )}
        </Block>

        <Block
          title="Hero watches"
          note="The watches that turn on the first screen, in this order. Hidden watches are skipped."
          onReset={() => reset("heroOrder")}
        >
          <ol className="space-y-1.5">
            {c.heroOrder.map((id, i) => (
              <li
                key={id}
                className="flex items-center gap-2 rounded-xl border border-foreground/10 px-3 py-1.5 text-sm"
              >
                <span className="w-5 font-mono text-xs text-muted-foreground">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{names.get(id) ?? id}</span>
                <IconBtn label="Move up" disabled={i === 0} onClick={() => moveHero(i, -1)}>
                  <ArrowUp className="h-3.5 w-3.5" />
                </IconBtn>
                <IconBtn
                  label="Move down"
                  disabled={i === c.heroOrder.length - 1}
                  onClick={() => moveHero(i, 1)}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </IconBtn>
                <IconBtn
                  label="Remove"
                  onClick={() =>
                    set(
                      "heroOrder",
                      c.heroOrder.filter((x) => x !== id),
                    )
                  }
                >
                  <X className="h-3.5 w-3.5" />
                </IconBtn>
              </li>
            ))}
          </ol>
          {watches.data && c.heroOrder.length < 20 && (
            <div className="mt-3 flex gap-2">
              <select
                className={input}
                value={addHero}
                onChange={(e) => setAddHero(e.target.value)}
                aria-label="Watch to add"
              >
                <option value="">Add a watch…</option>
                {watches.data
                  .filter((w) => !c.heroOrder.includes(w.id) && !w.hidden)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                className={btnGhost}
                disabled={!addHero}
                onClick={() => {
                  set("heroOrder", [...c.heroOrder, addHero]);
                  setAddHero("");
                }}
              >
                Add
              </button>
            </div>
          )}
        </Block>

        <Block
          title="Showcase watches"
          note="The watches pictured outside the slideshow: the three cards under the first screen, the “Every detail” section and the “Not just what you wear” band. A hidden watch is swapped for the default."
          onReset={() => reset("showcase")}
        >
          {watches.data ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {(["automatic", "jewellery"] as const).map((k) => (
                <div key={k} className="space-y-2 rounded-xl border border-foreground/10 p-3">
                  <p className="text-sm font-medium">
                    {k === "automatic" ? "Card 1: Automatic" : "Card 2: Jewellery"}
                  </p>
                  <WatchPick
                    label="Watch"
                    value={c.showcase[k].watch}
                    watches={watches.data}
                    onChange={(v) =>
                      set("showcase", { ...c.showcase, [k]: { ...c.showcase[k], watch: v } })
                    }
                  />
                  <label className="block text-xs text-muted-foreground">
                    Big word on the card
                    <input
                      className={cn(input, "mt-1")}
                      value={c.showcase[k].title}
                      maxLength={24}
                      onChange={(e) =>
                        set("showcase", {
                          ...c.showcase,
                          [k]: { ...c.showcase[k], title: e.target.value },
                        })
                      }
                    />
                  </label>
                </div>
              ))}
              <div className="space-y-2 rounded-xl border border-foreground/10 p-3 sm:col-span-2">
                <p className="text-sm font-medium">
                  Card 3: Every watch (three watches, middle one in front)
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {[0, 1, 2].map((i) => (
                    <WatchPick
                      key={i}
                      label={["Left", "Middle", "Right"][i]!}
                      value={c.showcase.every[i] ?? ""}
                      watches={watches.data}
                      onChange={(v) => {
                        const every = [0, 1, 2].map((j) =>
                          j === i ? v : (c.showcase.every[j] ?? ""),
                        );
                        set("showcase", { ...c.showcase, every: every.filter(Boolean) });
                      }}
                    />
                  ))}
                </div>
              </div>
              <WatchPick
                label="“Every detail” section"
                value={c.showcase.details}
                watches={watches.data}
                onChange={(v) => set("showcase", { ...c.showcase, details: v })}
              />
              <WatchPick
                label="“Not just what you wear” band"
                value={c.showcase.story}
                watches={watches.data}
                onChange={(v) => set("showcase", { ...c.showcase, story: v })}
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Loading watches…</p>
          )}
        </Block>

        <Block title="Contacts" onReset={() => reset("contacts")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="WhatsApp number" hint="Country code first, digits only: 923001234567">
              <input
                className={input}
                inputMode="numeric"
                value={c.contacts.whatsapp}
                onChange={(e) =>
                  set("contacts", { ...c.contacts, whatsapp: digits(e.target.value) })
                }
              />
            </Field>
            <Field label="WhatsApp as shown" hint="e.g. 0300 1234567">
              <input
                className={input}
                value={c.contacts.whatsappDisplay}
                onChange={(e) =>
                  set("contacts", { ...c.contacts, whatsappDisplay: e.target.value })
                }
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                className={input}
                value={c.contacts.email}
                onChange={(e) => set("contacts", { ...c.contacts, email: e.target.value })}
              />
            </Field>
            <Field label="Instagram link">
              <input
                className={input}
                value={c.contacts.instagram}
                onChange={(e) => set("contacts", { ...c.contacts, instagram: e.target.value })}
              />
            </Field>
            <Field label="Address" className="sm:col-span-2">
              <input
                className={input}
                value={c.contacts.address}
                onChange={(e) => set("contacts", { ...c.contacts, address: e.target.value })}
              />
            </Field>
          </div>
        </Block>

        <Block title="Delivery" note="Shown at checkout and in the delivery policy.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Delivery charge (Rs)" hint="0 = free delivery">
              <input
                className={input}
                inputMode="numeric"
                value={String(c.delivery.fee)}
                onChange={(e) =>
                  set("delivery", { ...c.delivery, fee: Number(digits(e.target.value)) || 0 })
                }
              />
            </Field>
            <Field
              label="Free from (Rs)"
              hint={
                c.delivery.fee > 0
                  ? c.delivery.freeOver > 0
                    ? `Orders of ${formatPrice(c.delivery.freeOver)} or more pay no delivery`
                    : "0 = every order pays the charge"
                  : "Only used when there is a charge"
              }
            >
              <input
                className={input}
                inputMode="numeric"
                value={String(c.delivery.freeOver)}
                onChange={(e) =>
                  set("delivery", { ...c.delivery, freeOver: Number(digits(e.target.value)) || 0 })
                }
              />
            </Field>
            <Field label="Delivery time" className="sm:col-span-2">
              <input
                className={input}
                value={c.deliveryEstimate}
                maxLength={120}
                onChange={(e) => set("deliveryEstimate", e.target.value)}
              />
            </Field>
            <Field label="Courier name" hint="Shown on the tracking page, e.g. PostEx">
              <input
                className={input}
                value={c.courier.name}
                onChange={(e) => set("courier", { ...c.courier, name: e.target.value })}
              />
            </Field>
            <Field label="Courier tracking link" hint="Put {tracking} where the number goes">
              <input
                className={input}
                value={c.courier.trackingUrl}
                placeholder="https://…?tn={tracking}"
                onChange={(e) => set("courier", { ...c.courier, trackingUrl: e.target.value })}
              />
            </Field>
          </div>
        </Block>

        <Block title="Warranty and gifts">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Warranty period"
              hint={'e.g. "6-month". Empty = "covered by our warranty"'}
            >
              <input
                className={input}
                value={c.warrantyPeriod}
                maxLength={30}
                onChange={(e) => set("warrantyPeriod", e.target.value)}
              />
            </Field>
            <Field label="Gift wrapping note">
              <input
                className={input}
                value={c.giftWrapNote}
                maxLength={120}
                onChange={(e) => set("giftWrapNote", e.target.value)}
              />
            </Field>
          </div>
        </Block>

        <Block title="Questions and answers" onReset={() => reset("faq")}>
          <div className="space-y-4">
            {c.faq.map((f, i) => (
              <div key={i} className="grid gap-2 rounded-xl border border-foreground/10 p-3">
                <div className="flex gap-2">
                  <input
                    className={cn(input, "font-medium")}
                    value={f.q}
                    placeholder="Question"
                    aria-label={`Question ${i + 1}`}
                    onChange={(e) =>
                      set(
                        "faq",
                        c.faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)),
                      )
                    }
                  />
                  <RemoveBtn
                    label={`Remove question ${i + 1}`}
                    onClick={() =>
                      set(
                        "faq",
                        c.faq.filter((_, j) => j !== i),
                      )
                    }
                  />
                </div>
                <textarea
                  className={textarea}
                  value={f.a}
                  placeholder="Answer"
                  aria-label={`Answer ${i + 1}`}
                  onChange={(e) =>
                    set(
                      "faq",
                      c.faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)),
                    )
                  }
                />
              </div>
            ))}
          </div>
          {c.faq.length < 30 && (
            <AddBtn onClick={() => set("faq", [...c.faq, { q: "", a: "" }])}>Add a question</AddBtn>
          )}
        </Block>

        <Block
          title="Policies"
          note="Leave an empty line between paragraphs."
          onReset={() => reset("policies")}
        >
          <div className="space-y-5">
            {(Object.keys(POLICY_LABEL) as (keyof SiteContent["policies"])[]).map((k) => (
              <div key={k} className="grid gap-2">
                <Field label={POLICY_LABEL[k]}>
                  <input
                    className={cn(input, "font-medium")}
                    value={c.policies[k].title}
                    onChange={(e) =>
                      set("policies", {
                        ...c.policies,
                        [k]: { ...c.policies[k], title: e.target.value },
                      })
                    }
                  />
                </Field>
                <textarea
                  className={cn(textarea, "min-h-36")}
                  aria-label={`${POLICY_LABEL[k]} text`}
                  value={c.policies[k].body.join("\n\n")}
                  onChange={(e) =>
                    set("policies", {
                      ...c.policies,
                      [k]: { ...c.policies[k], body: e.target.value.split(/\n\s*\n/).slice(0, 12) },
                    })
                  }
                />
              </div>
            ))}
          </div>
        </Block>
      </div>

      {dirty && (
        <div className="sticky bottom-4 z-10 mt-6 flex items-center justify-end gap-3 rounded-full border border-foreground/10 bg-background/90 py-2 pl-5 pr-2 shadow-[0_12px_30px_-12px_rgb(0_0_0/0.5)] backdrop-blur">
          <span className="mr-auto text-sm text-muted-foreground">
            You have changes that aren't saved.
          </span>
          <button type="button" className={btnGhost} onClick={() => setC(initial)}>
            Discard
          </button>
          <button className={btnPrimary} disabled={save.isPending}>
            Save changes
          </button>
        </div>
      )}
    </form>
  );
}

function WatchPick({
  label,
  value,
  watches,
  onChange,
}: {
  label: string;
  value: string;
  watches: { id: string; name: string; hidden: boolean }[];
  onChange: (id: string) => void;
}) {
  return (
    <label className="block text-xs text-muted-foreground">
      {label}
      <select
        className={cn(input, "mt-1")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {!watches.some((w) => w.id === value) && (
          <option value={value}>{value || "Choose…"}</option>
        )}
        {watches.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
            {w.hidden ? " (hidden)" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

function IconBtn({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-foreground/5 hover:text-foreground disabled:opacity-25"
    >
      {children}
    </button>
  );
}
const RemoveBtn = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <IconBtn label={label} onClick={onClick}>
    <X className="h-4 w-4" />
  </IconBtn>
);
const AddBtn = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" className={cn(btnGhost, btnSm, "mt-3")} onClick={onClick}>
    <Plus className="h-3.5 w-3.5" /> {children}
  </button>
);

/* ---------------- Settings ---------------- */

export function SettingsTab() {
  const can = useCan();
  const s = useQuery({ queryKey: ["settings"], queryFn: () => adminSettings() });
  const [pickup, setPickup] = useState<string | null>(null);
  const saveCourier = useAct(
    () => adminSaveCourierSettings({ data: { postexPickupCode: pickup ?? "" } }),
    {
      success: "Saved",
      invalidate: ["settings"],
      onOk: () => setPickup(null),
    },
  );
  const backup = useAct(() => adminBackupNow(), {
    success: (r) => (r.key ? `Backup saved to storage as ${r.key}` : "Backup saved"),
    invalidate: ["settings"],
  });
  const [exporting, setExporting] = useState(false);
  const exportAll = async () => {
    setExporting(true);
    try {
      const data = await adminExport();
      download(
        `aghorix-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(data, null, 1),
        "application/json",
      );
    } catch (e) {
      toast.error(errText(e));
    }
    setExporting(false);
  };

  return (
    <div>
      <PageHead title="Settings" />
      {!s.data ? (
        <ListState q={s} empty="" isEmpty={false} />
      ) : (
        <div className="space-y-6">
          <Block
            title="PostEx"
            note="Bookings use the PostEx API key saved on the server (POSTEX_TOKEN). If your PostEx account has more than one pickup address, put the code of the one to use here."
          >
            <form
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
              onSubmit={(e) => {
                e.preventDefault();
                saveCourier.mutate(undefined);
              }}
            >
              <Field
                label="Pickup address code"
                hint="Empty = your PostEx default"
                className="sm:w-72"
              >
                <input
                  className={input}
                  value={pickup ?? s.data.courier.postexPickupCode}
                  onChange={(e) => setPickup(e.target.value)}
                />
              </Field>
              <button className={btnPrimary} disabled={pickup === null || saveCourier.isPending}>
                Save
              </button>
            </form>
          </Block>

          {can("backups") && (
            <Block
              title="Backups"
              note="A copy of every order, customer, watch change and setting is saved to your storage once a day when someone opens this panel. You can also keep a copy on your computer."
            >
              <p className="mb-4 text-sm">
                Last backup:{" "}
                <span className="text-muted-foreground">
                  {s.data.lastBackup ? when(s.data.lastBackup) : "none yet"}
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  className={btnGhost}
                  disabled={backup.isPending}
                  onClick={() => backup.mutate(undefined)}
                >
                  <DatabaseBackup className="h-4 w-4" />{" "}
                  {backup.isPending ? "Backing up…" : "Back up now"}
                </button>
                <button className={btnGhost} disabled={exporting} onClick={exportAll}>
                  <Download className="h-4 w-4" />{" "}
                  {exporting ? "Preparing…" : "Download everything (JSON)"}
                </button>
              </div>
            </Block>
          )}
        </div>
      )}
    </div>
  );
}
