<script module lang="ts">
  import type { ComponentProps, Snippet } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { bulkBarMotion, parts, useDataTable } from "./parts"
  import type { DataTableBulkLabels } from "./types"

  type OwnProps = { class?: string; actions?: Snippet<[string[]]>; labels?: DataTableBulkLabels
  }

  export type DataTableBulkBarProps = Omit<PartProps<ComponentProps<typeof parts.BulkBar>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Rises from the bottom centre while rows are selected: clear (or Escape), "N selected", then your actions
     (`actions(selected)` or the default slot `#default="{ selected }"`). Place it right after DataTableContent:
     it opens a room of its own there while rows are selected. Inert while closed. */
  import { Roll } from "$lib/components/keyframery/badge"
  import { Toolbar, ToolbarButton, ToolbarSeparator } from "$lib/components/keyframery/toolbar"
  import { cn } from "$lib/utils"
  import Icon from "./icon.svelte"
  let { children: content, class: className, actions, labels, ...rest }: DataTableBulkBarProps = $props()
  const api = useDataTable()
  /* While it sinks away the count keeps its last number instead of rolling to 0. */
  let last = { count: 0, selected: [] as string[] }
  const keep = (state: { count: number; selected: string[] }) => {
    if (state.count) last = { count: state.count, selected: state.selected }
    return last
  }
</script>

<parts.BulkBar {...rest} class={cn(bulkBarMotion, className)}>
  {#snippet children(state)}
    <div inert={!state.open}>
      <Toolbar
        aria-label={labels?.toolbar ?? "Selected rows"}
        data-data-table-bulk=""
        class="gap-1 rounded-[14px] bg-[var(--data-table-bar,var(--popover))] p-1.5 whitespace-nowrap"
      >
        <ToolbarButton
          aria-label={labels?.clear ?? "Clear selection (Escape)"}
          data-data-table-bulk-clear=""
          onclick={(event: MouseEvent) => api.clearSelection(event)}
        >
          <Icon name="X" />
        </ToolbarButton>
        <span class="px-1.5 text-[13px] font-medium text-foreground tabular-nums" aria-live="off">
          {#if labels?.selected}
            <bdi>{labels.selected(keep(state).count)}</bdi>
          {:else}
            <Roll text={String(keep(state).count)} /> selected
          {/if}
        </span>
        {#if content || actions}
          <ToolbarSeparator />
        {/if}
        {#if content || actions}
          {#if content}{@render content(state)}{:else}{@render actions?.(keep(state).selected)}{/if}
        {/if}
      </Toolbar>
    </div>
  {/snippet}
</parts.BulkBar>
