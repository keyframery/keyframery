<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type InputGroupAddonProps = PartProps<ComponentProps<typeof parts.Addon>>
</script>

<script lang="ts">
  /* Icons, text, buttons or a count beside or around the control (align: inline-start, the default, inline-end, block-start, block-end). Pressing its text or icon focuses the control. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: InputGroupAddonProps = $props()

  const base = "data-[align=inline-start]:order-first data-[align=inline-end]:order-last data-[align=block-start]:order-first data-[align=block-end]:order-last [&>svg]:[transition:color_calc(150ms*var(--kf-speed,1))_var(--ease-house)] motion-reduce:[&>svg]:[transition:none] flex shrink-0 cursor-text items-center gap-2 text-[length:var(--input-group-font,13px)] leading-none text-[color:var(--input-group-muted,var(--muted-foreground))] select-none [&>svg]:size-4 [&>svg]:shrink-0 group-data-focused/input-group:[&>svg]:text-[color:var(--input-group-ink,var(--foreground))] group-data-disabled/input-group:opacity-50 data-[align=inline-start]:ps-3 data-[align=inline-start]:has-[>button]:ps-1.5 data-[align=inline-end]:pe-3 data-[align=inline-end]:has-[>button]:pe-1.5 data-[align=block-start]:w-full data-[align=block-start]:px-[var(--input-group-inset-x,0.75rem)] data-[align=block-start]:pt-2.5 data-[align=block-end]:w-full data-[align=block-end]:px-[var(--input-group-inset-x,0.75rem)] data-[align=block-end]:pb-2.5 data-[align=block-end]:has-[>button]:pe-2 data-[align=block-end]:has-[>button]:pb-2"
</script>

<parts.Addon {...rest} class={cn(base, className)} children={content} />
