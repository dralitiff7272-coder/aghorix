import { cn } from "@/lib/utils";

/*
 * The hero's three stage colours, reused wherever a watch is shown so every picture on the
 * site sits on the same peach / grey / charcoal ground instead of its original studio backdrop.
 */
export type Tone = "peach" | "grey" | "charcoal";

const TONES: Tone[] = ["peach", "grey", "charcoal"];
export const toneFor = (i: number): Tone => TONES[i % TONES.length]!;

export const TONE_BG: Record<Tone, string> = {
  peach: "bg-[var(--stage-peach)]",
  grey: "bg-[var(--stage-grey)]",
  charcoal: "bg-[var(--stage-charcoal)]",
};
/** Edge of each panel: a fine peach rim marks the warm stage in the dark theme. */
const TONE_RIM: Record<Tone, string> = {
  peach: "[box-shadow:var(--stage-peach-rim)]",
  grey: "[box-shadow:var(--stage-rim)]",
  charcoal: "[box-shadow:var(--stage-rim)]",
};
/** A slightly lighter disc of the same colour, echoing the hero's circles. */
const TONE_DISC: Record<Tone, string> = {
  peach: "[background:var(--stage-peach-disc)]",
  grey: "[background:var(--stage-grey-disc)]",
  charcoal: "[background:var(--stage-charcoal-disc)]",
};
/** Text placed directly on a stage. */
export const TONE_TEXT: Record<Tone, string> = {
  peach: "text-[var(--on-stage)]",
  grey: "text-[var(--on-stage)]",
  charcoal: "text-white",
};
export const TONE_MUTED: Record<Tone, string> = {
  peach: "text-[var(--on-stage)]/80",
  grey: "text-[var(--on-stage)]/80",
  charcoal: "text-white/80",
};

/** The transparent cut-out made from a catalogue photo. */
export const cutout = (src: string) => src.replace(/^\/(.*)\.jpg$/, "/cutouts/$1.webp");

export const WATCH_SHADOW =
  "[filter:drop-shadow(0_28px_26px_rgb(0_0_0/0.3))_drop-shadow(0_6px_8px_rgb(0_0_0/0.2))]";

/** A watch standing on a coloured stage. Size the stage with `className`. */
export function WatchStage({
  src,
  alt = "",
  tone,
  className,
  imgClassName,
  disc = true,
  eager = false,
  style,
  children,
}: {
  src: string;
  alt?: string;
  tone: Tone;
  className?: string;
  imgClassName?: string;
  disc?: boolean;
  eager?: boolean;
  /** Used to name the panel for the zoom-open view transition. */
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  return (
    <div
      data-stage
      style={style}
      className={cn("relative isolate overflow-hidden", TONE_BG[tone], TONE_RIM[tone], className)}
    >
      {disc && (
        <div
          aria-hidden="true"
          className={cn(
            "absolute left-1/2 top-1/2 aspect-square w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full",
            TONE_DISC[tone],
          )}
        />
      )}
      <img
        src={cutout(src)}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        draggable={false}
        className={cn(
          "absolute left-1/2 top-1/2 h-[76%] w-auto max-w-[86%] -translate-x-1/2 -translate-y-1/2 select-none object-contain",
          WATCH_SHADOW,
          imgClassName,
        )}
      />
      {children}
    </div>
  );
}
