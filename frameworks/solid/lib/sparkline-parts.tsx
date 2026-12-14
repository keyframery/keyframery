import { For, omit, merge, createUniqueId } from "solid-js"
import { type JSX, type ComponentProps } from "@solidjs/web"

/* Animated sparkline, on UI SDK's core. UI SDK ships no sparkline, so the behaviour and the geometry
   are defined in `../../../src/components/core/sparkline` with `definePrimitive` and rendered here. No charting
   library: the line and area are SVG in a 0–100 box, bars and dots are elements placed by CSS
   variables. This file adds the layout those variables need and the motion. Colours, radii and
   sizes stay yours; the marks draw in `--sparkline-tone` (falling back to the text colour).

   - Draw: a line draws itself from the left with its area unrolling under it; then the last point
     pops in. Bars Cascade: they grow from the baseline one after another, left to right.
   - Tween: new data moves the line, the area, every bar and the last point on a spring. Paths of any
     length up to 97 points tween into each other (see the core).
   - Glide: while someone scrubs, a hairline and a dot ride to the point under the pointer or the
     arrow keys, and the readout follows them with its value Rolling.
   - Flourish: the first draw, the bars' growth and cascade, the late pop of the dots, the rolls and the
     marker's and readout's grow scale with --kf-flourish; the tween and the glide stay.

   Every moving value is a CSS variable from the core (`--sparkline-x`, `--sparkline-y`,
   `--sparkline-w`, `--sparkline-h` in percent, `--sparkline-path`). */

import type { SlotName, StateOf } from "@ui-sdk/core"
import { type PartProps, usePart, usePrimitive } from "@ui-sdk/solid/primitive"

import { sparkline, type SparklineOptions } from "../../../src/components/core/sparkline"
import { cn, withClass } from "./utils"

type SparklinePart<Slot extends SlotName<typeof sparkline>, Tag extends keyof JSX.IntrinsicElements = "div"> = PartProps<Tag, StateOf<typeof sparkline, Slot>>

/* ---------------------------------------------------------------- Roll */

/* Roll: every digit is a column of 0 to 9 that slides to its value on a spring. Positions are keyed
   from the right, so a new leading digit is added instead of everything shifting. */
function Roll(input: { text: string; class?: string }) {
  const places = () => Array.from({ length: input.text.length }, (_, i) => input.text.length - i)
  return (
    <>
      <span class="sr-only">{input.text}</span>
      <span data-roll="" aria-hidden="true" class={cn("inline-flex h-[1lh] overflow-hidden whitespace-pre tabular-nums", input.class)}>
        <For each={places()}>{place => {
          const char = () => input.text.at(-place) ?? ""
          return <>{/\d/.test(char()) ? (
            <span
              style={{ "--d": Number(char()) } as JSX.CSSProperties}
              class="flex flex-col transition-[translate] duration-[calc(480ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring [translate:0_calc(var(--d)*-1lh)] motion-reduce:transition-none!"
            >
              {Array.from({ length: 10 }, (_, d) => (
                <span class="h-[1lh]">
                  {d}
                </span>
              ))}
            </span>
          ) : (
            <span>{char()}</span>
          )}</>
        }}</For>
      </span>
    </>
  )
}

/* ---------------------------------------------------------------- root */

type SparklineProps = SparklineOptions & Omit<SparklinePart<"root">, keyof SparklineOptions>

/** The sparkline. With no children it draws the plot with its marks, the last point and the
    readout. Name it with `label` and `period` (it reads "Revenue, last 14 days, up 12%"), or
    with your own `aria-label`. */
function Sparkline(input: SparklineProps) {
  const props = omit(input, "data", "labels", "type", "curve", "label", "period", "formatValue", "downIsGood", "flatThreshold", "reference", "extremes", "includeZero", "activeIndex", "defaultActiveIndex", "onActiveIndexChange", "class", "children")
  const handle = usePrimitive(sparkline, () => ({
    data: input.data,
    labels: input.labels,
    type: input.type,
    curve: input.curve,
    label: input.label,
    period: input.period,
    formatValue: input.formatValue,
    downIsGood: input.downIsGood,
    flatThreshold: input.flatThreshold,
    reference: input.reference,
    extremes: input.extremes,
    includeZero: input.includeZero,
    activeIndex: input.activeIndex,
    defaultActiveIndex: input.defaultActiveIndex,
    onActiveIndexChange: input.onActiveIndexChange,
  }))
  return usePart(
    handle,
    "root",
    () => ({}),
    merge(props, {
      class: withClass("group/sparkline relative isolate block min-w-0", input.class),
      get children() { return input.children ?? <SparklinePlot /> },
    }),
    "div",
  )
}

/* ---------------------------------------------------------------- plot */

/** The marks' box, inset by `--sparkline-inset` (default 4px) so the dots at the ends stay inside.
    With no children: the reference line, the marks, the extremes, the cursor, the last point and
    the readout. The points (the keyboard layer) are always added. */
function SparklinePlot(input: SparklinePart<"plot">) {
  const props = omit(input, "class", "children")
  return usePart(
    sparkline,
    "plot",
    () => ({}),
    merge(props, {
      class: withClass("absolute inset-[var(--sparkline-inset,4px)] touch-pan-y", input.class),
      children: (state: StateOf<typeof sparkline, "plot">) => (
        <>
          {typeof input.children === "function"
            ? input.children(state)
            : (input.children ?? (
                <>
                  <SparklineReference />
                  <SparklineCursor />
                  {state.type === "bar" ? <SparklineBars count={state.count} /> : <SparklineSvg />}
                  <SparklineExtreme value="max" />
                  <SparklineExtreme value="min" />
                  <SparklineMarker />
                  <SparklineEnd />
                  <SparklineReadout />
                </>
              ))}
          <SparklinePoints />
        </>
      ),
    }),
    "div",
  )
}

/* ---------------------------------------------------------------- line and area */

/* The line draws itself from the left; it tweens to new values on a spring. The draw scales with
   --kf-flourish; the tween stays. */
const lineMotion = cn(
  "fill-none [d:var(--sparkline-path)] [vector-effect:non-scaling-stroke]",
  "[clip-path:inset(-50%_-6%_-50%_-6%)] starting:[clip-path:inset(-50%_106%_-50%_-6%)]",
  `[transition:d_calc(720ms*var(--kf-speed,1))_var(--ease-spring),clip-path_calc(900ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)]`,
  "motion-reduce:transition-none",
)

/** The SVG with the area's gradient, the area and the line. */
function SparklineSvg(input: SparklinePart<"svg", "svg">) {
  const props = omit(input, "class", "children")
  const id = createUniqueId().replace(/[^\w-]/g, "")
  return usePart(
    sparkline,
    "svg",
    () => ({}),
    merge(props, {
      class: withClass("pointer-events-none absolute inset-0 size-full overflow-visible", input.class),
      get children() { return input.children ?? (
        <>
          <defs>
            <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ "stop-color": "var(--sparkline-tone,currentColor)", "stop-opacity": "var(--sparkline-fill-top,0.24)" }} />
              <stop offset="1" style={{ "stop-color": "var(--sparkline-tone,currentColor)", "stop-opacity": "var(--sparkline-fill-bottom,0)" }} />
            </linearGradient>
          </defs>
          <SparklineArea fill={`url(#${id}-fill)`} />
          <SparklineLine />
        </>
      ) },
    }),
    "svg",
  )
}

/** The line. */
function SparklineLine(input: SparklinePart<"line", "path">) {
  const props = omit(input, "class")
  return usePart(sparkline, "line", () => ({}), merge(props, { class: withClass(lineMotion, input.class) }), "path")
}

/** The fill under the line, for `type="area"`. Give it `fill`, as `SparklineSvg` does with a gradient. */
function SparklineArea(input: SparklinePart<"area", "path">) {
  const props = omit(input, "class")
  return usePart(sparkline, "area", () => ({}), merge(props, { class: withClass(lineMotion.replace("fill-none ", ""), input.class) }), "path")
}

/* ---------------------------------------------------------------- bars */

/* Bars grow from the baseline one after another; the cascade takes about 520ms whatever the count.
   The growth on mount and the stagger scale with --kf-flourish; a new value still tweens. */
const barMotion = cn(
  "absolute left-[calc(var(--sparkline-x)*1%)] w-[calc(var(--sparkline-w)*1%)] bottom-[calc(var(--sparkline-y)*1%)] h-[calc(var(--sparkline-h)*1%)] starting:h-[calc(var(--sparkline-h)*1%*(1-var(--kf-flourish,1)))]",
  "data-negative:bottom-auto data-negative:top-[calc((100-var(--sparkline-y)-var(--sparkline-h))*1%)]",
  "data-dim:opacity-45",
  `transition-[left,width,bottom,top,height,opacity] duration-[calc(640ms*var(--kf-speed,1))] ease-spring`,
  `[transition-delay:calc(var(--sparkline-i,0)*calc(520ms*var(--kf-speed,1)*var(--kf-flourish,1))/var(--sparkline-n,1)),calc(var(--sparkline-i,0)*calc(520ms*var(--kf-speed,1)*var(--kf-flourish,1))/var(--sparkline-n,1)),calc(var(--sparkline-i,0)*calc(520ms*var(--kf-speed,1)*var(--kf-flourish,1))/var(--sparkline-n,1)),calc(var(--sparkline-i,0)*calc(520ms*var(--kf-speed,1)*var(--kf-flourish,1))/var(--sparkline-n,1)),calc(var(--sparkline-i,0)*calc(520ms*var(--kf-speed,1)*var(--kf-flourish,1))/var(--sparkline-n,1)),0ms]`,
  "motion-reduce:transition-none",
)

/** The bars, for `type="bar"`. */
function SparklineBars(input: { count: number } & ComponentProps<"div">) {
  const props = omit(input, "count", "class")
  return (
    <div aria-hidden="true" class={cn("pointer-events-none absolute inset-0", input.class)} style={{ "--sparkline-n": Math.max(1, input.count) } as JSX.CSSProperties} {...props}>
      {Array.from({ length: input.count }, (_, i) => (
        <SparklineBar value={String(i)} />
      ))}
    </div>
  )
}

/** One bar, keyed by its index as a string. */
function SparklineBar(input: { value: string } & Omit<SparklinePart<"bar">, "value">) {
  const props = omit(input, "value", "class")
  return usePart(sparkline, "bar", () => ({ value: input.value }), merge(props, { class: withClass(barMotion, input.class) }), "div")
}

/* ---------------------------------------------------------------- reference, extremes, end */

const pointBox = "absolute left-[calc(var(--sparkline-x)*1%)] top-[calc(var(--sparkline-y)*1%)] -translate-1/2"
const follow = `[transition:left_calc(720ms*var(--kf-speed,1))_var(--ease-spring),top_calc(720ms*var(--kf-speed,1))_var(--ease-spring),scale_calc(360ms*var(--kf-speed,1))_var(--ease-pop),opacity_calc(200ms*var(--kf-speed,1))_var(--ease-house)]`

/** The dashed line at `reference`. It glides when the value or the range changes. */
function SparklineReference(input: SparklinePart<"reference">) {
  const props = omit(input, "class")
  return usePart(
    sparkline,
    "reference",
    () => ({}),
    merge(props, {
      class: withClass(
        cn(
          "pointer-events-none absolute inset-x-0 top-[calc(var(--sparkline-y)*1%)] h-0 starting:opacity-[calc(1-var(--kf-flourish,1))]",
          `[transition:top_calc(720ms*var(--kf-speed,1))_var(--ease-spring),opacity_calc(400ms*var(--kf-speed,1))_var(--ease-house)] motion-reduce:transition-none`,
        ),
        input.class,
      ),
    }),
    "div",
  )
}

/** A dot on the highest (`value="max"`) or lowest (`value="min"`) point, shown by `extremes`. */
function SparklineExtreme(input: { value: "max" | "min" } & Omit<SparklinePart<"extreme">, "value">) {
  const props = omit(input, "value", "class")
  return usePart(
    sparkline,
    "extreme",
    () => ({ value: input.value }),
    merge(props, {
      class: withClass(
        cn(
          pointBox,
          "pointer-events-none size-[var(--sparkline-dot,6px)] starting:scale-[calc(1-var(--kf-flourish,1))] starting:opacity-[calc(1-var(--kf-flourish,1))]",
          follow,
          `[transition-delay:0ms,0ms,calc(760ms*var(--kf-speed,1)*var(--kf-flourish,1)),calc(760ms*var(--kf-speed,1)*var(--kf-flourish,1))] motion-reduce:transition-none`,
        ),
        input.class,
      ),
    }),
    "div",
  )
}

/** The last point. It pops in once the line has drawn up to it, and follows new data. On bars it
    marks nothing: the styled part colours the last bar instead. */
function SparklineEnd(input: SparklinePart<"end">) {
  const props = omit(input, "class")
  return usePart(
    sparkline,
    "end",
    () => ({}),
    merge(props, {
      class: withClass(
        cn(
          pointBox,
          "pointer-events-none size-[var(--sparkline-dot,6px)] starting:scale-[calc(1-var(--kf-flourish,1))] starting:opacity-[calc(1-var(--kf-flourish,1))] data-[type=bar]:hidden",
          "group-data-active/sparkline:scale-75 group-data-active/sparkline:opacity-50",
          follow,
          `[transition-delay:0ms,0ms,calc(820ms*var(--kf-speed,1)*var(--kf-flourish,1)),calc(820ms*var(--kf-speed,1)*var(--kf-flourish,1))] motion-reduce:transition-none`,
        ),
        input.class,
      ),
    }),
    "div",
  )
}

/* ---------------------------------------------------------------- scrub */

const glide = `[transition:left_calc(320ms*var(--kf-speed,1))_var(--ease-spring),top_calc(320ms*var(--kf-speed,1))_var(--ease-spring),translate_calc(320ms*var(--kf-speed,1))_var(--ease-spring),scale_calc(300ms*var(--kf-speed,1))_var(--ease-pop),opacity_calc(160ms*var(--kf-speed,1))_var(--ease-house)]`

/** The hairline at the point being read. */
function SparklineCursor(input: SparklinePart<"cursor">) {
  const props = omit(input, "class")
  return usePart(
    sparkline,
    "cursor",
    () => ({}),
    merge(props, {
      class: withClass(
        cn("pointer-events-none absolute inset-y-0 left-[calc(var(--sparkline-x)*1%)] w-px -translate-x-1/2 opacity-0 data-open:opacity-100", glide, "motion-reduce:transition-none"),
        input.class,
      ),
    }),
    "div",
  )
}

/** The dot that rides to the point being read, on lines and areas. */
function SparklineMarker(input: SparklinePart<"marker">) {
  const props = omit(input, "class")
  return usePart(
    sparkline,
    "marker",
    () => ({}),
    merge(props, {
      class: withClass(
        cn(pointBox, "pointer-events-none size-[calc(var(--sparkline-dot,6px)+2px)] scale-[calc(0.95-0.55*var(--kf-flourish,1))] opacity-0 data-open:scale-100 data-open:opacity-100", glide, "motion-reduce:transition-none"),
        input.class,
      ),
    }),
    "div",
  )
}

/** The value under the pointer, above the plot. With no children it shows the point's label and
    its value, whose digits Roll. */
function SparklineReadout(input: SparklinePart<"readout">) {
  const props = omit(input, "class", "children")
  return usePart(
    sparkline,
    "readout",
    () => ({}),
    merge(props, {
      class: withClass(
        cn(
          "pointer-events-none absolute bottom-[calc(100%+var(--sparkline-inset,4px)+6px)] left-[calc(var(--sparkline-x)*1%)] z-10 w-max",
          "[translate:-50%_0] data-[side=left]:[translate:calc(-100%+10px)_0] data-[side=right]:[translate:-10px_0]",
          "origin-bottom scale-[calc(0.95-0.25*var(--kf-flourish,1))] opacity-0 data-open:scale-100 data-open:opacity-100",
          glide,
          "motion-reduce:transition-none",
        ),
        input.class,
      ),
      children:
        input.children ??
        ((state) => (
          <>
            {state.label ? <span data-readout-label="">{state.label}</span> : null}
            <Roll text={state.text} />
          </>
        )),
    }),
    "div",
  )
}

/** The keyboard and screen reader layer: one tab stop, arrow keys between points. */
function SparklinePoints(input: SparklinePart<"points">) {
  const props = omit(input, "class")
  return usePart(
    sparkline,
    "points",
    () => ({}),
    merge(props, {
      class: withClass("absolute inset-0 outline-none", input.class),
      children: (state: StateOf<typeof sparkline, "points">) => state.keys.map((key) => <SparklinePoint value={key} />),
    }),
    "div",
  )
}

function SparklinePoint(input: { value: string } & Omit<SparklinePart<"point">, "value">) {
  const props = omit(input, "value", "class")
  return usePart(
    sparkline,
    "point",
    () => ({ value: input.value }),
    merge(props, { class: withClass("absolute inset-y-0 left-[calc(var(--sparkline-x)*1%)] w-[calc(var(--sparkline-w)*1%)] outline-none", input.class) }),
    "div",
  )
}

export {
  Roll,
  Sparkline,
  SparklineArea,
  SparklineBar,
  SparklineBars,
  SparklineCursor,
  SparklineEnd,
  SparklineExtreme,
  SparklineLine,
  SparklineMarker,
  SparklinePlot,
  SparklinePoint,
  SparklinePoints,
  type SparklineProps,
  SparklineReadout,
  SparklineReference,
  SparklineSvg,
}
export { percent, type SparklineCurve, type SparklineTone, type SparklineTrend, type SparklineType } from "../../../src/components/core/sparkline"
