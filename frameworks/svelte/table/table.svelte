<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import { TableRoot } from "./parts"

  export type TableProps = PartProps<ComponentProps<typeof TableRoot>> & SpeedProps
</script>

<script lang="ts">
  import { MotionSpeed } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import "./table.css"

  import { TableContainer, containerMotion, tableClass } from "./parts"

  let { class: className, speed, children: content, render: renderTable, ...rest }: TableProps = $props()
</script>

<MotionSpeed {speed}>
  <TableRoot {...rest} class={cn(tableClass, className)}>
    {#snippet render({ props, state, children })}
      <TableContainer class={containerMotion}>
        {#if renderTable}
          {@render renderTable({ props, state, children })}
        {:else}
          <table {...props}>{@render children?.(state)}</table>
        {/if}
      </TableContainer>
    {/snippet}
    {#snippet children(state)}
      {@render content?.(state)}
    {/snippet}
  </TableRoot>
</MotionSpeed>
