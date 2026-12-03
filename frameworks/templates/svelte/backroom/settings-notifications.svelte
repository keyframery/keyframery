<script lang="ts">
  import { untrack } from "svelte"

  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { NumberInput, NumberInputControl, NumberInputDecrement, NumberInputGroup, NumberInputIncrement } from "$lib/components/keyframery/number-input"
  import { Switch } from "$lib/components/keyframery/switch"

  import type { StoreSettings } from "./data"
  import FormCard from "./settings-form-card.svelte"
  import { me, useStore } from "./store.svelte"

  const NOTICES: { key: keyof StoreSettings["notifications"]; title: string; hint: string }[] = [
    { key: "newOrder", title: "New orders", hint: "An email for every order, with what to pack." },
    { key: "lowStock", title: "Low stock", hint: "When a size or frame falls to the low-stock level." },
    { key: "refunds", title: "Refunds and disputes", hint: "When money goes back to a customer, or a payment is disputed." },
    { key: "weeklySummary", title: "Weekly summary", hint: "Monday morning: last week's sales, best sellers and stock." },
  ]

  const store = useStore()
  const { actions } = store
  const notices = $derived(store.state.settings.notifications)
  let lowAt = $state<number | null>(untrack(() => store.state.settings.lowStockAt))
</script>

<Card>
  <CardHeader>
    <CardTitle>Email me about</CardTitle>
    <CardDescription>Sent to {me(store.state)?.email}. Changes save as you make them.</CardDescription>
  </CardHeader>
  <CardContent class="flex flex-col divide-y divide-border">
    {#each NOTICES as notice (notice.key)}
      <!-- svelte-ignore a11y_label_has_associated_control (Switch renders a native control inside the label) -->
      <label class="flex items-center justify-between gap-4 py-3.5 text-[13px] first:pt-0 last:pb-0">
        <span class="flex flex-col gap-0.5">
          <span class="font-medium">{notice.title}</span>
          <span class="text-[12px] text-muted-foreground">{notice.hint}</span>
        </span>
        <Switch checked={notices[notice.key]} onCheckedChange={(next) => actions.updateSettings({ notifications: { ...notices, [notice.key]: next === true } }, `${notice.title}: ${next ? "on" : "off"}`)} />
      </label>
    {/each}
  </CardContent>
</Card>
<FormCard title="Low-stock level" description="A size or frame at or under this many counts as running low, here and in the email."
  dirty={lowAt !== store.state.settings.lowStockAt && lowAt !== null}
  onSave={() => { if (lowAt !== null) actions.updateSettings({ lowStockAt: lowAt }, "Low-stock level saved") }}
  onReset={() => { lowAt = store.state.settings.lowStockAt }}>
  <NumberInput value={lowAt} min={0} max={50} step={1} onValueChange={(value) => { lowAt = value }} class="w-40">
    <NumberInputGroup>
      <NumberInputDecrement aria-label="Lower" />
      <NumberInputControl aria-label="Low-stock level" />
      <NumberInputIncrement aria-label="Higher" />
    </NumberInputGroup>
  </NumberInput>
</FormCard>
