<script lang="ts">
  import { useDataTable } from "$lib/components/keyframery/data-table"
  import { parts } from "$lib/components/keyframery/data-table/parts"
  import { Pagination, PaginationEllipsis, PaginationFirst, PaginationItem, PaginationLast, PaginationLink, PaginationList, PaginationNext, PaginationPrevious } from "$lib/components/keyframery/pagination"
  import { Select, SelectContent, SelectItems, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"

  import { cn } from "$lib/utils"

  import { count, fill } from "./format"
  import { useLanguage, useT } from "./i18n"

  let { class: className, label }: { class?: string; label?: string } = $props()
  const api = useDataTable()
  const t = useT()
  const language = useLanguage()
  const number = (value: number) => count(value, language())
</script>

<parts.Footer class={cn("flex flex-wrap items-center gap-x-6 gap-y-3 px-1 text-[13px] text-muted-foreground tabular-nums", className)}>
  {#snippet children(state)}
    {@const sizes = state.pageSizes.map((size) => ({ value: String(size), label: number(size) }))}
    <div class="me-auto @max-[40rem]/data-table:hidden">
      <bdi>{state.selectable && state.selectedCount
        ? fill(t("{selected} of {total} selected"), { selected: number(state.selectedCount), total: number(state.total) })
        : fill(t("{total} {records}"), { total: number(state.total), records: label ?? t(state.total === 1 ? "row" : "rows") })}</bdi>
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
