import { Instagram } from "lucide-react";

import { cn } from "@/lib/utils";
import { INSTAGRAM_URL, whatsappUrl } from "./watches";

/**
 * Official brand fills: WhatsApp green and the Instagram gradient. White on WhatsApp green
 * reads at only 2:1, so labels and glyphs on it use a deep green ink (about 8:1).
 */
export const WHATSAPP_BG = "bg-[#25D366] text-[#0b3b1e] hover:bg-[#3ae07a]";
export const INSTAGRAM_BG =
  "bg-[linear-gradient(45deg,#f09433_0%,#e6683c_25%,#dc2743_50%,#cc2366_75%,#bc1888_100%)]";

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.94.95-3.48-.22-.36a9.43 9.43 0 0 1-1.44-5.02c0-5.2 4.24-9.44 9.45-9.44 2.52 0 4.89.99 6.67 2.77a9.37 9.37 0 0 1 2.76 6.68c0 5.2-4.24 9.43-9.45 9.43m8.04-17.47A11.3 11.3 0 0 0 12.05.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.65l6.04-1.58a11.33 11.33 0 0 0 5.43 1.38h.01c6.26 0 11.36-5.1 11.37-11.36a11.3 11.3 0 0 0-3.34-8.06" />
    </svg>
  );
}

/** The multicolour Gmail "M". */
export function GmailIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <path fill="#4caf50" d="M45 16.2l-5 2.75-5 4.75V40h7c1.66 0 3-1.34 3-3V16.2z" />
      <path fill="#1e88e5" d="M3 16.2l3.61 1.71L13 23.7V40H6c-1.66 0-3-1.34-3-3V16.2z" />
      <path fill="#e53935" d="M35 11.2l-11 8.25-11-8.25-1 5.8 1 6.7 11 8.25 11-8.25 1-6.7z" />
      <path
        fill="#c62828"
        d="M3 12.3v3.9l10 7.5V11.2L9.88 8.86A4.3 4.3 0 0 0 7.3 8C4.92 8 3 9.92 3 12.3z"
      />
      <path
        fill="#fbc02d"
        d="M45 12.3v3.9l-10 7.5V11.2l3.12-2.34A4.3 4.3 0 0 1 40.7 8C43.08 8 45 9.92 45 12.3z"
      />
    </svg>
  );
}

/** Round brand-coloured Instagram and WhatsApp buttons. */
export function SocialIcons({
  size = "md",
  className,
}: {
  size?: "md" | "lg";
  className?: string;
}) {
  const box = size === "lg" ? "h-12 w-12" : "h-10 w-10";
  const glyph = size === "lg" ? "h-6 w-6" : "h-5 w-5";
  const base = cn(
    "grid place-items-center rounded-full text-white shadow-[0_8px_24px_-8px_rgb(0_0_0/0.5)] transition-transform duration-300 hover:-translate-y-0.5 hover:scale-105",
    box,
  );
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="AG HORIX on Instagram"
        className={cn(base, INSTAGRAM_BG)}
      >
        <Instagram className={glyph} />
      </a>
      <a
        href={whatsappUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with AG HORIX on WhatsApp"
        className={cn(base, WHATSAPP_BG)}
      >
        <WhatsAppIcon className={glyph} />
      </a>
    </div>
  );
}

/** Always-visible WhatsApp chat button, bottom right of every screen. */
export function FloatingWhatsApp({ visible }: { visible: boolean }) {
  return (
    <a
      href={whatsappUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with AG HORIX on WhatsApp"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      className={cn(
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
        "group fixed bottom-5 right-5 z-50 flex h-14 items-center gap-2 rounded-full pl-4 pr-4 text-white shadow-[0_14px_34px_-10px_rgb(37_211_102/0.7)] transition-all duration-300 hover:-translate-y-0.5 md:bottom-7 md:right-7 md:pr-5",
        WHATSAPP_BG,
      )}
    >
      <WhatsAppIcon className="h-7 w-7" />
      <span className="hidden text-sm font-semibold md:inline">Chat on WhatsApp</span>
    </a>
  );
}
