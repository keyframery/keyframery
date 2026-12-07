import type { DataTableFilters, DataTableSort } from "$lib/components/keyframery/core/data-table-core"
import type { DataTableColumnDef } from "$lib/components/keyframery/data-table"

import { useRouter } from "./router.svelte"

const pageSizes = [10, 20, 50]
const sortKey = (sort: DataTableSort) => sort ? `${sort.direction === "descending" ? "-" : ""}${sort.id}` : "none"

/** Keep CRM table controls in the address so the view survives a reload and can be shared. */
export function useTableQuery<Row>(columns: () => DataTableColumnDef<Row>[], { filterKeys, defaultSort }: {
  filterKeys: readonly string[]
  defaultSort: NonNullable<DataTableSort>
}) {
  const router = useRouter()
  const defaultKey = sortKey(defaultSort)
  const list = (key: string) => router.query.get(key)?.split(",").filter(Boolean) ?? []
  let search = $derived(router.query.get("q") ?? "")
  let filters: DataTableFilters = $derived(Object.fromEntries(filterKeys.map((key) => [key, list(key)])))
  let sort = $derived.by<DataTableSort>(() => {
    const value = router.query.get("sort") ?? defaultKey
    if (value === "none") return null
    const id = value.replace(/^-/, "")
    if (!columns().some((column) => column.id === id && column.sortable !== false)) return defaultSort
    return { id, direction: value.startsWith("-") ? "descending" : "ascending" }
  })
  let hiddenColumns = $derived(list("columns").filter((id) => columns().some((column) => column.hideable !== false && column.id === id)))
  let selected = $derived(list("selected"))
  let pageSize = $derived(pageSizes.find((size) => size === Number(router.query.get("perPage"))) ?? pageSizes[0])
  let page = $derived.by(() => {
    const value = Number(router.query.get("page"))
    return Number.isSafeInteger(value) && value > 1 ? value : 1
  })

  return {
    get search() { return search },
    get filters() { return filters },
    get sort() { return sort },
    get selected() { return selected },
    setSelected: (ids: string[]) => router.setQuery({ selected: ids.join(",") }),
    table: {
      get search() { return search },
      onSearchChange: (next: string) => router.setQuery({ q: next, page: null, selected: null }),
      get filters() { return filters },
      onFiltersChange: (next: DataTableFilters) => router.setQuery({
        ...Object.fromEntries(filterKeys.map((key) => [key, next[key]?.join(",") ?? null])),
        page: null,
        selected: null,
      }),
      get sort() { return sort },
      onSortChange: (next: DataTableSort) => {
        const value = sortKey(next)
        router.setQuery({ sort: value === defaultKey ? null : value, page: null })
      },
      get hiddenColumns() { return hiddenColumns },
      onHiddenColumnsChange: (next: string[]) => router.setQuery({ columns: next.join(",") }),
      get page() { return page },
      onPageChange: (next: number, details: { reason: string }) => {
        if (details.reason === "filter-change" || details.reason === "page-size-change") return
        router.setQuery({ page: next > 1 ? String(next) : null })
      },
      get pageSize() { return pageSize },
      pageSizes,
      onPageSizeChange: (next: number) => router.setQuery({ perPage: next !== pageSizes[0] ? String(next) : null, page: null, selected: null }),
    },
  }
}
