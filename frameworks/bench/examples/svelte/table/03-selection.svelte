<script lang="ts">
// Selecting rows
// Put a [Checkbox](/docs/components/checkbox) in the first column and pass `selected` to the row. The header's checkbox shows a dash when only some are ticked.

import { Checkbox } from "$lib/components/keyframery/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

const files = [
  { id: "1", name: "Brief.pdf", size: "1.2 MB" },
  { id: "2", name: "Moodboard.fig", size: "18.4 MB" },
  { id: "3", name: "Budget.xlsx", size: "320 KB" },
]

let picked = $state.raw<string[]>(["2"])

function setPicked(next: typeof picked | ((previous: typeof picked) => typeof picked)) {
  picked = typeof next === "function" ? next(picked) : next
}

let all = $derived(picked.length === files.length)

const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
</script>

<Table class="w-full max-w-[420px]">
  <TableHeader>
    <TableRow>
      <TableHead>
        <Checkbox aria-label="Select all files" checked={all ? true : picked.length ? "indeterminate" : false} onCheckedChange={() => setPicked(all ? [] : files.map((f) => f.id))} />
      </TableHead>
      <TableHead>Name</TableHead>
      <TableHead class="text-right">Size</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    {#each files as f (f.id)}
      <TableRow selected={picked.includes(f.id)}>
        <TableCell>
          <Checkbox aria-label={`Select ${f.name}`} checked={picked.includes(f.id)} onCheckedChange={() => toggle(f.id)} />
        </TableCell>
        <TableCell class="font-medium">{f.name}</TableCell>
        <TableCell class="text-right text-muted-foreground">{f.size}</TableCell>
      </TableRow>
    {/each}
  </TableBody>
</Table>
