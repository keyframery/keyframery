<script lang="ts">
  import { CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Combobox, ComboboxContent, ComboboxControl, ComboboxEmpty, ComboboxInput, ComboboxItems, ComboboxList, ComboboxTrigger } from "$lib/components/keyframery/combobox"
  import { LabelledField } from "./kit"
  import { useStore } from "./store.svelte"
  import CustomerCard from "./order-new-customer-card.svelte"

  let { customerId, onChange, error }: { customerId: string | null; onChange: (id: string | null) => void; error?: string } = $props()
  const store = useStore()
  const state = $derived(store.state)
  const items = $derived(
    [...state.customers].sort((a, b) => a.name.localeCompare(b.name)).map((c) => ({ value: c.id, label: c.company ? `${c.name}, ${c.company}` : c.name }))
  )
  const chosen = $derived(state.customers.find((c) => c.id === customerId))
</script>

<CardHeader>
  <CardTitle>Who is it for?</CardTitle>
  <CardDescription>Wholesale customers get trade prices and insured courier delivery.</CardDescription>
</CardHeader>
<CardContent class="flex flex-col gap-4">
  <LabelledField label="Customer" error={error}>
    <Combobox items={items} value={customerId} onValueChange={(v) => onChange(typeof v === "string" ? v : null)}>
      <ComboboxControl>
        <ComboboxInput placeholder="Search by name or shop" aria-label="Customer" />
        <ComboboxTrigger aria-label="Show customers" />
      </ComboboxControl>
      <ComboboxContent>
        <ComboboxEmpty>No customer has that name.</ComboboxEmpty>
        <ComboboxList>
          {#snippet children(list)}
            <ComboboxItems items={list.items} />
          {/snippet}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  </LabelledField>
  {#if chosen}
    <CustomerCard customer={chosen} />
  {/if}
</CardContent>
