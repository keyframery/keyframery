<script lang="ts">
// With pages
// Give each row a stable `key`. When the page changes, the new rows cascade in; after a sort, rows that only moved stay still.

import { Pagination, PaginationList } from "$lib/components/keyframery/pagination"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

const logs = Array.from({ length: 24 }, (_, i) => ({ id: 2400 - i, path: ["/", "/pricing", "/docs", "/blog", "/login"][i % 5], ms: 40 + ((i * 37) % 300) }))

const pageSize = 6

let page = $state(1)

function setPage(next: typeof page | ((previous: typeof page) => typeof page)) {
  page = typeof next === "function" ? next(page) : next
}

let rows = $derived(logs.slice((page - 1) * pageSize, page * pageSize))
</script>

<div class="flex w-full max-w-[440px] flex-col gap-3">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Request</TableHead>
        <TableHead>Path</TableHead>
        <TableHead class="text-right">Time</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {#each rows as r (r.id)}
        <TableRow>
          <TableCell class="text-muted-foreground">#{r.id}</TableCell>
          <TableCell class="font-medium">{r.path}</TableCell>
          <TableCell class="text-right">{r.ms} ms</TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
  <Pagination aria-label="Log pages" total={logs.length} pageSize={pageSize} page={page} onPageChange={setPage} class="self-center">
    <PaginationList />
  </Pagination>
</div>
