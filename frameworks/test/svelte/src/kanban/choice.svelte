<script lang="ts">
  import { Select, SelectContent, SelectItem, SelectItemText, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"

  let { name, value, items, onChange }: {
    name: string
    value: string
    items: { id: string; title: string }[]
    onChange: (value: string) => void
  } = $props()
</script>

<Select {value} items={items.map(({ id, title }) => ({ value: id, label: title }))} onValueChange={(next) => { if (next !== null) onChange(next) }}>
  <SelectTrigger aria-label={name} class="min-w-0"><SelectValue /></SelectTrigger>
  <SelectContent>
    {#each items as { id, title } (id)}
      <SelectItem value={id}><SelectItemText>{title}</SelectItemText></SelectItem>
    {/each}
  </SelectContent>
</Select>
