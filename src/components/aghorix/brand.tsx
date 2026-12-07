import { cn } from "@/lib/utils";

/** The AGHORIX "A" mark: a sharp serif apex crossed by a horizon arc. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("h-8 w-8", className)}>
      <defs>
        <linearGradient id="agx-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3e3c3" />
          <stop offset="0.5" stopColor="#c9a46c" />
          <stop offset="1" stopColor="#8a6a3d" />
        </linearGradient>
      </defs>
      <path d="M32 4 L54 58 H47 L32 19 L17 58 H10 Z" fill="currentColor" />
      <path
        d="M6 42 C 20 33, 44 33, 58 42"
        fill="none"
        stroke="url(#agx-gold)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="32" cy="35.3" r="1.6" fill="#f3e3c3" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <Mark className="h-7 w-7 text-foreground" />
      <span className="font-display text-xl tracking-[0.32em] text-foreground">AGHORIX</span>
    </span>
  );
}

/** Small caps label used above section headings. */
export function Eyebrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.35em] text-gold-ink",
        className,
      )}
    >
      <span className="h-px w-8 bg-gold/70" />
      {children}
    </p>
  );
}
