<script lang="ts">
  import type { Snippet } from "svelte"
  import { Select, SelectContent, SelectItem, SelectItemText, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"

  let { name, value, items, onChange, disabled, valueLabel, virtualFocus }: {
    name: string
    value: string
    items: { id: string; title: string; disabled?: boolean; label?: string }[]
    onChange: (value: string) => void
    disabled?: boolean
    valueLabel?: Snippet
    virtualFocus?: boolean
  } = $props()
</script>

<Select {disabled} {virtualFocus} {value} items={items.map(({ id, title, disabled }) => ({ value: id, label: title, disabled }))} onValueChange={(next) => { if (next !== null) onChange(next) }}>
  <SelectTrigger aria-label={name} class="w-full min-w-0">
    {#if valueLabel}
      <SelectValue>
        {#snippet render({ props })}<span {...props}>{@render valueLabel()}</span>{/snippet}
      </SelectValue>
    {:else}
      <SelectValue />
    {/if}
  </SelectTrigger>
  <SelectContent>
    {#each items as { id, title, disabled, label } (id)}
      <SelectItem value={id} {disabled}>
        {#if label}<span data-kanban-label-dot={label.toLowerCase()} aria-hidden="true"></span>{/if}
        <SelectItemText>{title}</SelectItemText>
      </SelectItem>
    {/each}
  </SelectContent>
</Select>
