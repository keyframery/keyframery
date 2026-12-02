<script lang="ts">
// Rolling count
// `PaginationRoll` rolls a number to its new value, for a “21 to 40 of 240” line.

import { Pagination, PaginationList, PaginationRoll } from "$lib/components/keyframery/pagination"

const total = 240

const pageSize = 20

let page = $state(2)

function setPage(next: typeof page | ((previous: typeof page) => typeof page)) {
  page = typeof next === "function" ? next(page) : next
}

let first = $derived((page - 1) * pageSize + 1)
</script>

<div class="flex flex-col items-center gap-3">
  <span class="text-[13px] text-muted-foreground tabular-nums">
    <PaginationRoll value={first} />
     to{" "}
    <PaginationRoll value={Math.min(first + pageSize - 1, total)} />
     of {total}
  </span>
  <Pagination aria-label="Results pages" total={total} pageSize={pageSize} page={page} onPageChange={setPage}>
    <PaginationList />
  </Pagination>
</div>
