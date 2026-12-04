import { cn } from "@/lib/utils"

export const eventCalendarPress = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:z-20 transition-[background-color,box-shadow,scale] duration-[calc(130ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none active:scale-[calc(1-0.025*var(--kf-flourish,1))]"

export const surface = "bg-[var(--event-calendar-surface,var(--background))] text-[color:var(--event-calendar-ink,var(--foreground))]"
export const border = "border-[var(--event-calendar-grid-line,var(--border))]"
/* Hour and day rules sit a step lighter than the frame, so events read first. */
export const rule = "border-[color-mix(in_oklab,var(--event-calendar-grid-line,var(--border))_72%,transparent)]"
export const muted = "bg-[var(--event-calendar-off-hours,var(--muted))]"
/* Weekends and off-hours are tints, light enough that the week never reads as half disabled. */
export const weekend = "bg-[color-mix(in_oklab,var(--event-calendar-off-hours,var(--muted))_30%,transparent)]"
export const offHours = "bg-[color-mix(in_oklab,var(--event-calendar-off-hours,var(--muted))_55%,transparent)]"
/* Unavailable and background ranges: a fine hatch over the off-hours tone. */
export const hatch = "bg-[repeating-linear-gradient(135deg,transparent_0_5px,color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_12%,transparent)_5px_6.5px)]"
/* The accent is resolved once on the root: --event-calendar-accent, else a warm red. */
export const accentDefaults = "[--ec-accent:var(--event-calendar-accent,oklch(0.63_0.21_25))] dark:[--ec-accent:var(--event-calendar-accent,oklch(0.7_0.19_25))] [--ec-mix:14%] dark:[--ec-mix:22%] [--ec-tone:58%] dark:[--ec-tone:42%]"
/* The readout tag a drag or keyboard move shows: neutral dark, red when the drop is refused. */
export const tagClass = "pointer-events-none absolute z-40 grid w-max max-w-56 gap-px rounded-[7px] bg-[oklch(0.24_0_0)] px-2 py-1 text-[11px] leading-[1.25] text-white shadow-[0_6px_16px_-6px_rgb(0_0_0/0.45)] dark:bg-[oklch(0.34_0_0)] data-[invalid=true]:bg-destructive data-[invalid=true]:text-white"
export const keyClass = cn(
  "inline-flex min-h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border border-border bg-background px-2.5 text-[13px] leading-none font-medium shadow-xs hover:bg-accent aria-disabled:opacity-50",
  "@max-[660px]:min-h-10",
  eventCalendarPress,
)
export const primary = cn(keyClass, "border-transparent bg-primary text-primary-foreground hover:bg-primary/90")
/* Previous, Today and Next share one key, split by hairlines. */
export const navKey = cn("inline-flex h-8 min-w-8 cursor-pointer items-center justify-center text-[13px] leading-none font-medium hover:bg-accent first:rounded-s-[9px] last:rounded-e-[9px] @max-[660px]:h-10 @max-[660px]:min-w-10", eventCalendarPress)
export const rowClass = "grid grid-cols-[var(--ec-columns)]"
export const cardClass = cn(
  "block min-w-0 cursor-pointer overflow-hidden rounded-[var(--event-calendar-event-radius,6px)] text-start [--ec-c:var(--ec-color,var(--muted-foreground))]",
  "bg-[var(--ec-fill,var(--event-calendar-event-surface,var(--accent)))] hover:[--ec-mix:19%] dark:hover:[--ec-mix:28%]",
  /* Titles take a deep shade of the event's own hue. */
  "text-[color:color-mix(in_oklab,var(--ec-c)_var(--ec-tone),var(--event-calendar-ink,var(--foreground)))]",
  /* Selected: the solid category colour with white text. */
  "aria-pressed:bg-[var(--ec-c)] aria-pressed:text-white aria-pressed:before:bg-white/75",
  /* A removal waiting for its answer: the event dims in place, its stripe untouched. */
  "data-pending-delete:opacity-45",
  "data-dragging:opacity-40 data-editing:opacity-45 data-[status=pending]:opacity-60 data-[status=failed]:ring-1 data-[status=failed]:ring-inset data-[status=failed]:ring-destructive",
  /* The lifted copy that follows the pointer. */
  "data-drag-preview:cursor-grabbing data-drag-preview:shadow-[0_14px_30px_-10px_rgb(0_0_0/0.4),0_3px_8px_-2px_rgb(0_0_0/0.16)] data-drag-preview:[scale:calc(1.015+0.01*var(--kf-flourish,1))]",
  "data-drag-preview:data-[invalid=true]:ring-2 data-drag-preview:data-[invalid=true]:ring-destructive",
  eventCalendarPress,
)
/* The thin colour stripe inside a timed or agenda event: 3px in, 3px wide, then 8px to the text. */
export const stripe = "relative ps-[14px] before:absolute before:inset-y-1 before:start-[3px] before:w-[3px] before:rounded-full before:bg-[var(--ec-c)]"
