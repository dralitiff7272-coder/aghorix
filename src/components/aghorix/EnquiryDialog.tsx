import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { WHATSAPP_BG, WhatsAppIcon } from "./social";
import { WatchStage } from "./Stage";
import { ENQUIRY_EMAIL, WATCHES, WHATSAPP_NUMBER, formatPrice, type Watch } from "./watches";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  watch: Watch | null;
};

/**
 * Questions before buying. There is no backend, so the form composes a WhatsApp message,
 * the channel buyers here already use; email stays available as a plain link.
 */
export function EnquiryDialog({ open, onOpenChange, watch }: Props) {
  const [model, setModel] = useState(watch?.id ?? "");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (open) setModel(watch?.id ?? "");
  }, [open, watch]);

  const chosen = WATCHES.find((w) => w.id === model) ?? null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = [
      `Hi AG HORIX, this is ${name.trim()}.`,
      chosen
        ? `I have a question about the ${chosen.name} (${formatPrice(chosen.price)}).`
        : "I haven't chosen a watch yet.",
      message.trim(),
    ]
      .filter(Boolean)
      .join("\n");
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, "_blank");
    onOpenChange(false);
  };

  const field =
    "w-full border-b border-foreground/15 bg-transparent py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-gold focus:outline-none transition-colors";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl gap-0 overflow-hidden border-foreground/10 bg-card p-0 sm:rounded-3xl">
        <div className="grid md:grid-cols-[0.9fr_1.1fr]">
          <div className="relative hidden min-h-[420px] md:block">
            {chosen ? (
              <WatchStage
                src={chosen.image}
                alt={chosen.name}
                tone="charcoal"
                eager
                className="absolute inset-0"
                imgClassName="top-[44%] h-[64%]"
              />
            ) : (
              <div className="absolute inset-0 grid grid-cols-2">
                {WATCHES.slice(0, 4).map((w, i) => (
                  <WatchStage
                    key={w.id}
                    src={w.image}
                    tone={(["peach", "grey", "charcoal", "peach"] as const)[i]!}
                    disc={false}
                    eager
                    imgClassName="h-[70%]"
                  />
                ))}
              </div>
            )}
            {chosen && (
              <div className="absolute bottom-6 left-6 right-6 text-white">
                <p className="font-display text-3xl">{chosen.name}</p>
                <p className="mt-1 font-mono text-sm text-white/80">{formatPrice(chosen.price)}</p>
              </div>
            )}
          </div>

          <form onSubmit={submit} className="space-y-5 p-8 md:p-10">
            <div>
              <DialogTitle className="font-display text-3xl">Ask us anything.</DialogTitle>
              <DialogDescription className="mt-2 text-sm text-muted-foreground">
                Wrist size, a gift, delivery to your city: tell us and your message opens in
                WhatsApp, ready to send.
              </DialogDescription>
            </div>

            <label className="block">
              <span className="sr-only">Your name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className={field}
                autoComplete="name"
              />
            </label>

            <label className="block">
              <span className="sr-only">Timepiece</span>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className={`${field} appearance-none`}
              >
                <option value="" className="bg-card">
                  I have not decided yet
                </option>
                {WATCHES.map((w) => (
                  <option key={w.id} value={w.id} className="bg-card">
                    {w.name} — {formatPrice(w.price)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="sr-only">Message</span>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Wrist size, occasion, engraving, questions…"
                className={`${field} resize-none`}
              />
            </label>

            <button
              type="submit"
              className={cn(
                "group inline-flex h-12 w-full items-center justify-center gap-3 rounded-full px-6 text-sm font-semibold transition-colors",
                WHATSAPP_BG,
              )}
            >
              <WhatsAppIcon className="h-5 w-5" />
              Send on WhatsApp
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
            <p className="text-center text-xs text-muted-foreground">
              Prefer email? Write to{" "}
              <a
                href={`mailto:${ENQUIRY_EMAIL}`}
                className="text-gold-ink underline-offset-4 hover:underline"
              >
                {ENQUIRY_EMAIL}
              </a>
            </p>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
