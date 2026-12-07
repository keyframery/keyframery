<script lang="ts">
  import { Settings2 } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { DataTableReset, DataTableSearch, useDataTable } from "$lib/components/keyframery/data-table"
  import TableFilters from "./table-filters.svelte"
  import { tableSearchLabels } from "./table-labels"
  import { parts } from "$lib/components/keyframery/data-table/parts"
  import { Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuGroupLabel, MenuItemIndicator, MenuTrigger } from "$lib/components/keyframery/menu"
  import { Pagination, PaginationEllipsis, PaginationFirst, PaginationItem, PaginationLast, PaginationLink, PaginationList, PaginationNext, PaginationPrevious } from "$lib/components/keyframery/pagination"
  import { Select, SelectContent, SelectItems, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"

  import { count, fill } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon } from "./kit"
  import { useTaskText } from "./tasks-strings"

  let { toolbar, mine, toggleMine }: { toolbar?: boolean; mine?: boolean; toggleMine?: () => void } = $props()
  const api = useDataTable()
  const t = useT()
  const language = useLanguage()
  const taskText = useTaskText()
  const number = (value: number) => count(value, language())
</script>

{#if toolbar}
  <parts.Toolbar class="flex flex-wrap items-center gap-2 [--filter-height:var(--data-table-control,2rem)]">
    <DataTableSearch placeholder={taskText("Search tasks")} labels={tableSearchLabels(t, t.language)} />
    <TableFilters />
    <DataTableReset>{t("Reset")}</DataTableReset>
    <div class="ms-auto flex items-center gap-2">
      <Button size="sm" variant={mine ? "default" : "ghost"} aria-pressed={mine} onclick={toggleMine}>{taskText("Assigned to me")}</Button>
      <parts.View>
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
      </parts.View>
    </div>
  </parts.Toolbar>
{:else}
  <parts.Footer class="flex flex-wrap items-center gap-x-6 gap-y-3 px-1 text-[13px] text-muted-foreground tabular-nums">
    {#snippet children(state)}
      {@const sizes = state.pageSizes.map((size) => ({ value: String(size), label: number(size) }))}
      <div class="me-auto @max-[40rem]/data-table:hidden">
        <bdi>{fill(t("{total} {records}"), { total: number(state.total), records: t(state.total === 1 ? "row" : "rows") })}</bdi>
      </div>
      <div class="flex items-center gap-2 @max-[30rem]/data-table:hidden">
        <span class="font-medium text-foreground">{t("Rows per page")}</span>
        <Select value={String(state.pageSize)} items={sizes} onValueChange={(value, details) => { if (value) api.setPageSize(Number(value), details.event) }}>
          <SelectTrigger aria-label={t("Rows per page")} data-data-table-page-size="" class="h-8 w-[4.5rem] [--select-height:2rem]"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItems items={sizes} /></SelectContent>
        </Select>
      </div>
      <div class="font-medium text-foreground @max-[40rem]/data-table:me-auto">
        <bdi>{fill(t("Page {page} of {total}"), { page: number(state.page), total: number(state.pageCount) })}</bdi>
      </div>
      <Pagination aria-label={t("Pages")} total={state.total} pageSize={state.pageSize} page={state.page}
        onPageChange={(page, details) => api.setPage(page, details.event)}>
        <PaginationList class="@max-[30rem]/data-table:before:opacity-0! rtl:[&_svg]:-scale-x-100">
          {#snippet children(list)}
            <PaginationItem class="@max-[40rem]/data-table:hidden"><PaginationFirst aria-label={t("First page")} /></PaginationItem>
            <PaginationItem><PaginationPrevious aria-label={t("Previous page")} data-data-table-previous="" /></PaginationItem>
            {#each list.items as item, index (index)}
              <PaginationItem class="@max-[30rem]/data-table:hidden">
                {#if typeof item === "number"}
                  <PaginationLink page={item} aria-label={fill(t("Page {page}"), { page: number(item) })}>{number(item)}</PaginationLink>
                {:else}
                  <PaginationEllipsis />
                {/if}
              </PaginationItem>
            {/each}
            <PaginationItem><PaginationNext aria-label={t("Next page")} data-data-table-next="" /></PaginationItem>
            <PaginationItem class="@max-[40rem]/data-table:hidden"><PaginationLast aria-label={t("Last page")} /></PaginationItem>
          {/snippet}
        </PaginationList>
      </Pagination>
    {/snippet}
  </parts.Footer>
{/if}
