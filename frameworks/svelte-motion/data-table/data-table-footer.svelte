<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts, useDataTable } from "./parts"

  type OwnProps = { class?: string; label?: string
  }

  export type DataTableFooterProps = Omit<PartProps<ComponentProps<typeof parts.Footer>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* The selection count, "Rows per page", "Page X of Y" and the pages. First and last leave on a narrow container. */
  import {
    Pagination,
    PaginationEllipsis,
    PaginationFirst,
    PaginationItem,
    PaginationLast,
    PaginationLink,
    PaginationList,
    PaginationNext,
    PaginationPrevious,
    PaginationRoll,
  } from "$lib/components/keyframery/pagination"
  import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"
  import { cn } from "$lib/utils"
  let { class: className, label = "rows", ...rest }: DataTableFooterProps = $props()
  const api = useDataTable()
  const setPageSize = (value: string | null, details: { event?: Event }) => value && api.setPageSize(Number(value), details.event)
  const setPage = (page: number, details: { event?: Event }) => api.setPage(page, details.event)
</script>

<parts.Footer {...rest} class={cn('flex flex-wrap items-center gap-x-6 gap-y-3 px-1 text-[13px] text-muted-foreground tabular-nums', className)}>
  {#snippet children(state)}
    <div class="me-auto @max-[40rem]/data-table:hidden">
      {#if state.selectable && state.selectedCount}
        <PaginationRoll value={state.selectedCount} />
         of{" "}
        {state.total}
         selected
      {:else}
        <PaginationRoll value={state.total} />
        {label}
      {/if}
    </div>
    <div class="flex items-center gap-2 @max-[30rem]/data-table:hidden">
      <span class="font-medium text-foreground">Rows per page</span>
      <Select value={String(state.pageSize)} items={state.pageSizes.map((size) => ({ value: String(size), label: String(size) }))} onValueChange={setPageSize}>
        <SelectTrigger aria-label="Rows per page" data-data-table-page-size="" class="h-8 w-[4.5rem] [--select-height:2rem]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {#each state.pageSizes as size (size)}
            <SelectItem value={String(size)}>
              <SelectItemText>{size}</SelectItemText>
              <SelectItemIndicator />
            </SelectItem>
          {/each}
        </SelectContent>
      </Select>
    </div>
    <div class="font-medium text-foreground @max-[40rem]/data-table:me-auto">
      Page{" "}
      <PaginationRoll value={state.page} />
       of{" "}
      {state.pageCount}
    </div>
    <Pagination aria-label="Pages" total={state.total} pageSize={state.pageSize} page={state.page} onPageChange={setPage}>
      <PaginationList class="@max-[30rem]/data-table:before:opacity-0!">
        {#snippet children(list)}
          <PaginationItem class="@max-[40rem]/data-table:hidden">
            <PaginationFirst aria-label="First page" />
          </PaginationItem>
          <PaginationItem>
            <PaginationPrevious aria-label="Previous page" data-data-table-previous="" />
          </PaginationItem>
          {#each list.items as item (item)}
            <PaginationItem class="@max-[30rem]/data-table:hidden">
              {#if typeof item === 'number'}
                <PaginationLink page={item} />
              {:else}
                <PaginationEllipsis />
              {/if}
            </PaginationItem>
          {/each}
          <PaginationItem>
            <PaginationNext aria-label="Next page" data-data-table-next="" />
          </PaginationItem>
          <PaginationItem class="@max-[40rem]/data-table:hidden">
            <PaginationLast aria-label="Last page" />
          </PaginationItem>
        {/snippet}
      </PaginationList>
    </Pagination>
  {/snippet}
</parts.Footer>
