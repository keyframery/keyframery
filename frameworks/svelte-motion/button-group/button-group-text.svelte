<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type ButtonGroupTextProps = PartProps<ComponentProps<typeof parts.Text>>
</script>

<script lang="ts">
  /* Words or an icon that belong to the group, on a well: a unit, a currency, a label. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: ButtonGroupTextProps = $props()

  const base = "relative flex shrink-0 items-center gap-[var(--button-group-gap,0.375rem)] rounded-[var(--button-group-radius,9px)] bg-[var(--button-group-face,var(--muted))] px-[var(--button-group-inset-x,0.75rem)] text-[length:var(--button-group-font,13px)] leading-none font-medium whitespace-nowrap text-[color:var(--button-group-ink,var(--muted-foreground))] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)] [&_svg]:pointer-events-none [&_svg]:shrink-0"
</script>

<parts.Text {...rest} class={cn(base, className)} children={content} />
