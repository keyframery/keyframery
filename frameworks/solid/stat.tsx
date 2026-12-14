import { omit, type ComponentProps } from "solid-js"
import type { JSX } from "@solidjs/web"
export * from "./lib/parts/stat"

/* Styled stats: the animated primitive plus the Keyframery look. A stat is a quiet card: a muted
   label with an optional icon in a small well, one big number, the delta as a tinted pill with an
   arrow, the comparison beside it, and room for a sparkline under them. In a StatGroup the stats
   share one surface, split by hairlines: four across on a wide container, two, then one, by
   container queries.

   The delta's colour means status: green for good news, the destructive colour for bad, muted for
   flat. `downIsGood` turns it round. Its arrow turns to the new direction on a spring.

   Theming: set these CSS variables on a stat, a group or anything around them. Each falls back to
   the theme's own token, so it looks the same until you set one.
     --stat-surface      the card                       (default: --background, --card in dark)
     --stat-divider      the hairlines in a group       (default: --border)
     --stat-label        the label                      (default: --muted-foreground)
     --stat-positive     good news                      (default: green oklch(0.55 0.15 150), lighter in dark)
     --stat-negative     bad news                       (default: --destructive)
     --stat-value-size   the number's size              (default: 28px)
     --stat-radius       the corners                    (default: 16px)
     --stat-padding      the inset                      (default: 1.25rem) */

function ArrowUpRight(props: JSX.SvgSVGAttributes<SVGSVGElement>) { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" {...props}><path d="M7 17 17 7M7 7h10v10" /></svg> }

import {
  Roll,
  Stat as StatPrimitive,
  StatChart as StatChartPrimitive,
  StatComparison as StatComparisonPrimitive,
  StatDelta as StatDeltaPrimitive,
  StatGroup as StatGroupPrimitive,
  StatIcon as StatIconPrimitive,
  StatLabel as StatLabelPrimitive,
  StatValue as StatValuePrimitive,
} from "./lib/parts/stat"
import { Speed, type SpeedProps } from "./lib/speed"
import { cn, withClass } from "./lib/utils"

/* A placeholder at the part's own size while loading: the ink goes, a soft block stays. */
const placeholder =
  "data-loading:rounded-[6px] data-loading:text-transparent! data-loading:bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)]! data-loading:shadow-none! dark:data-loading:bg-[color-mix(in_oklab,var(--foreground)_9%,transparent)]!"

const surface = cn(
  "rounded-[var(--stat-radius,16px)] bg-[var(--stat-surface,var(--background))]",
  "shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-14px_rgb(0_0_0/0.14)]",
  "dark:bg-[var(--stat-surface,var(--card))] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]",
)

/* Tone colours, as variables the delta and the chart both read. */
const tones = cn(
  "[--stat-tone:var(--muted-foreground)]",
  "data-[tone=positive]:[--stat-tone:var(--stat-positive,oklch(0.55_0.15_150))] dark:data-[tone=positive]:[--stat-tone:var(--stat-positive,oklch(0.74_0.16_150))]",
  "data-[tone=negative]:[--stat-tone:var(--stat-negative,var(--destructive))]",
)

function Stat(input: ComponentProps<typeof StatPrimitive> & SpeedProps) {
  const props = omit(input, "speed", "class")
  return (
    <Speed speed={input.speed}>
      <StatPrimitive
        class={withClass(
          cn(
            "flex flex-wrap content-start items-start gap-x-3 p-[var(--stat-padding,1.25rem)] text-foreground",
            "[&_:is([data-slot=stat-icon],[data-slot=stat-delta])>svg]:size-3.5 [&_:is([data-slot=stat-icon],[data-slot=stat-delta])>svg]:shrink-0 [&_:is([data-slot=stat-icon],[data-slot=stat-delta])>svg]:stroke-[1.75]",
            surface,
            tones,
          ),
          input.class,
        )}
        {...props}
      />
    </Speed>
  )
}

function StatLabel(input: ComponentProps<typeof StatLabelPrimitive>) {
  const props = omit(input, "class")
  return (
    <StatLabelPrimitive
      class={withClass(
        cn("min-w-0 flex-1 truncate py-px text-[13px] leading-[1.3] font-medium text-[color:var(--stat-label,var(--muted-foreground))]", placeholder, "data-loading:flex-none"),
        input.class,
      )}
      {...props}
    />
  )
}

/* A small well beside the label. Put a lucide icon in it. */
function StatIcon(input: ComponentProps<typeof StatIconPrimitive>) {
  const props = omit(input, "class")
  return (
    <StatIconPrimitive
      class={withClass(
        cn(
          "ml-auto -mt-1 -mr-1 grid size-7 shrink-0 place-items-center rounded-[8px] bg-muted text-muted-foreground",
          "shadow-[inset_0_1px_2px_rgb(0_0_0/0.06),inset_0_0_0_1px_rgb(0_0_0/0.03)] dark:shadow-[inset_0_1px_2px_rgb(0_0_0/0.45),inset_0_0_0_1px_rgb(255_255_255/0.04)]",
          "data-loading:text-transparent",
        ),
        input.class,
      )}
      {...props}
    />
  )
}

function StatValue(input: ComponentProps<typeof StatValuePrimitive>) {
  const props = omit(input, "class")
  return (
    <StatValuePrimitive
      class={withClass(
        cn(
          "mt-2.5 w-full text-[length:var(--stat-value-size,28px)] leading-[1.1] font-semibold tracking-tight tabular-nums",
          "data-loading:text-transparent data-loading:[&_[data-roll]]:rounded-[6px] data-loading:[&_[data-roll]]:bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)] dark:data-loading:[&_[data-roll]]:bg-[color-mix(in_oklab,var(--foreground)_9%,transparent)]",
          "[&_[data-roll]]:transition-[background-color] [&_[data-roll]]:duration-[calc(420ms*var(--kf-speed,1))] [&_[data-roll]]:ease-house",
        ),
        input.class,
      )}
      {...props}
    />
  )
}

/* A tinted pill: the arrow turns to the direction on a spring, the number Rolls, the colour
   crossfades when the news changes. */
function StatDelta(input: ComponentProps<typeof StatDeltaPrimitive>) {
  const props = omit(input, "class", "children")
  return (
    <StatDeltaPrimitive
      class={withClass(
        cn(
          "mt-2.5 inline-flex h-5 shrink-0 items-center gap-0.5 rounded-full pr-1.5 pl-1 text-[12px] leading-none font-medium tabular-nums",
          "bg-[color-mix(in_oklch,var(--stat-tone)_12%,transparent)] text-[color:var(--stat-tone)]",
          "data-[tone=neutral]:bg-[color-mix(in_oklch,var(--foreground)_6%,transparent)]",
          /* Status colour switches at once (a crossfade from red to green passes through brown); the arrow's turn carries the change. */
          "[transition-property:opacity,filter]",
          "[&>svg]:transition-[rotate] [&>svg]:duration-[calc(560ms*var(--kf-speed,1))] [&>svg]:ease-spring motion-reduce:[&>svg]:transition-none",
          "data-[trend=down]:[&>svg]:rotate-90 data-[trend=flat]:[&>svg]:rotate-45",
          placeholder,
        ),
        input.class,
      )}
      {...props}
    >
      {input.children ??
        ((state) => (
          <>
            <ArrowUpRight aria-hidden="true" />
            <span class="sr-only">{state.words}</span>
            <span aria-hidden="true">
              <Roll text={state.text} />
            </span>
          </>
        ))}
    </StatDeltaPrimitive>
  )
}

function StatComparison(input: ComponentProps<typeof StatComparisonPrimitive>) {
  const props = omit(input, "class")
  return (
    <StatComparisonPrimitive
      class={withClass(cn("mt-2.5 min-w-0 flex-1 truncate text-[12px] leading-5 text-muted-foreground", placeholder, "data-loading:flex-none"), input.class)}
      {...props}
    />
  )
}

/* Room for a sparkline under the numbers. A Sparkline inside takes the delta's colour. */
function StatChart(input: ComponentProps<typeof StatChartPrimitive>) {
  const props = omit(input, "class")
  return (
    <StatChartPrimitive
      class={withClass(
        cn(
          "mt-4 w-full",
          "[&_[data-slot=sparkline]]:[--sparkline-tone:var(--sparkline-color,var(--stat-tone))] [&_[data-slot=sparkline]]:[--sparkline-height:var(--stat-chart-height,2.75rem)]",
          "data-[tone=neutral]:[&_[data-slot=sparkline]]:[--sparkline-tone:var(--sparkline-color,var(--chart-1))]",
          "data-loading:[&>*]:opacity-0",
          placeholder,
        ),
        input.class,
      )}
      {...props}
    />
  )
}

/* One surface; the stats inside drop their own and are split by hairlines, which each stat draws on
   its left and top edge and the grid clips at its own edges, so any column count works. */
function StatGroup(input: ComponentProps<typeof StatGroupPrimitive>) {
  const props = omit(input, "class", "gridClassName")
  return (
    <StatGroupPrimitive
      class={withClass(cn("@container/stats w-full", surface), input.class)}
      gridClassName={cn(
        "overflow-hidden rounded-[inherit] grid-cols-1 @[26rem]/stats:grid-cols-2 @[48rem]/stats:grid-cols-[repeat(var(--stat-group-columns,4),minmax(0,1fr))]",
        "[&>[data-slot=stat]]:rounded-none [&>[data-slot=stat]]:bg-transparent",
        "[&>[data-slot=stat]]:shadow-[-1px_0_0_var(--stat-divider,var(--border)),0_-1px_0_var(--stat-divider,var(--border))]",
        input.gridClassName,
      )}
      {...props}
    />
  )
}

export { Stat, StatChart, StatComparison, StatDelta, StatGroup, StatIcon, StatLabel, StatValue }
