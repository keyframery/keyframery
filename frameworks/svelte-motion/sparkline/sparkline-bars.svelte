<script module lang="ts">
  import type { SvelteHTMLElements } from "svelte/elements"

  type OwnProps = { count: number }

  export type SparklineBarsProps = Omit<SvelteHTMLElements["div"] & { [attribute: `data-${string}`]: unknown }, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* The bars, for type="bar". */

  import { cn } from "$lib/utils"
  import SparklineBar from "./sparkline-bar.svelte"

  let { class: className, count, style, ...rest }: SparklineBarsProps = $props()
</script>

<div
  aria-hidden="true"
  {...rest}
  class={cn('pointer-events-none absolute inset-0', className)}
  style={`--sparkline-n: ${Math.max(1, count)};${style ?? ''}`}
>
  {#each Array.from({ length: count }, (_, index) => index) as i (i)}
    <SparklineBar value={String(i)} />
  {/each}
</div>
