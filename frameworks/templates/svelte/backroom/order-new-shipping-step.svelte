<script lang="ts">
  import { CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Input } from "$lib/components/keyframery/input"
  import { RadioGroup } from "$lib/components/keyframery/radio"
  import { type Address } from "./data"
  import { money } from "./format"
  import { LabelledField } from "./kit"
  import { type Ship } from "./order-new"
  import RadioTile from "./order-new-radio-tile.svelte"

  let {
    ship,
    setShip,
    address,
    setAddress,
    errors,
    options,
  }: {
    ship: Ship
    setShip: (ship: Ship) => void
    address: Address | null
    setAddress: (next: Address) => void
    errors: Record<string, string>
    options: { value: Ship; label: string; cost: number }[]
  } = $props()
  const a = $derived(address ?? { line1: "", city: "", postcode: "", country: "Ireland" })
</script>

{#snippet field(key: keyof Address, label: string, className?: string)}
  <LabelledField {label} error={errors[key]} class={className}>
    <Input value={a[key]} disabled={ship === "collect"} onValueChange={(next) => setAddress({ ...a, [key]: next })} />
  </LabelledField>
{/snippet}

<CardHeader>
  <CardTitle>Shipping</CardTitle>
  <CardDescription>The customer's address is filled in; change it for a gift.</CardDescription>
</CardHeader>
<CardContent class="flex flex-col gap-5">
  <RadioGroup aria-label="Delivery" value={ship} onValueChange={(v) => { if (v) setShip(v) }} class="grid gap-2 sm:grid-cols-2">
    {#each options as option (option.value)}
      <RadioTile value={option.value} title={option.label} hint={option.cost ? money(option.cost) : "Free"} />
    {/each}
  </RadioGroup>
  <div class="grid gap-3 sm:grid-cols-2">
    {@render field("line1", "Street address", "sm:col-span-2")}
    {@render field("city", "Town or city")}
    {@render field("postcode", "Postcode")}
    {@render field("country", "Country", "sm:col-span-2")}
  </div>
</CardContent>
