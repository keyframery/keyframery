import { omit, type ComponentProps } from "solid-js"
export * from "./lib/parts/breadcrumb"

/* Theming variables (set on a part or ancestor; absent values preserve the theme):
   --breadcrumb-ink: Link colour; default: text-muted-foreground.
   --breadcrumb-current: Current page; default: text-foreground.
   --breadcrumb-separator: Separator colour; default: text-muted-foreground/60.
   --breadcrumb-font: Label size; default: text-[13px].
   --breadcrumb-gap: Trail gap; default: gap-1.
   --breadcrumb-item-gap: Icon gap; default: gap-1.5.
   --breadcrumb-icon-size: Icon size; default: size-3.5.
   --breadcrumb-radius: Link corners; default: rounded-[4px].
*/

/* Styled breadcrumb: the animated primitive plus the Keyframery look. Quiet links in the muted colour,
   the current page in the foreground, small chevrons between them. */

import {
  Breadcrumb as BreadcrumbPrimitive,
  BreadcrumbEllipsis as BreadcrumbEllipsisPrimitive,
  BreadcrumbItem as BreadcrumbItemPrimitive,
  BreadcrumbLink as BreadcrumbLinkPrimitive,
  BreadcrumbList as BreadcrumbListPrimitive,
  BreadcrumbPage as BreadcrumbPagePrimitive,
  BreadcrumbSeparator as BreadcrumbSeparatorPrimitive,
} from "./lib/parts/breadcrumb"
import { Speed, type SpeedProps } from "./lib/speed"
import { cn, withClass } from "./lib/utils"

/* UI SDK accepts a class name or a function of state; keep both working. */

function Breadcrumb(input: ComponentProps<typeof BreadcrumbPrimitive> & SpeedProps) {
  const props = omit(input, "speed")
  return (
    <Speed speed={input.speed}>
      <BreadcrumbPrimitive {...props} />
    </Speed>
  )
}

function BreadcrumbList(input: ComponentProps<typeof BreadcrumbListPrimitive>) {
  const props = omit(input, "class")
  return (
    <BreadcrumbListPrimitive
      class={withClass("flex min-w-0 flex-wrap items-center gap-[var(--breadcrumb-gap,0.25rem)] text-[length:var(--breadcrumb-font,13px)] leading-5 break-words text-[color:var(--breadcrumb-ink,var(--muted-foreground))]", input.class)}
      {...props}
    />
  )
}

function BreadcrumbItem(input: ComponentProps<typeof BreadcrumbItemPrimitive>) {
  const props = omit(input, "class")
  return <BreadcrumbItemPrimitive class={withClass("inline-flex min-w-0 items-center gap-[var(--breadcrumb-item-gap,0.375rem)]", input.class)} {...props} />
}

function BreadcrumbLink(input: ComponentProps<typeof BreadcrumbLinkPrimitive>) {
  const props = omit(input, "class")
  return (
    <BreadcrumbLinkPrimitive
      class={withClass(
        cn(
          "inline-flex items-center gap-[var(--breadcrumb-item-gap,0.375rem)] rounded-[var(--breadcrumb-radius,4px)] outline-none hover:text-[color:var(--breadcrumb-current,var(--foreground))] focus-visible:text-[color:var(--breadcrumb-current,var(--foreground))] [&_svg]:size-[var(--breadcrumb-icon-size,0.875rem)] [&_svg]:shrink-0",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        ),
        input.class,
      )}
      {...props}
    />
  )
}

function BreadcrumbPage(input: ComponentProps<typeof BreadcrumbPagePrimitive>) {
  const props = omit(input, "class")
  return (
    <BreadcrumbPagePrimitive
      class={withClass("inline-flex items-center gap-[var(--breadcrumb-item-gap,0.375rem)] font-medium text-[color:var(--breadcrumb-current,var(--foreground))] [&_svg]:size-[var(--breadcrumb-icon-size,0.875rem)] [&_svg]:shrink-0", input.class)}
      {...props}
    />
  )
}

function BreadcrumbSeparator(input: ComponentProps<typeof BreadcrumbSeparatorPrimitive>) {
  const props = omit(input, "class")
  return (
    <BreadcrumbSeparatorPrimitive
      class={withClass("inline-flex text-[color:var(--breadcrumb-separator,color-mix(in_oklab,var(--muted-foreground)_60%,transparent))] [&>svg]:size-[var(--breadcrumb-icon-size,0.875rem)]", input.class)}
      {...props}
    />
  )
}

function BreadcrumbEllipsis(input: ComponentProps<typeof BreadcrumbEllipsisPrimitive>) {
  const props = omit(input, "class")
  return (
    <BreadcrumbEllipsisPrimitive
      class={withClass("flex size-6 items-center justify-center [&>svg]:size-4", input.class)}
      {...props}
    />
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
