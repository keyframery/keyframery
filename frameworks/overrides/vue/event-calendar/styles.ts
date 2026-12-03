import { cn } from "@/lib/utils"

export const eventCalendarPress = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:z-20 transition-[background-color,box-shadow,scale] duration-[calc(130ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none active:scale-[calc(1-0.025*var(--kf-flourish,1))]"

export const surface = "bg-[var(--event-calendar-surface,var(--background))] text-[color:var(--event-calendar-ink,var(--foreground))]"
export const border = "border-[var(--event-calendar-grid-line,var(--border))]"
export const muted = "bg-[var(--event-calendar-off-hours,var(--muted))]"
export const keyClass = cn(
  "inline-flex min-h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border border-border bg-background px-2.5 text-[13px] leading-none font-medium shadow-xs hover:bg-accent aria-disabled:opacity-50",
  "@max-[660px]:min-h-10",
  eventCalendarPress,
)
export const primary = cn(keyClass, "border-transparent bg-primary text-primary-foreground hover:bg-primary/90")
export const field = "h-9 w-full min-w-0 rounded-[10px] border border-input bg-background px-2 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
export const rowClass = "grid grid-cols-[var(--ec-columns)]"
export const cardClass = cn(
  "block min-w-0 cursor-pointer overflow-hidden rounded-[var(--event-calendar-event-radius,6px)] border-s-2 border-s-[var(--ec-color,var(--event-calendar-accent,var(--primary)))] text-start",
  "bg-[var(--ec-fill,var(--event-calendar-event-surface,var(--accent)))] text-[color:var(--event-calendar-ink,var(--foreground))]",
  "aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-[var(--ec-color,var(--event-calendar-accent,var(--primary)))]",
  "data-dragging:opacity-35 data-[status=pending]:opacity-60 data-[status=failed]:outline-destructive",
  eventCalendarPress,
)
