<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type ChartCenterProps = PartProps<ComponentProps<typeof parts.Center>>
</script>

<script lang="ts">
  /* The donut's hole: one big number over a small label. */
  import { cn } from "$lib/utils"
  import Roll from "./roll.svelte"
  let { class: className, children: content, ...rest }: ChartCenterProps = $props()
  const base = cn(
    "gap-0.5 [&>[data-roll]]:text-[clamp(16px,9cqmin,26px)] [&>[data-roll]]:font-semibold [&>[data-roll]]:tracking-tight [&>span:last-child]:text-[11px] [&>span:last-child]:text-muted-foreground",
  )
</script>

<parts.Center {...rest} class={cn("pointer-events-none absolute inset-0 grid place-content-center justify-items-center text-center", base, className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}
      <Roll text={state.text} />
      {#key state.label}<span class="animate-[kf-chart-rise_calc(360ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_backwards] motion-reduce:animate-none">{state.label ?? "Total"}</span>{/key}
    {/if}
  {/snippet}
</parts.Center>
