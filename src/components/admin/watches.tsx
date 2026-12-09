// The collection: order on the site, prices, stock, photos, words and specs, plus the people
// waiting for a sold-out watch to come back.

import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  EyeOff,
  ImagePlus,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  adminDeleteWatch,
  adminMarkAlerts,
  adminReorderWatches,
  adminSaveWatch,
  adminStockAlerts,
  adminUploadPhoto,
  adminWatches,
} from "@/lib/admin.functions";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { cutout } from "@/components/aghorix/Stage";
import { WhatsAppIcon } from "@/components/aghorix/social";
import { BADGES, FAMILIES, formatPrice } from "@/components/aghorix/watches";
import { cn } from "@/lib/utils";

import {
  Field,
  ListState,
  PageHead,
  Pill,
  btnDanger,
  btnGhost,
  btnPrimary,
  btnSm,
  digits,
  errText,
  input,
  panel,
  textarea,
  useAct,
  useCan,
  waLink,
  when,
} from "./ui";

type AdminWatch = Awaited<ReturnType<typeof adminWatches>>[number];
const BADGE_LABEL: Record<string, string> = {
  New: "New arrival",
  Bestseller: "Best seller",
  Limited: "Limited",
};

export function WatchesTab() {
  const list = useQuery({ queryKey: ["watches"], queryFn: () => adminWatches() });
  const [open, setOpen] = useState<AdminWatch | "new" | null>(null);
  const [order, setOrder] = useState<string[] | null>(null);
  const reorder = useAct((ids: string[]) => adminReorderWatches({ data: { ids } }), {
    success: "New order saved. The shop shows it within a minute.",
    invalidate: ["watches"],
    onOk: () => setOrder(null),
  });

  const watches = list.data ?? [];
  const ids = order ?? watches.map((w) => w.id);
  const byId = new Map(watches.map((w) => [w.id, w]));
  const move = (i: number, by: number) => {
    const next = [...ids];
    const [it] = next.splice(i, 1);
    next.splice(i + by, 0, it!);
    setOrder(next);
  };

  return (
    <div>
      <PageHead
        title="Watches"
        note="Press a watch to change its price, stock, photos or words. Use the arrows to set the order on the site. Stock 0 shows Sold out; leave stock empty if you don't count it."
      >
        {order && (
          <>
            <button className={btnGhost} onClick={() => setOrder(null)}>
              Undo order
            </button>
            <button
              className={btnPrimary}
              disabled={reorder.isPending}
              onClick={() => reorder.mutate(order)}
            >
              Save order
            </button>
          </>
        )}
        <button className={btnPrimary} onClick={() => setOpen("new")}>
          <Plus className="h-4 w-4" /> Add a watch
        </button>
      </PageHead>

      <div className={cn(panel, "overflow-hidden")}>
        <ListState q={list} empty="No watches yet." isEmpty={!watches.length} />
        {!!watches.length && (
          <ol className="divide-y divide-foreground/10">
            {ids.map((id, i) => {
              const w = byId.get(id);
              if (!w) return null;
              return (
                <li
                  key={id}
                  className={cn("flex items-center gap-2 pr-3", w.hidden && "opacity-55")}
                >
                  <div className="flex flex-col py-1 pl-2">
                    <button
                      className="grid h-7 w-8 place-items-center rounded-md text-muted-foreground hover:bg-foreground/5 hover:text-foreground disabled:opacity-25"
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                      aria-label={`Move ${w.name} up`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      className="grid h-7 w-8 place-items-center rounded-md text-muted-foreground hover:bg-foreground/5 hover:text-foreground disabled:opacity-25"
                      disabled={i === ids.length - 1}
                      onClick={() => move(i, 1)}
                      aria-label={`Move ${w.name} down`}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    onClick={() => setOpen(w)}
                    className="flex min-w-0 flex-1 items-center gap-4 rounded-xl py-3 pr-2 text-left transition-colors hover:bg-foreground/[0.03]"
                  >
                    <img
                      src={w.images[0] ? cutout(w.images[0]) : ""}
                      alt=""
                      loading="lazy"
                      className="h-14 w-14 shrink-0 rounded-xl bg-foreground/5 object-contain p-1"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-medium">{w.name}</span>
                        {w.hidden && (
                          <Pill className="bg-foreground/10 text-muted-foreground">
                            <EyeOff className="h-3 w-3" /> Hidden
                          </Pill>
                        )}
                        {w.stock === 0 && (
                          <Pill className="bg-destructive/12 text-destructive">Sold out</Pill>
                        )}
                        {w.custom && (
                          <Pill className="bg-gold-ink/12 text-gold-ink">Added here</Pill>
                        )}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {w.family} · {w.gender} · {w.sold} sold
                        {w.waiting > 0 && ` · ${w.waiting} waiting for restock`}
                      </span>
                    </span>
                    <span className="hidden text-right sm:block">
                      <span className="block font-mono text-sm tabular-nums">
                        {formatPrice(w.price)}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {w.stock === null ? "Stock not counted" : `${w.stock} in stock`}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      <WatchEditor
        key={open === "new" ? "new" : (open?.id ?? "none")}
        watch={open}
        onClose={() => setOpen(null)}
      />
    </div>
  );
}

/* ---------------- Editor ---------------- */

type Draft = {
  name: string;
  family: string;
  gender: string;
  price: string;
  stock: string;
  badge: string; // "default" = as in catalogue, "" = none
  hidden: boolean;
  tagline: string;
  description: string;
  specs: { label: string; value: string }[];
  images: string[];
};

const draftOf = (w: AdminWatch | null): Draft =>
  w
    ? {
        name: w.name,
        family: w.family,
        gender: w.gender,
        price: String(w.price),
        stock: w.stock === null ? "" : String(w.stock),
        badge: w.badge === null ? (w.custom ? "" : "default") : w.badge,
        hidden: w.hidden,
        tagline: w.tagline,
        description: w.description,
        specs: w.specs.length ? w.specs : [{ label: "", value: "" }],
        images: w.images,
      }
    : {
        name: "",
        family: FAMILIES[0]!,
        gender: "Men",
        price: "",
        stock: "",
        badge: "New",
        hidden: false,
        tagline: "",
        description: "",
        specs: [
          { label: "Case", value: "" },
          { label: "Movement", value: "" },
          { label: "Strap", value: "" },
          { label: "Water resistance", value: "" },
        ],
        images: [],
      };

function WatchEditor({
  watch,
  onClose,
}: {
  watch: AdminWatch | "new" | null;
  onClose: () => void;
}) {
  const can = useCan();
  const w = watch === "new" ? null : watch;
  const [d, setD] = useState<Draft>(() => draftOf(w));
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const [uploading, setUploading] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const save = useAct(
    () =>
      adminSaveWatch({
        data: {
          ...(w ? { id: w.id } : {}),
          name: d.name,
          family: d.family,
          gender: d.gender,
          price: Number(d.price) || 0,
          tagline: d.tagline,
          description: d.description,
          specs: d.specs.filter((s) => s.label.trim() && s.value.trim()),
          images: d.images,
          badge: d.badge === "default" ? null : d.badge,
          stock: d.stock.trim() ? Number(d.stock) : null,
          hidden: d.hidden,
          sort: w ? w.sort : null,
        },
      }),
    {
      success: `${d.name || "Watch"} saved. The shop shows it within a minute.`,
      invalidate: ["watches", "overview"],
      onOk: onClose,
    },
  );
  const remove = useAct(() => adminDeleteWatch({ data: { id: w!.id } }), {
    success: "Watch removed",
    invalidate: ["watches"],
    onOk: onClose,
  });

  const upload = async (files: FileList | null) => {
    for (const f of Array.from(files ?? [])) {
      setUploading((n) => n + 1);
      try {
        const fd = new FormData();
        fd.append("file", f);
        const r = await adminUploadPhoto({ data: fd });
        if (r.ok) setD((x) => ({ ...x, images: [...x.images, r.url].slice(0, 8) }));
        else toast.error(`${f.name}: ${r.error}`);
      } catch (e) {
        toast.error(`${f.name}: ${errText(e)}`);
      }
      setUploading((n) => n - 1);
    }
    if (fileRef.current) fileRef.current.value = "";
  };
  const moveImg = (i: number, by: number) =>
    setD((x) => {
      const images = [...x.images];
      const [it] = images.splice(i, 1);
      images.splice(by === -99 ? 0 : i + by, 0, it!);
      return { ...x, images };
    });

  const priceOk = Number(d.price) > 0;
  const ready = d.name.trim() && priceOk && d.images.length > 0 && !uploading;

  return (
    <Sheet open={!!watch} onOpenChange={(v) => !v && onClose()}>
      <SheetContent
        side="right"
        className="page-ambient flex w-full flex-col gap-0 overflow-y-auto border-foreground/10 bg-background p-0 sm:max-w-2xl [&>button.absolute]:top-[26px] [&>button.absolute]:z-20"
      >
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-foreground/10 bg-background/90 px-6 py-4 backdrop-blur">
          <SheetTitle className="font-display text-2xl">{w ? w.name : "Add a watch"}</SheetTitle>
        </div>
        <SheetDescription className="sr-only">Edit the watch's details</SheetDescription>

        <form
          className="space-y-8 px-6 py-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (ready) save.mutate(undefined);
          }}
        >
          <section>
            <h3 className="mb-3 text-sm font-medium">Photos</h3>
            <p className="mb-3 text-xs text-muted-foreground">
              The first photo is the main one. A watch on a plain or transparent background looks
              best. JPG, PNG, WebP or AVIF, up to 8 MB each, at most 8 photos.
            </p>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {d.images.map((src, i) => (
                <figure
                  key={src}
                  className={cn(
                    "group relative aspect-square overflow-hidden rounded-xl border bg-foreground/5",
                    i === 0 ? "border-gold-ink/60" : "border-foreground/10",
                  )}
                >
                  <img src={cutout(src)} alt="" className="h-full w-full object-contain p-2" />
                  {i === 0 && (
                    <Pill className="absolute left-1.5 top-1.5 bg-background/85 text-[10px]">
                      Main
                    </Pill>
                  )}
                  <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1 rounded-lg bg-background/85 p-0.5 opacity-100 backdrop-blur transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                    <ImgBtn label="Move left" disabled={i === 0} onClick={() => moveImg(i, -1)}>
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </ImgBtn>
                    <ImgBtn
                      label="Make main photo"
                      disabled={i === 0}
                      onClick={() => moveImg(i, -99)}
                    >
                      <Star className="h-3.5 w-3.5" />
                    </ImgBtn>
                    <ImgBtn
                      label="Move right"
                      disabled={i === d.images.length - 1}
                      onClick={() => moveImg(i, 1)}
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </ImgBtn>
                    <ImgBtn
                      label="Remove photo"
                      onClick={() =>
                        set(
                          "images",
                          d.images.filter((_, j) => j !== i),
                        )
                      }
                    >
                      <X className="h-3.5 w-3.5" />
                    </ImgBtn>
                  </div>
                </figure>
              ))}
              {d.images.length < 8 && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading > 0}
                  className="grid aspect-square place-items-center rounded-xl border border-dashed border-foreground/20 text-xs text-muted-foreground transition-colors hover:border-gold hover:text-foreground"
                >
                  <span className="flex flex-col items-center gap-1.5">
                    <ImagePlus className="h-5 w-5" />
                    {uploading ? "Uploading…" : "Add photos"}
                  </span>
                </button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              hidden
              onChange={(e) => void upload(e.target.files)}
            />
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" className="sm:col-span-2">
              <input
                className={input}
                value={d.name}
                onChange={(e) => set("name", e.target.value)}
                maxLength={80}
              />
            </Field>
            <Field label="Family">
              <select
                className={input}
                value={d.family}
                onChange={(e) => set("family", e.target.value)}
              >
                {FAMILIES.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </Field>
            <Field label="For">
              <select
                className={input}
                value={d.gender}
                onChange={(e) => set("gender", e.target.value)}
              >
                <option>Men</option>
                <option>Women</option>
              </select>
            </Field>
            <Field
              label="Price (Rs)"
              hint={
                w?.base && Number(d.price) !== w.base.price
                  ? `Catalogue price ${formatPrice(w.base.price)}`
                  : undefined
              }
            >
              <input
                className={input}
                inputMode="numeric"
                value={d.price}
                onChange={(e) => set("price", digits(e.target.value))}
                aria-invalid={!priceOk}
              />
            </Field>
            <Field label="Stock" hint="Empty = not counted. 0 = Sold out.">
              <input
                className={input}
                inputMode="numeric"
                placeholder="Not counted"
                value={d.stock}
                onChange={(e) => set("stock", digits(e.target.value))}
              />
            </Field>
            <Field label="Badge">
              <select
                className={input}
                value={d.badge}
                onChange={(e) => set("badge", e.target.value)}
              >
                {w && !w.custom && (
                  <option value="default">
                    As in catalogue
                    {w.base?.badge ? ` (${BADGE_LABEL[w.base.badge] ?? w.base.badge})` : ""}
                  </option>
                )}
                <option value="">No badge</option>
                {BADGES.map((b) => (
                  <option key={b} value={b}>
                    {BADGE_LABEL[b]}
                  </option>
                ))}
              </select>
            </Field>
            <label className="flex items-center gap-3 self-end rounded-xl border border-foreground/15 px-3 py-2.5 text-sm">
              <input
                type="checkbox"
                checked={d.hidden}
                onChange={(e) => set("hidden", e.target.checked)}
                className="h-4 w-4 accent-[var(--gold-ink)]"
              />
              Hide from the shop
            </label>
            <Field label="Tagline" className="sm:col-span-2" hint="One line under the name.">
              <input
                className={input}
                value={d.tagline}
                onChange={(e) => set("tagline", e.target.value)}
                maxLength={120}
              />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <textarea
                className={cn(textarea, "min-h-28")}
                value={d.description}
                onChange={(e) => set("description", e.target.value)}
                maxLength={2000}
              />
            </Field>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-medium">Specifications</h3>
            <div className="space-y-2">
              {d.specs.map((s, i) => (
                <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] gap-2">
                  <input
                    className={input}
                    placeholder="e.g. Case"
                    value={s.label}
                    aria-label={`Specification ${i + 1} name`}
                    onChange={(e) =>
                      set(
                        "specs",
                        d.specs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)),
                      )
                    }
                  />
                  <input
                    className={input}
                    placeholder="e.g. 40 mm stainless steel"
                    value={s.value}
                    aria-label={`Specification ${i + 1} value`}
                    onChange={(e) =>
                      set(
                        "specs",
                        d.specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                    onClick={() =>
                      set(
                        "specs",
                        d.specs.filter((_, j) => j !== i),
                      )
                    }
                    aria-label={`Remove specification ${i + 1}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            {d.specs.length < 12 && (
              <button
                type="button"
                className={cn(btnGhost, btnSm, "mt-2")}
                onClick={() => set("specs", [...d.specs, { label: "", value: "" }])}
              >
                <Plus className="h-3.5 w-3.5" /> Add a line
              </button>
            )}
          </section>

          {w && can("marketing") && <Waiting watch={w} />}

          <div className="sticky bottom-0 -mx-6 flex flex-wrap items-center gap-2 border-t border-foreground/10 bg-background/90 px-6 py-4 backdrop-blur">
            <button className={btnPrimary} disabled={!ready || save.isPending}>
              {save.isPending ? "Saving…" : w ? "Save changes" : "Add to the shop"}
            </button>
            <button type="button" className={btnGhost} onClick={onClose}>
              Cancel
            </button>
            {!ready && !uploading && (
              <span className="text-xs text-muted-foreground">
                {!d.images.length ? "Add a photo" : !d.name.trim() ? "Add a name" : "Add a price"}{" "}
                to save.
              </span>
            )}
            {w?.custom && (
              <button
                type="button"
                className={cn(btnDanger, "ml-auto")}
                disabled={remove.isPending}
                onClick={() => {
                  if (
                    window.confirm(`Remove ${w.name} from the shop for good? Past orders keep it.`)
                  )
                    remove.mutate(undefined);
                }}
              >
                <Trash2 className="h-4 w-4" /> Remove
              </button>
            )}
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function ImgBtn({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-7 flex-1 place-items-center rounded-md hover:bg-foreground/10 disabled:opacity-25"
    >
      {children}
    </button>
  );
}

/** Who asked to hear when this watch is back, with a ready WhatsApp message for each. */
function Waiting({ watch }: { watch: AdminWatch }) {
  const alerts = useQuery({
    queryKey: ["alerts", watch.id],
    queryFn: () => adminStockAlerts({ data: { id: watch.id } }),
  });
  const mark = useAct((ids: number[]) => adminMarkAlerts({ data: { ids } }), {
    success: "Marked as told",
    invalidate: ["alerts", "watches"],
  });
  const rows = alerts.data ?? [];
  const waiting = rows.filter((a) => !a.notified_at);
  if (!rows.length) return null;
  const url = typeof location === "undefined" ? "" : `${location.origin}/watch/${watch.id}`;
  const text = `Assalam o Alaikum, this is AG HORIX. The ${watch.name} you asked about is back in stock: ${url}`;

  return (
    <section>
      <h3 className="mb-1 flex items-center gap-2 text-sm font-medium">
        <Bell className="h-4 w-4 text-gold-ink" aria-hidden /> Waiting for restock
      </h3>
      <p className="mb-3 text-xs text-muted-foreground">
        {waiting.length
          ? `${waiting.length} ${waiting.length === 1 ? "person asked" : "people asked"} to be told when it's back. Message each one, then mark them as told.`
          : "Everyone who asked has been told."}
      </p>
      <ul className="divide-y divide-foreground/10 rounded-xl border border-foreground/10 text-sm">
        {rows.map((a) => (
          <li
            key={a.id}
            className={cn("flex items-center gap-3 px-3 py-2", a.notified_at && "opacity-55")}
          >
            <span className="min-w-0 flex-1 truncate">
              {a.name ? `${a.name} · ` : ""}
              <span className="font-mono">{a.phone}</span>
              <span className="block text-xs text-muted-foreground">
                {a.notified_at ? `Told ${when(a.notified_at)}` : `Asked ${when(a.created_at)}`}
              </span>
            </span>
            {!a.notified_at && (
              <a
                href={waLink(a.phone, text)}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(btnGhost, btnSm)}
              >
                <WhatsAppIcon className="h-3.5 w-3.5" /> It's back
              </a>
            )}
          </li>
        ))}
      </ul>
      {waiting.length > 0 && (
        <button
          type="button"
          className={cn(btnGhost, btnSm, "mt-2")}
          disabled={mark.isPending}
          onClick={() => mark.mutate(waiting.map((a) => a.id))}
        >
          Mark all {waiting.length} as told
        </button>
      )}
    </section>
  );
}
