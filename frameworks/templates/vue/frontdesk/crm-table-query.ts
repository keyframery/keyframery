import { computed, type Ref } from "vue"

import type { DataTableColumnDef, DataTableFilterValues, DataTableSort } from "@/components/keyframery/data-table"

import { useRouter } from "./router"

const pageSizes = [10, 20, 50]
const sortKey = (sort: DataTableSort) => sort ? `${sort.direction === "descending" ? "-" : ""}${sort.id}` : "none"

/** A CRM table's search, filters, sort, hidden columns, page and selection, kept in the address so a view
    survives a reload and can be shared. Spread `table` on the DataTable. Changing what is shown clears the selection. */
export function useTableQuery<Row>(columns: Ref<DataTableColumnDef<Row>[]>, { filterKeys, defaultSort }: {
  filterKeys: readonly string[]
  defaultSort: NonNullable<DataTableSort>
}) {
  const router = useRouter()
  return computed(() => {
    const query = router.query
    const list = (key: string) => query.get(key)?.split(",").filter(Boolean) ?? []
    const search = query.get("q") ?? ""
    const filters: DataTableFilterValues = Object.fromEntries(filterKeys.map((key) => [key, list(key)]))
    const defaultKey = sortKey(defaultSort)
    const sortParam = query.get("sort") ?? defaultKey
    const sortId = sortParam.replace(/^-/, "")
    let sort: DataTableSort = defaultSort
    if (sortParam === "none") sort = null
    else if (columns.value.some((column) => column.id === sortId && column.sortable !== false)) {
      sort = { id: sortId, direction: sortParam.startsWith("-") ? "descending" : "ascending" }
    }
    const hiddenColumns = list("columns").filter((id) => columns.value.some((column) => column.hideable !== false && column.id === id))
    const sizeParam = Number(query.get("perPage"))
    const pageSize = pageSizes.find((size) => size === sizeParam) ?? pageSizes[0]
    const pageParam = Number(query.get("page"))
    const page = Number.isSafeInteger(pageParam) && pageParam > 1 ? pageParam : 1

    return {
      search,
      filters,
      sort,
      selected: list("selected"),
      setSelected: (ids: string[]) => router.setQuery({ selected: ids.join(",") }),
      table: {
        search,
        onSearchChange: (next: string) => router.setQuery({ q: next, page: null, selected: null }),
        filters,
        onFiltersChange: (next: DataTableFilterValues) => router.setQuery({
          ...Object.fromEntries(filterKeys.map((key) => [key, next[key]?.join(",") ?? null])),
          page: null,
          selected: null,
        }),
        sort,
        onSortChange: (next: DataTableSort) => {
          const value = sortKey(next)
          router.setQuery({ sort: value === defaultKey ? null : value, page: null })
        },
        hiddenColumns,
        onHiddenColumnsChange: (next: string[]) => router.setQuery({ columns: next.join(",") }),
        page,
        onPageChange: (next: number, details: { reason: string }) => {
          // The search, filter or page size callback has already reset the page.
          if (details.reason === "filter-change" || details.reason === "page-size-change") return
          router.setQuery({ page: next > 1 ? String(next) : null })
        },
        pageSize,
        pageSizes,
        onPageSizeChange: (next: number) => router.setQuery({ perPage: next !== pageSizes[0] ? String(next) : null, page: null, selected: null }),
      },
    }
  })
}
