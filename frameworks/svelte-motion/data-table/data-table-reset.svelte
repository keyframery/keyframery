<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts, resetMotion, useDataTable } from "./parts"

  type OwnProps = { class?: string
  }

  export type DataTableResetProps = Omit<PartProps<ComponentProps<typeof parts.Reset>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Clears the search and every filter. It slides in only while something is filtered (inert while hidden). */
  import { Button } from "$lib/components/keyframery/button"
  import { cn } from "$lib/utils"
  import Icon from "./icon.svelte"
  let { children: content, class: className, ...rest }: DataTableResetProps = $props()
  const api = useDataTable()
</script>

<parts.Reset {...rest} class={cn(resetMotion, className)}>
  {#snippet children(state)}
    <div inert={!state.shown}>
      <Button
        variant="ghost"
        size="sm"
        data-data-table-reset=""
        class="h-[var(--data-table-control,2rem)] bg-none shadow-none dark:bg-none dark:shadow-none"
        onclick={(event: MouseEvent) => api.resetFilters(event)}
      >
        {#if content}
          {@render content(state)}
        {:else}
          Reset
        {/if}
        <Icon name="X" />
      </Button>
    </div>
  {/snippet}
</parts.Reset>
