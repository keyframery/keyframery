<script module lang="ts">
  import type { SvelteHTMLElements } from "svelte/elements"
  import type { PartProps } from "$lib/keyframery"

  export type PaginationRollProps = Omit<PartProps<SvelteHTMLElements["span"]>, "children"> & { value: number }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, value, ...rest }: PaginationRollProps = $props()
  const digits = $derived(String(Math.max(0, Math.round(value))).split(""))
  const numerals = Array.from({ length: 10 }, (_, digit) => digit)
</script>

<span data-slot="pagination-roll" {...rest} class={cn("relative inline-flex tabular-nums", className)}>
  <span class="sr-only">{value}</span>
  <span aria-hidden="true" class="inline-flex h-[1lh] overflow-hidden">
    {#each digits as digit, index (digits.length - index)}
      <span style:--d={Number(digit)} class="flex flex-col transition-[translate] duration-[calc(500ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring [translate:0_calc(var(--d)*-1lh)] motion-reduce:transition-none!">
        {#each numerals as numeral (numeral)}
          <span class="h-[1lh]">{numeral}</span>
        {/each}
      </span>
    {/each}
  </span>
</span>
