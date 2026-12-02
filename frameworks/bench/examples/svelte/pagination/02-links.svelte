<script lang="ts">
// As links
// `getHref` makes every page a real link, so each page has its own URL and works without JavaScript.

import { Pagination, PaginationList } from "$lib/components/keyframery/pagination"
</script>

<Pagination aria-label="Blog pages" pageCount={8} defaultPage={2} getHref={(page) => `#page-${page}`}>
  <PaginationList />
</Pagination>
