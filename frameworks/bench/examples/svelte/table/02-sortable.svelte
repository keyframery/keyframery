<script lang="ts">
// Sortable columns
// Give a header `sort` and `onSort` and it becomes a button with an arrow that turns over on a spring. It sets `aria-sort` for screen readers.

import { type SortDirection, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

const people = [
  { name: "Maya Chen", team: "Design", joined: 2021 },
  { name: "Tom Okafor", team: "Engineering", joined: 2019 },
  { name: "Ines Duarte", team: "Product", joined: 2023 },
  { name: "Sam Price", team: "Engineering", joined: 2022 },
]

type Key = "name" | "joined"

let sort = $state.raw<{ key: Key; dir: Exclude<SortDirection, "none"> }>({ key: "name", dir: "ascending" })

function setSort(next: typeof sort | ((previous: typeof sort) => typeof sort)) {
  sort = typeof next === "function" ? next(sort) : next
}

let rows = $derived([...people].sort((a, b) => {
    const order = a[sort.key] < b[sort.key] ? -1 : a[sort.key] > b[sort.key] ? 1 : 0
    return sort.dir === "ascending" ? order : -order
  }))

const by = (key: Key) => () => setSort((s) => ({ key, dir: s.key === key && s.dir === "ascending" ? "descending" : "ascending" }))
</script>

<Table class="w-full max-w-[460px]">
  <TableHeader>
    <TableRow>
      <TableHead sort={sort.key === "name" ? sort.dir : "none"} onSort={by("name")}>Name</TableHead>
      <TableHead>Team</TableHead>
      <TableHead sort={sort.key === "joined" ? sort.dir : "none"} onSort={by("joined")}>Joined</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    {#each rows as p (p.name)}
      <TableRow>
        <TableCell class="font-medium">{p.name}</TableCell>
        <TableCell>{p.team}</TableCell>
        <TableCell>{p.joined}</TableCell>
      </TableRow>
    {/each}
  </TableBody>
</Table>
