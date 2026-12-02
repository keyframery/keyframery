<script lang="ts">
// Wide tables on a phone
// When the columns don't fit, the table scrolls sideways inside its container and the edge you can scroll toward fades. Narrow this window to see it.

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

const rows = [
  ["Lisbon", "Portugal", "545,000", "100 km²", "UTC+0", "Euro"],
  ["Kyoto", "Japan", "1,460,000", "828 km²", "UTC+9", "Yen"],
  ["Oslo", "Norway", "709,000", "454 km²", "UTC+1", "Krone"],
]
</script>

<div class="w-full max-w-[340px] rounded-[12px] border">
  <Table>
    <TableHeader>
      <TableRow>
        {#each ["City", "Country", "People", "Area", "Time zone", "Currency"] as h (h)}
          <TableHead>{h}</TableHead>
        {/each}
      </TableRow>
    </TableHeader>
    <TableBody>
      {#each rows as r (r[0])}
        <TableRow>
          {#each r as cell, i (i)}
            <TableCell class={i === 0 ? "font-medium" : undefined}>{cell}</TableCell>
          {/each}
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</div>
