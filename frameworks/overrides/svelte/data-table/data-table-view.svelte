<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts, useDataTable } from "./parts"

  type OwnProps = { class?: string; label?: string
  }

  export type DataTableViewProps = Omit<PartProps<ComponentProps<typeof parts.View>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* "View": a menu of the columns, each with a check while it shows. */
  import { Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuGroupLabel, MenuItemIndicator, MenuTrigger } from "$lib/components/keyframery/menu"
  import Icon from "./icon.svelte"
  let { class: className, label = "View", ...rest }: DataTableViewProps = $props()
  const api = useDataTable()
  const toggle = (id: string, checked: boolean, event?: Event) => (checked ? api.showColumn(id, event) : api.hideColumn(id, event))
</script>

<parts.View {...rest} class={className}>
  {#snippet children(state)}
    <Menu>
      <MenuTrigger data-data-table-view="" class="h-[var(--data-table-control,2rem)] @max-[30rem]/data-table:px-2">
        <Icon name="Settings2" />
        <span class="@max-[30rem]/data-table:sr-only">{label}</span>
      </MenuTrigger>
      <MenuContent align="end" class="w-48">
        <MenuGroup>
          <MenuGroupLabel>Toggle columns</MenuGroupLabel>
          {#each state.columns as column (column.id)}
            <MenuCheckboxItem value={column.id} checked={column.visible} onCheckedChange={(checked, details) => toggle(column.id, checked, details.event)}>
              {column.label}
              <MenuItemIndicator />
            </MenuCheckboxItem>
          {/each}
        </MenuGroup>
      </MenuContent>
    </Menu>
  {/snippet}
</parts.View>
