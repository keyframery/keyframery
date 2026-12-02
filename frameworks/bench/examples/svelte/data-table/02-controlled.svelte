<script lang="ts">
// State in your hands
// Every piece of state is controlled or not: here the search, the filters, the sort and the page live in the page's own state, the way you would keep them in the URL.

import { DataTable, type DataTableColumnDef, type DataTableFilterValues, type DataTableSort } from "$lib/components/keyframery/data-table"

type Trip = { id: string; city: string; month: string; nights: number }

const trips: Trip[] = ["Lisbon", "Porto", "Kyoto", "Oslo", "Seville", "Dublin", "Bristol", "Berlin"].flatMap((city, i) =>
  ["Mar", "Jun", "Sep"].map((month, j) => ({ id: `${city}-${month}`, city, month, nights: 2 + ((i + j * 3) % 6) })),
)

const columns: DataTableColumnDef<Trip>[] = [
  { id: "city", header: "City", searchable: true },
  { id: "month", header: "Month", filter: { options: ["Mar", "Jun", "Sep"].map((value) => ({ value })) }, sortValue: (t) => ["Mar", "Jun", "Sep"].indexOf(t.month) },
  { id: "nights", header: "Nights", align: "end" },
]

let search = $state("")

function setSearch(next: typeof search | ((previous: typeof search) => typeof search)) {
  search = typeof next === "function" ? next(search) : next
}

let filters = $state.raw<DataTableFilterValues>({ month: ["Jun"] })

function setFilters(next: typeof filters | ((previous: typeof filters) => typeof filters)) {
  filters = typeof next === "function" ? next(filters) : next
}

let sort = $state.raw<DataTableSort>({ id: "nights", direction: "descending" })

function setSort(next: typeof sort | ((previous: typeof sort) => typeof sort)) {
  sort = typeof next === "function" ? next(sort) : next
}

let page = $state(1)

function setPage(next: typeof page | ((previous: typeof page) => typeof page)) {
  page = typeof next === "function" ? next(page) : next
}
</script>

<div class="flex w-full max-w-[560px] flex-col gap-3">
  <DataTable label="Trips" data={trips} columns={columns} selectable={false} defaultPageSize={5} search={search} onSearchChange={setSearch} filters={filters} onFiltersChange={setFilters} sort={sort} onSortChange={setSort} page={page} onPageChange={setPage} />
  <code class="text-[12px] text-muted-foreground">?q={search}&amp;month={(filters.month ?? []).join(",")}&amp;sort={sort ? `${sort.id}.${sort.direction}` : ""}&amp;page={page}</code>
</div>
