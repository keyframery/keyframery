<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type ChartTableProps = PartProps<ComponentProps<typeof parts.Table>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"

  let { class: className, children: content, ...rest }: ChartTableProps = $props()
</script>

<parts.Table {...rest} class={cn("sr-only", className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}
      <thead><tr>{#each state.head as cell, i (i)}<th scope="col">{cell}</th>{/each}</tr></thead>
      <tbody>
        {#each state.rows as row (row.key)}
          <tr>{#each row.cells as cell, i (i)}{#if i === 0}<th scope="row">{cell}</th>{:else}<td>{cell}</td>{/if}{/each}</tr>
        {/each}
      </tbody>
    {/if}
  {/snippet}
</parts.Table>
