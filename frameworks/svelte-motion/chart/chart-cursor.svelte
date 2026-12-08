<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts, cursorMotion } from "./parts"

  export type ChartCursorProps = PartProps<ComponentProps<typeof parts.Cursor>>
</script>

<script lang="ts">
  /* A faint band behind a bar group; a hairline on a line. */
  import { cn } from "$lib/utils"
  let { class: className, ...rest }: ChartCursorProps = $props()
  const base = cn(
    "rounded-[calc(var(--chart-radius,max(0px,calc(var(--radius,0.625rem)-6px)))+3px)] bg-[color-mix(in_oklch,var(--chart-cursor,var(--foreground))_5%,transparent)]",
    "group-data-[type=line]/chart:rounded-none group-data-[type=line]/chart:bg-[color-mix(in_oklch,var(--chart-cursor,var(--foreground))_22%,transparent)]",
    "group-data-[type=area]/chart:rounded-none group-data-[type=area]/chart:bg-[color-mix(in_oklch,var(--chart-cursor,var(--foreground))_22%,transparent)]",
  )
</script>

<parts.Cursor {...rest} class={cn(cursorMotion, base, className)} />
