import { useEffect, useState } from "react";
import { ArrowRight, Mail } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ENQUIRY_EMAIL, WATCHES, formatPrice, type Watch } from "./watches";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  watch: Watch | null;
};

/**
 * Browse-only enquiry: there is no checkout or backend, so the form composes an email
 * to ENQUIRY_EMAIL in the visitor's own mail app.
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
    const subject = `AGHORIX enquiry${chosen ? ` — ${chosen.name}` : ""}`;
    const body = [
      `Name: ${name}`,
      chosen ? `Model: ${chosen.name} (${formatPrice(chosen.price)})` : "Model: Not decided yet",
      "",
      message,
    ].join("\n");
    window.location.href = `mailto:${ENQUIRY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const field =
    "w-full border-b border-foreground/15 bg-transparent py-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-gold focus:outline-none transition-colors";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl gap-0 overflow-hidden border-foreground/10 bg-card p-0 sm:rounded-none">
        <div className="grid md:grid-cols-[0.9fr_1.1fr]">
          <div className="relative hidden min-h-[420px] bg-ink md:block">
            {chosen ? (
              <img
                src={chosen.image}
                alt={chosen.name}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 grid grid-cols-2">
                {WATCHES.slice(0, 4).map((w) => (
                  <img key={w.id} src={w.image} alt="" className="h-full w-full object-cover" />
                ))}
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent" />
            {chosen && (
              <div className="absolute bottom-6 left-6 right-6 text-white">
                <p className="font-display text-3xl">{chosen.name}</p>
                <p className="mt-1 text-sm text-gold-ink">{formatPrice(chosen.price)}</p>
              </div>
            )}
          </div>

          <form onSubmit={submit} className="space-y-5 p-8 md:p-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.35em] text-gold-ink">
                Private enquiry
              </p>
              <DialogTitle className="mt-3 font-display text-3xl font-light">
                Let us find your AGHORIX.
              </DialogTitle>
              <DialogDescription className="mt-2 text-sm text-muted-foreground">
                Tell us what you are looking for. Your message opens in your email app, addressed to
                our advisors.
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
              className="group inline-flex w-full items-center justify-center gap-3 bg-gold px-6 py-4 text-xs font-medium uppercase tracking-[0.25em] text-on-gold transition hover:bg-gold-soft"
            >
              <Mail className="h-4 w-4" />
              Send enquiry
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
            <p className="text-center text-xs text-muted-foreground">
              Or write to us directly at{" "}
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
