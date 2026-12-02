<script lang="ts">
// Basic
// Give it `total` and `pageSize` and it works out the pages, with ellipses for the long gaps.

import { Pagination, PaginationList } from "$lib/components/keyframery/pagination"

let page = $state(4)

function setPage(next: typeof page | ((previous: typeof page) => typeof page)) {
  page = typeof next === "function" ? next(page) : next
}
</script>

<div class="flex flex-col items-center gap-3">
  <Pagination aria-label="Results pages" total={240} pageSize={20} page={page} onPageChange={setPage}>
    <PaginationList />
  </Pagination>
  <span class="text-[12px] text-muted-foreground tabular-nums">Page {page} of 12</span>
</div>
