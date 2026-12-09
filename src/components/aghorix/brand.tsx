import { cn } from "@/lib/utils";

/*
 * The AG HORIX logo artwork is black ink on a transparent background
 * (public/aghorix-monogram.png and public/aghorix-logo.png). It is inverted to
 * white on the dark theme and shown as-is on the light theme.
 */
const INK = "invert light:invert-0 light:[.stage-dark_&]:invert";

/** The "AG" monogram on its own. */
export function Monogram({ className }: { className?: string }) {
  return (
    <img
      src="/aghorix-monogram.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn("h-8 w-auto select-none", INK, className)}
    />
  );
}

/** The full stacked logo: monogram above "AG HORIX". */
export function Logo({ className }: { className?: string }) {
  return (
    <img
      src="/aghorix-logo.png"
      alt="AG HORIX"
      draggable={false}
      className={cn("h-20 w-auto select-none", INK, className)}
    />
  );
}

/** Monogram with the name beside it, for the header and menus. */
export function Wordmark({
  className,
  nameClassName,
}: {
  className?: string;
  /** Extra classes for the "AG HORIX" text, e.g. to hide it on the narrowest phones. */
  nameClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <Monogram className="h-7 md:h-8" />
      <span
        className={cn(
          "font-display text-[17px] font-medium tracking-[0.24em] text-foreground md:text-lg",
          nameClassName,
        )}
      >
        AG HORIX
      </span>
    </span>
  );
}
