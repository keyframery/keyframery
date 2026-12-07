<script lang="ts">
  import { Settings2 } from "@lucide/svelte"
  import { DataTableReset, DataTableSearch, useDataTable } from "$lib/components/keyframery/data-table"
  import { parts } from "$lib/components/keyframery/data-table/parts"
  import { Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuGroupLabel, MenuItemIndicator, MenuTrigger } from "$lib/components/keyframery/menu"

  import type { Snippet } from "svelte"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import TableFilters from "./table-filters.svelte"
  import { tableSearchLabels } from "./table-labels"

  let { searchPlaceholder, children, showView = true }: { searchPlaceholder?: string; children?: Snippet; showView?: boolean } = $props()
  const api = useDataTable()
  const t = useT()
</script>

<parts.Toolbar class="flex flex-wrap items-center gap-2 [--filter-height:var(--data-table-control,2rem)]">
  <DataTableSearch placeholder={searchPlaceholder ?? t("Search…")} labels={tableSearchLabels(t, t.language)} />
  <TableFilters />
  <DataTableReset>{t("Reset")}</DataTableReset>
  <div class="ms-auto flex items-center gap-2">
    {@render children?.()}
    {#if showView}<parts.View>
      {#snippet children(state)}
        <Menu>
          <MenuTrigger data-data-table-view="" class="h-[var(--data-table-control,2rem)] @max-[30rem]/data-table:px-2">
            <Settings2 {...icon} />
            <span class="@max-[30rem]/data-table:sr-only">{t("View")}</span>
          </MenuTrigger>
          <MenuContent align="end" class="w-48">
            <MenuGroup>
              <MenuGroupLabel>{t("Toggle columns")}</MenuGroupLabel>
              {#each state.columns as column (column.id)}
                <MenuCheckboxItem value={column.id} checked={column.visible} onCheckedChange={(checked, details) => {
                  if (checked) api.showColumn(column.id, details.event)
                  else api.hideColumn(column.id, details.event)
                }}>
                  {column.label}<MenuItemIndicator />
                </MenuCheckboxItem>
              {/each}
            </MenuGroup>
          </MenuContent>
        </Menu>
      {/snippet}
    </parts.View>{/if}
  </div>
</parts.Toolbar>
