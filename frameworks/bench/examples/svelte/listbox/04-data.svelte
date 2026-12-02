<script lang="ts">
// Items as data
// Pass `items` and leave the listbox empty: it renders the rows, groups and separators for you.

import { Listbox, type ListData } from "$lib/components/keyframery/listbox"

const items: ListData = [
  { type: "group", label: "Coast", items: ["Seven Sisters", "Durdle Door"] },
  { type: "separator" },
  { type: "group", label: "Lakes", items: ["Derwentwater", "Buttermere"] },
]
</script>

<Listbox aria-label="Walks" items={items} defaultValue="Derwentwater" class="w-full max-w-[260px]" />
