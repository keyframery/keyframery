import { omit, type ComponentProps } from "solid-js"
export * from "./lib/parts/empty"

/* Theming variables (set on a part or ancestor; absent values preserve the theme):
   --empty-face: Icon surface; default: bg-background.
   --empty-ink: Icon and links; default: text-foreground.
   --empty-muted: Description colour; default: text-muted-foreground.
   --empty-radius: Icon corners; default: rounded-[13px].
   --empty-font: Title size; default: text-[15px].
   --empty-gap: Section gap; default: gap-5.
   --empty-padding: Empty-state padding; default: p-8.
   --empty-media-size: Icon tile size; default: size-12.
*/

/* Styled empty state: the animated primitive plus the Keyframery look. Centred and balanced; the
   icon media is a raised key with the icon drawn in it; the title is the house title size. */

import {
  Empty as EmptyPrimitive,
  EmptyContent as EmptyContentPrimitive,
  EmptyDescription as EmptyDescriptionPrimitive,
  EmptyHeader as EmptyHeaderPrimitive,
  EmptyMedia as EmptyMediaPrimitive,
  EmptyTitle as EmptyTitlePrimitive,
} from "./lib/parts/empty"
import { Speed, type SpeedProps } from "./lib/speed"
import { cn } from "./lib/utils"

/* `class` may be a string or a function of the part's state: keep both working. */
function withClass<C>(theirs: C, ...base: string[]): C {
  return (typeof theirs === "function"
    ? (state: unknown) => cn(...base, (theirs as (state: unknown) => string | undefined)(state))
    : cn(...base, theirs as string | undefined)) as C
}

function Empty(input: ComponentProps<typeof EmptyPrimitive> & SpeedProps) {
  const props = omit(input, "speed", "class")
  return (
    <Speed speed={input.speed}>
      <EmptyPrimitive
        class={withClass(input.class, "flex min-w-0 flex-1 flex-col items-center justify-center gap-[var(--empty-gap,1.25rem)] rounded-[16px] p-[var(--empty-padding,2rem)] text-center text-balance")}
        {...props}
      />
    </Speed>
  )
}

function EmptyHeader(input: ComponentProps<typeof EmptyHeaderPrimitive>) {
  const props = omit(input, "class")
  return <EmptyHeaderPrimitive class={withClass(input.class, "flex max-w-[320px] flex-col items-center gap-1.5")} {...props} />
}

function EmptyMedia(input: ComponentProps<typeof EmptyMediaPrimitive>) {
  const props = omit(input, "class", "variant")
  return (
    <EmptyMediaPrimitive
      variant={(input.variant ?? "default")}
      class={withClass(input.class, "mb-2.5 flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0",
        "data-[variant=icon]:size-[var(--empty-media-size,3rem)] data-[variant=icon]:rounded-[var(--empty-radius,13px)] data-[variant=icon]:bg-[var(--empty-face,var(--background))] data-[variant=icon]:text-[color:var(--empty-ink,var(--foreground))] data-[variant=icon]:[&_svg:not([class*='size-'])]:size-[22px]",
        "data-[variant=icon]:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_1px_rgb(0_0_0/0.05),0_3px_6px_-2px_rgb(0_0_0/0.1)]",
        "dark:data-[variant=icon]:bg-[var(--empty-face,var(--accent))] dark:data-[variant=icon]:shadow-[0_0_0_1px_rgb(255_255_255/0.07),inset_0_1px_0_rgb(255_255_255/0.08),0_2px_6px_-1px_rgb(0_0_0/0.6)]")}
      {...props}
    />
  )
}

function EmptyTitle(input: ComponentProps<typeof EmptyTitlePrimitive>) {
  const props = omit(input, "class")
  return <EmptyTitlePrimitive class={withClass(input.class, "text-[length:var(--empty-font,15px)] leading-tight font-semibold tracking-tight")} {...props} />
}

function EmptyDescription(input: ComponentProps<typeof EmptyDescriptionPrimitive>) {
  const props = omit(input, "class")
  return (
    <EmptyDescriptionPrimitive
      class={withClass(input.class, "text-[13px] leading-[1.55] text-[color:var(--empty-muted,var(--muted-foreground))] [&>a]:font-medium [&>a]:text-[color:var(--empty-ink,var(--foreground))] [&>a]:underline [&>a]:underline-offset-4")}
      {...props}
    />
  )
}

function EmptyContent(input: ComponentProps<typeof EmptyContentPrimitive>) {
  const props = omit(input, "class")
  return (
    <EmptyContentPrimitive
      class={withClass(input.class, "flex w-full max-w-[320px] min-w-0 flex-wrap items-center justify-center gap-2 text-[13px]")}
      {...props}
    />
  )
}

export { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle }
