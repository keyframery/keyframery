import { createParts } from "@ui-sdk/svelte/primitive"
import { chart } from "$lib/components/keyframery/core/chart-core"
import { cn } from "$lib/utils"

export const parts = createParts(chart, {
  root: "figure", plot: "div", grid: "div", "grid-line": "div", "x-axis": "div", "y-axis": "div",
  tick: "span", cursor: "div", marks: "div", bar: "div", dot: "div", marker: "div",
  center: "div", points: "div", point: "div", tooltip: "div", "tooltip-label": "div", "tooltip-item": "div",
  "tooltip-total": "div", legend: "div", "legend-item": "button", table: "table",
})

export const glide = `transition-[top,left,opacity] duration-[calc(560ms*var(--kf-speed,1))] ease-spring motion-reduce:transition-none`

export const barMotion = cn(
  "absolute",
  "left-[calc(var(--chart-x)*1%+min(var(--chart-bar-gap,4px),var(--chart-w)*0.3%)/2)] w-[max(0px,calc(var(--chart-w)*1%-min(var(--chart-bar-gap,4px),var(--chart-w)*0.3%)))]",
  "bottom-[calc(var(--chart-y)*1%)] h-[calc(var(--chart-h)*1%)] starting:h-[calc(var(--chart-h)*1%*(1-var(--kf-flourish,1)))]",
  "data-negative:bottom-auto data-negative:top-[calc((100-var(--chart-y)-var(--chart-h))*1%)]",
  "group-data-[orientation=horizontal]/chart:bottom-auto group-data-[orientation=horizontal]/chart:top-[calc(var(--chart-y)*1%+min(var(--chart-bar-gap,4px),var(--chart-h)*0.3%)/2)] group-data-[orientation=horizontal]/chart:h-[max(0px,calc(var(--chart-h)*1%-min(var(--chart-bar-gap,4px),var(--chart-h)*0.3%)))]",
  "group-data-[orientation=horizontal]/chart:left-[calc(var(--chart-x)*1%)] group-data-[orientation=horizontal]/chart:w-[calc(var(--chart-w)*1%)] group-data-[orientation=horizontal]/chart:starting:w-[calc(var(--chart-w)*1%*(1-var(--kf-flourish,1)))] group-data-[orientation=horizontal]/chart:starting:h-[max(0px,calc(var(--chart-h)*1%-min(var(--chart-bar-gap,4px),var(--chart-h)*0.3%)))]",
  "group-data-[orientation=horizontal]/chart:data-negative:left-auto group-data-[orientation=horizontal]/chart:data-negative:right-[calc((100-var(--chart-x)-var(--chart-w))*1%)]",
  `transition-[left,right,top,bottom,width,height] duration-[calc(720ms*var(--kf-speed,1))] ease-spring`,
  `[transition-delay:calc(min(var(--chart-i,0),16)*calc(26ms*var(--kf-speed,1))*var(--kf-flourish,1)),calc(min(var(--chart-i,0),16)*calc(26ms*var(--kf-speed,1))*var(--kf-flourish,1)),calc(min(var(--chart-i,0),16)*calc(26ms*var(--kf-speed,1))*var(--kf-flourish,1)),calc(min(var(--chart-i,0),16)*calc(26ms*var(--kf-speed,1))*var(--kf-flourish,1)),calc((min(var(--chart-i,0),16)*calc(26ms*var(--kf-speed,1))+var(--chart-s,0)*calc(300ms*var(--kf-speed,1)))*var(--kf-flourish,1)),calc((min(var(--chart-i,0),16)*calc(26ms*var(--kf-speed,1))+var(--chart-s,0)*calc(300ms*var(--kf-speed,1)))*var(--kf-flourish,1))]`,
  `group-data-entered/marks:[transition-delay:calc(min(var(--chart-i,0),16)*calc(26ms*var(--kf-speed,1))*var(--kf-flourish,1))]`,
  "motion-reduce:transition-none",
)

export const lineMotion = cn(
  "fill-none [d:var(--chart-path)] [vector-effect:non-scaling-stroke]",
  "[clip-path:inset(-50%_-4%_-50%_-4%)] starting:[clip-path:inset(-50%_104%_-50%_-4%)]",
  "data-hidden:opacity-0",
  `[transition:d_calc(720ms*var(--kf-speed,1))_var(--ease-spring),clip-path_calc(1100ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house),opacity_calc(420ms*var(--kf-speed,1))_var(--ease-house)]`,
  `[transition-delay:0ms,calc(var(--chart-i,0)*calc(90ms*var(--kf-speed,1))*var(--kf-flourish,1)),0ms]`,
  "motion-reduce:transition-none",
)

export const areaMotion = cn(
  "[d:var(--chart-path)]",
  "[clip-path:inset(-50%_-4%_-50%_-4%)] starting:[clip-path:inset(-50%_104%_-50%_-4%)]",
  "data-hidden:opacity-0",
  `[transition:d_calc(720ms*var(--kf-speed,1))_var(--ease-spring),clip-path_calc(1100ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house),opacity_calc(420ms*var(--kf-speed,1))_var(--ease-house)]`,
  `[transition-delay:0ms,calc(var(--chart-i,0)*calc(90ms*var(--kf-speed,1))*var(--kf-flourish,1)),0ms]`,
  "motion-reduce:transition-none",
)

export const sliceMotion = cn(
  "fill-none origin-center [transform-box:view-box] -rotate-90",
  "[stroke-dasharray:var(--chart-len)_100] [stroke-dashoffset:var(--chart-offset)] [stroke-width:var(--chart-ring)]",
  "starting:[stroke-dasharray:calc(var(--chart-len)*(1-var(--kf-flourish,1)))_100] starting:[stroke-dashoffset:calc(var(--chart-offset)*(1-var(--kf-flourish,1)))]",
  "group-data-active/chart:opacity-40 data-active:opacity-100!",
  `[transition:stroke-dasharray_calc(900ms*var(--kf-speed,1))_var(--ease-spring),stroke-dashoffset_calc(900ms*var(--kf-speed,1))_var(--ease-spring),opacity_calc(260ms*var(--kf-speed,1))_var(--ease-house)]`,
  `[transition-delay:calc(min(var(--chart-i,0),10)*calc(40ms*var(--kf-speed,1))*var(--kf-flourish,1)),calc(min(var(--chart-i,0),10)*calc(40ms*var(--kf-speed,1))*var(--kf-flourish,1)),0ms]`,
  "motion-reduce:transition-none",
)

export const dotMotion = cn(
  "absolute left-[calc(var(--chart-x)*1%)] top-[calc(var(--chart-y)*1%)] size-[var(--chart-dot,8px)] -translate-1/2",
  "scale-[calc(1-var(--kf-flourish,1))] opacity-0 data-shown:scale-100 data-shown:opacity-100 starting:scale-[calc(1-var(--kf-flourish,1))] starting:opacity-0",
  "data-hidden:scale-[calc(1-var(--kf-flourish,1))]! data-hidden:opacity-0!",
  `[transition:left_calc(720ms*var(--kf-speed,1))_var(--ease-spring),top_calc(720ms*var(--kf-speed,1))_var(--ease-spring),scale_calc(360ms*var(--kf-speed,1))_var(--ease-pop),opacity_calc(200ms*var(--kf-speed,1))_var(--ease-house)]`,
  `[transition-delay:0ms,0ms,calc(var(--chart-i,0)*calc(60ms*var(--kf-speed,1))*var(--kf-flourish,1)),calc(var(--chart-i,0)*calc(60ms*var(--kf-speed,1))*var(--kf-flourish,1))]`,
  "motion-reduce:transition-none",
)

export const onRing =
  "group-data-[type=pie]/chart:left-[calc(50%+(var(--chart-x)-50)*1cqmin)] group-data-[type=pie]/chart:top-[calc(50%+(var(--chart-y)-50)*1cqmin)] group-data-[type=donut]/chart:left-[calc(50%+(var(--chart-x)-50)*1cqmin)] group-data-[type=donut]/chart:top-[calc(50%+(var(--chart-y)-50)*1cqmin)]"

export const rootLayout = cn(
  "group/chart relative grid min-w-0 grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto_auto]",
  "[grid-template-areas:'top_top'_'y_plot'_'._x'_'bottom_bottom']",
)

export const gridLineMotion = cn(
    "absolute inset-x-0 top-[calc(var(--chart-pos)*1%)] h-0",
    "group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:inset-x-auto group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:inset-y-0 group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:top-0 group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:left-[calc(var(--chart-pos)*1%)] group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:h-auto group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:w-0",
    glide,
    "starting:opacity-0",
  )

export const tickMotion = cn(
    "relative [grid-area:1/1] whitespace-nowrap",
    "data-[axis=x]:justify-self-start data-[axis=x]:left-[calc(var(--chart-pos)*1%)] data-[axis=x]:[translate:-50%_0]",
    "data-[axis=y]:self-start data-[axis=y]:top-[calc(var(--chart-pos)*1%)] data-[axis=y]:[translate:0_-50%]",
    "data-hidden:opacity-0",
    glide,
    "starting:opacity-0",
  )

export const cursorMotion = cn(
    "pointer-events-none absolute opacity-0 data-open:opacity-100",
    "inset-y-0 left-[calc(var(--chart-x)*1%)] w-[calc(var(--chart-w)*1%)]",
    "group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:inset-x-0 group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:inset-y-auto group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:top-[calc(var(--chart-x)*1%)] group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:h-[calc(var(--chart-w)*1%)] group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:w-auto",
    "group-data-[type=line]/chart:left-[calc(var(--chart-c)*1%)] group-data-[type=line]/chart:w-px group-data-[type=area]/chart:left-[calc(var(--chart-c)*1%)] group-data-[type=area]/chart:w-px",
    `[transition:left_calc(380ms*var(--kf-speed,1))_var(--ease-spring),top_calc(380ms*var(--kf-speed,1))_var(--ease-spring),width_calc(380ms*var(--kf-speed,1))_var(--ease-spring),height_calc(380ms*var(--kf-speed,1))_var(--ease-spring),opacity_calc(200ms*var(--kf-speed,1))_var(--ease-house)]`,
    "motion-reduce:transition-none",
  )

export const markerMotion = cn(
    "absolute left-[calc(var(--chart-x)*1%)] top-[calc(var(--chart-y)*1%)] size-[calc(var(--chart-dot,8px)+3px)] -translate-1/2 scale-[calc(0.95-0.55*var(--kf-flourish,1))] opacity-0",
    "data-open:scale-100 data-open:opacity-100",
    `[transition:left_calc(380ms*var(--kf-speed,1))_var(--ease-spring),top_calc(380ms*var(--kf-speed,1))_var(--ease-spring),scale_calc(320ms*var(--kf-speed,1))_var(--ease-pop),opacity_calc(180ms*var(--kf-speed,1))_var(--ease-house)]`,
    "motion-reduce:transition-none",
  )

export const pointMotion = cn(
    "absolute inset-y-0 left-[calc(var(--chart-x)*1%)] w-[calc(var(--chart-w)*1%)] outline-none",
    "group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:inset-x-0 group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:inset-y-auto group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:top-[calc(var(--chart-x)*1%)] group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:h-[calc(var(--chart-w)*1%)] group-data-[orientation=horizontal]/chart:group-data-[type=bar]/chart:w-auto",
    "group-data-[type=pie]/chart:inset-auto group-data-[type=pie]/chart:size-7 group-data-[type=pie]/chart:-translate-1/2 group-data-[type=donut]/chart:inset-auto group-data-[type=donut]/chart:size-7 group-data-[type=donut]/chart:-translate-1/2",
    onRing,
  )

export const tooltipMotion = cn(
    "pointer-events-none absolute z-10 w-max",
    "left-[calc(var(--chart-x)*1%)] top-[calc(var(--chart-y)*1%)]",
    onRing,
    "[translate:14px_calc(var(--chart-y)*-1%)] origin-left data-[side=left]:[translate:calc(-100%-14px)_calc(var(--chart-y)*-1%)] data-[side=left]:origin-right",
    "scale-[calc(0.95-0.09*var(--kf-flourish,1))] opacity-0 blur-[calc(5px*var(--kf-flourish,1))] data-open:scale-100 data-open:opacity-100 data-open:blur-none",
    `[transition:left_calc(420ms*var(--kf-speed,1))_var(--ease-spring),top_calc(420ms*var(--kf-speed,1))_var(--ease-spring),translate_calc(420ms*var(--kf-speed,1))_var(--ease-spring),scale_calc(160ms*var(--kf-speed,1))_var(--ease-house),opacity_calc(160ms*var(--kf-speed,1))_var(--ease-house),filter_calc(160ms*var(--kf-speed,1))_var(--ease-house)]`,
    `data-open:[transition:left_calc(420ms*var(--kf-speed,1))_var(--ease-spring),top_calc(420ms*var(--kf-speed,1))_var(--ease-spring),translate_calc(420ms*var(--kf-speed,1))_var(--ease-spring),scale_calc(320ms*var(--kf-speed,1))_var(--ease-pop),opacity_calc(220ms*var(--kf-speed,1))_var(--ease-house),filter_calc(260ms*var(--kf-speed,1))_var(--ease-house)]`,
    "motion-reduce:transition-none",
  )

export const legendItemMotion = cn(
    `inline-flex items-center transition-[scale,opacity] duration-[calc(240ms*var(--kf-speed,1))] ease-pop active:scale-[calc(1-0.04*var(--kf-flourish,1))] motion-reduce:transition-none`,
    `[&>[data-indicator]]:transition-[scale,background-color,box-shadow] [&>[data-indicator]]:duration-[calc(320ms*var(--kf-speed,1))] [&>[data-indicator]]:ease-pop`,
    "data-hidden:[&>[data-indicator]]:scale-[0.7]",
  )
