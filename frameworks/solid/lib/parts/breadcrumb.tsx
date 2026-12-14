import { omit, createSignal, onSettled, type ComponentProps } from "solid-js"
/* Animated breadcrumb, on UI SDK's core. UI SDK ships no breadcrumb, so the behaviour is defined in
   `../../../../src/components/core/breadcrumb` with `definePrimitive` and rendered here. This file adds motion only.
   Colours, radii, shadows and spacing stay yours.

   - Cascade: on first render the crumbs and separators arrive one after another from the left.
   - Direction: a crumb added later (you went one level deeper) slides in from the right with a blur,
     right away.
   - Draw: each separator's chevron draws itself as it arrives.
   - A link's underline grows from its start on hover or keyboard focus.
   The cascade, the slide-in and the chevron draw scale with --kf-flourish: at 0 the crumbs are simply
   there. The hover underline and colour changes are feedback and always run. */

import { createParts } from "@ui-sdk/solid/primitive"

import { breadcrumb } from "../../../../src/components/core/breadcrumb"
import { cn, withClass } from "../utils"

/* UI SDK accepts a class name or a function of state; keep both working. */

const {
  Root: BreadcrumbRoot,
  List: BreadcrumbListPart,
  Item: BreadcrumbItemPart,
  Link: BreadcrumbLinkPart,
  Page: BreadcrumbPagePart,
  Separator: BreadcrumbSeparatorPart,
  Ellipsis: BreadcrumbEllipsisPart,
} = createParts(breadcrumb, {
  root: "nav",
  list: "ol",
  item: "li",
  link: "a",
  page: "span",
  separator: "li",
  ellipsis: "span",
})

function Breadcrumb(input: ComponentProps<typeof BreadcrumbRoot>) {
  const props = omit(input, "aria-label")
  return <BreadcrumbRoot aria-label={(input["aria-label"] ?? "Breadcrumb")} {...props} />
}

/* Holds the cascade's delays until the first crumbs are in; after that a new crumb arrives at once. */
function BreadcrumbList(input: ComponentProps<typeof BreadcrumbListPart>) {
  const props = omit(input, "class")
  let ref: HTMLOListElement | undefined
  const [settled, setSettled] = createSignal(false)
  onSettled(() => {
    const el = ref
    const style = el ? getComputedStyle(el) : null
    const speed = (style && parseFloat(style.getPropertyValue("--kf-speed"))) || 1
    const f = style ? parseFloat(style.getPropertyValue("--kf-flourish")) : NaN
    const flourish = Number.isFinite(f) ? f : 1
    const timer = setTimeout(() => setSettled(true), 700 * speed * flourish)
    return () => clearTimeout(timer)
  })
  return (
    <BreadcrumbListPart
      ref={(el) => { ref = el }}
      data-settled={settled() ? "true" : undefined}
      class={withClass("group/breadcrumb", input.class)}
      {...props}
    />
  )
}

/* Arrives from the side, out of a blur. Only these three properties transition, so the delay never
   slows anything else. */
const arrive = cn(
  "transition-[opacity,translate,filter] duration-[calc(460ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring",
  "starting:opacity-0 starting:translate-x-4 starting:blur-[4px] rtl:starting:-translate-x-4",
  "[transition-delay:calc((min(sibling-index(),12)-1)*calc(36ms*var(--kf-speed,1))*var(--kf-flourish,1))] group-data-settled/breadcrumb:[transition-delay:0ms]",
  "motion-reduce:transition-none!",
)

function BreadcrumbItem(input: ComponentProps<typeof BreadcrumbItemPart>) {
  const props = omit(input, "class")
  return <BreadcrumbItemPart class={withClass(arrive, input.class)} {...props} />
}

/* The underline is the link's `background`: a 1px line sized from 0 to 100% along the text. */
function BreadcrumbLink(input: ComponentProps<typeof BreadcrumbLinkPart>) {
  const props = omit(input, "class")
  return (
    <BreadcrumbLinkPart
      class={withClass(
        cn(
          "bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat rtl:bg-right-bottom",
          "[transition:color_calc(150ms*var(--kf-speed,1))_var(--ease-house),background-size_calc(320ms*var(--kf-speed,1))_var(--ease-spring)]",
          "hover:bg-[length:100%_1px] focus-visible:bg-[length:100%_1px] data-hovered:bg-[length:100%_1px]",
          "motion-reduce:[transition:none]!",
        ),
        input.class,
      )}
      {...props}
    />
  )
}

/* When a link becomes the page (you went back up), its colour eases over. */
function BreadcrumbPage(input: ComponentProps<typeof BreadcrumbPagePart>) {
  const props = omit(input, "class")
  return (
    <BreadcrumbPagePart
      class={withClass("[transition:color_calc(200ms*var(--kf-speed,1))_var(--ease-house)] motion-reduce:[transition:none]!", input.class)}
      {...props}
    />
  )
}

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="rtl:-scale-x-100">
      <path
        d="m6.5 3.5 4.5 4.5-4.5 4.5"
        pathLength={1}
        class="[stroke-dasharray:1] [stroke-dashoffset:0] starting:[stroke-dashoffset:1] [transition:stroke-dashoffset_calc(300ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)_calc(80ms*var(--kf-speed,1)*var(--kf-flourish,1))] motion-reduce:[transition:none]!"
      />
    </svg>
  )
}

/* Draws a chevron unless you pass your own mark. */
function BreadcrumbSeparator(input: ComponentProps<typeof BreadcrumbSeparatorPart>) {
  const props = omit(input, "class", "children")
  return (
    <BreadcrumbSeparatorPart class={withClass(arrive, input.class)} {...props}>
      {input.children ?? <Chevron />}
    </BreadcrumbSeparatorPart>
  )
}

function BreadcrumbEllipsis(input: ComponentProps<typeof BreadcrumbEllipsisPart>) {
  const props = omit(input, "class", "children")
  return (
    <BreadcrumbEllipsisPart class={input.class} {...props}>
      {input.children ?? (
        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <circle cx="3.5" cy="8" r="1.15" />
          <circle cx="8" cy="8" r="1.15" />
          <circle cx="12.5" cy="8" r="1.15" />
        </svg>
      )}
    </BreadcrumbEllipsisPart>
  )
}

export {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
}
