// After the sale: exchange, return and warranty requests, and customer reviews.

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, X } from "lucide-react";

import {
  adminClaims,
  adminModerateReview,
  adminReviews,
  adminUpdateClaim,
} from "@/lib/admin.functions";
import { WhatsAppIcon } from "@/components/aghorix/social";
import { cn } from "@/lib/utils";

import {
  Chips,
  ListState,
  PageHead,
  Pill,
  Stars,
  btnGhost,
  btnPrimary,
  btnSm,
  panel,
  textarea,
  useAct,
  waLink,
  when,
} from "./ui";

/* ---------------- Claims ---------------- */

type ClaimStatus = "requested" | "approved" | "received" | "resolved" | "rejected";
// The same steps the server allows (CLAIM_NEXT in extras.server.ts).
const CLAIM_NEXT: Record<ClaimStatus, Exclude<ClaimStatus, "requested">[]> = {
  requested: ["approved", "rejected"],
  approved: ["received", "rejected"],
  received: ["resolved"],
  resolved: [],
  rejected: [],
};
const CLAIM_ACTION: Record<Exclude<ClaimStatus, "requested">, string> = {
  approved: "Approve",
  received: "Watch received back",
  resolved: "Resolved",
  rejected: "Decline",
};
const CLAIM_TONE: Record<ClaimStatus, string> = {
  requested: "bg-gold-ink/15 text-gold-ink",
  approved: "bg-sky-500/15 text-sky-300 light:text-sky-700",
  received: "bg-violet-500/15 text-violet-300 light:text-violet-700",
  resolved: "bg-emerald-500/15 text-emerald-300 light:text-emerald-700",
  rejected: "bg-foreground/10 text-muted-foreground",
};
const KIND: Record<string, string> = {
  exchange: "Exchange",
  return: "Return",
  warranty: "Warranty repair",
};

export function ClaimsTab() {
  const [status, setStatus] = useState<ClaimStatus | undefined>("requested");
  const list = useQuery({
    queryKey: ["claims", status],
    queryFn: () => adminClaims({ data: { status } }),
  });
  return (
    <div>
      <PageHead
        title="Requests"
        note="Exchanges and returns customers asked for on the tracking page (within 7 days of delivery), and warranty repairs. Approve, arrange the pickup on WhatsApp, then follow it through."
      />
      <div className="mb-4">
        <Chips
          label="Show requests"
          value={status}
          onChange={setStatus}
          options={[
            { v: "requested" as ClaimStatus | undefined, label: "New" },
            { v: "approved" as ClaimStatus | undefined, label: "Approved" },
            { v: "received" as ClaimStatus | undefined, label: "Received back" },
            { v: "resolved" as ClaimStatus | undefined, label: "Resolved" },
            { v: "rejected" as ClaimStatus | undefined, label: "Declined" },
            { v: undefined, label: "All" },
          ]}
        />
      </div>
      <div className={cn(panel, "overflow-hidden")}>
        <ListState q={list} empty="No requests here." isEmpty={!list.data?.length} />
        {!!list.data?.length && (
          <ul className="divide-y divide-foreground/10">
            {list.data.map((c) => (
              <Claim key={c.id} c={c} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Claim({ c }: { c: Awaited<ReturnType<typeof adminClaims>>[number] }) {
  const [resolution, setResolution] = useState(c.resolution);
  const update = useAct(
    (data: { id: number; status?: Exclude<ClaimStatus, "requested">; resolution?: string }) =>
      adminUpdateClaim({ data }),
    { success: "Request updated", invalidate: ["claims", "overview", "order"] },
  );
  const s = c.status as ClaimStatus;
  const first = c.name.split(" ")[0];
  const text = `Assalam o Alaikum ${first}, this is AG HORIX about your ${KIND[c.kind]?.toLowerCase() ?? c.kind} request for order ${c.order_code}.`;

  return (
    <li className="grid gap-4 p-5 md:grid-cols-[1fr_18rem]">
      <div className="min-w-0 space-y-1.5">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{KIND[c.kind] ?? c.kind}</span>
          <Pill className={CLAIM_TONE[s]}>{s === "rejected" ? "declined" : s}</Pill>
          <span className="font-mono text-xs text-muted-foreground">{c.order_code}</span>
        </p>
        <p className="text-sm">
          {c.product_name ?? c.product_id}
          <span className="text-muted-foreground">
            {" "}
            · {c.name} · {c.phone} · {c.city}
          </span>
        </p>
        <blockquote className="border-l-0 text-sm text-muted-foreground">“{c.reason}”</blockquote>
        <p className="text-xs text-muted-foreground">Asked {when(c.created_at)}</p>
      </div>
      <div className="space-y-2">
        <textarea
          className={cn(textarea, "min-h-16 text-xs")}
          placeholder="What was decided (the customer doesn't see this)"
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
          aria-label="Resolution"
        />
        <div className="flex flex-wrap gap-2">
          {CLAIM_NEXT[s].map((to) => (
            <button
              key={to}
              disabled={update.isPending}
              className={cn(to === "rejected" ? btnGhost : btnPrimary, btnSm)}
              onClick={() =>
                update.mutate({
                  id: c.id,
                  status: to,
                  ...(resolution !== c.resolution ? { resolution } : {}),
                })
              }
            >
              {CLAIM_ACTION[to]}
            </button>
          ))}
          {resolution !== c.resolution && (
            <button
              className={cn(btnGhost, btnSm)}
              disabled={update.isPending}
              onClick={() => update.mutate({ id: c.id, resolution })}
            >
              Save note
            </button>
          )}
          <a
            href={waLink(c.phone, text)}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(btnGhost, btnSm)}
          >
            <WhatsAppIcon className="h-3.5 w-3.5" /> WhatsApp
          </a>
        </div>
      </div>
    </li>
  );
}

/* ---------------- Reviews ---------------- */

type ReviewStatus = "pending" | "approved" | "rejected";

export function ReviewsTab() {
  const [status, setStatus] = useState<ReviewStatus | undefined>("pending");
  const list = useQuery({
    queryKey: ["reviews", status],
    queryFn: () => adminReviews({ data: { status } }),
  });
  const moderate = useAct(
    (data: { id: number; status: ReviewStatus }) => adminModerateReview({ data }),
    { invalidate: ["reviews", "overview"] },
  );
  return (
    <div>
      <PageHead
        title="Reviews"
        note="Only customers whose order was delivered can leave one. Approved reviews show on the site within a minute, with their first name, initial and city."
      />
      <div className="mb-4">
        <Chips
          label="Show reviews"
          value={status}
          onChange={setStatus}
          options={[
            { v: "pending" as ReviewStatus | undefined, label: "To read" },
            { v: "approved" as ReviewStatus | undefined, label: "On the site" },
            { v: "rejected" as ReviewStatus | undefined, label: "Hidden" },
            { v: undefined, label: "All" },
          ]}
        />
      </div>
      <div className={cn(panel, "overflow-hidden")}>
        <ListState q={list} empty="No reviews here." isEmpty={!list.data?.length} />
        {!!list.data?.length && (
          <ul className="divide-y divide-foreground/10">
            {list.data.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 p-5 md:flex-row md:items-start">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    <Stars n={r.rating} />
                    <span className="font-medium">{r.product_name ?? r.product_id}</span>
                    {r.status === "approved" && (
                      <Pill className="bg-emerald-500/15 text-emerald-300 light:text-emerald-700">
                        On the site
                      </Pill>
                    )}
                    {r.status === "rejected" && (
                      <Pill className="bg-foreground/10 text-muted-foreground">Hidden</Pill>
                    )}
                  </p>
                  <p className="max-w-prose text-[15px] leading-relaxed">“{r.text}”</p>
                  <p className="text-xs text-muted-foreground">
                    {r.name}, {r.city} · {r.order_code} · {when(r.created_at)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {r.status !== "approved" && (
                    <button
                      className={cn(btnPrimary, btnSm)}
                      disabled={moderate.isPending}
                      onClick={() => moderate.mutate({ id: r.id, status: "approved" })}
                    >
                      <Check className="h-3.5 w-3.5" /> Show on site
                    </button>
                  )}
                  {r.status !== "rejected" && (
                    <button
                      className={cn(btnGhost, btnSm)}
                      disabled={moderate.isPending}
                      onClick={() => moderate.mutate({ id: r.id, status: "rejected" })}
                    >
                      <X className="h-3.5 w-3.5" /> Hide
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
