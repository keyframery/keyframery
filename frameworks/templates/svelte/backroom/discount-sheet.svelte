<script lang="ts">
  import { Shuffle } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Drawer, DrawerBackdrop, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "$lib/components/keyframery/drawer"
  import { Input } from "$lib/components/keyframery/input"
  import { NumberInput, NumberInputControl, NumberInputGroup } from "$lib/components/keyframery/number-input"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { Switch } from "$lib/components/keyframery/switch"
  import { iso } from "./data"
  import type { Discount, DiscountKind } from "./extras"
  import { Choice, icon, LabelledField } from "./kit"
  import { useStore } from "./store.svelte"
  import DateField from "./discount-date-field.svelte"
  import { describe } from "./discount-format"

  let { discount, onClose }: { discount: Discount | "new" | null; onClose: () => void } = $props()
  const id = $props.id()
  const limitId = id + "-discount-limit"
  const store = useStore()
  const { actions } = store
  let currentState = $derived(store.state)
  let existing = $derived(discount && discount !== "new" ? discount : undefined)

  type Draft = { code: string; kind: DiscountKind; value: number | null; minimum: number | null; appliesTo: Discount["appliesTo"]; startsAt: string | null; endsAt: string | null; limited: boolean; limit: number | null }

  const toDraft = (d?: Discount): Draft =>
    d
      ? { code: d.code, kind: d.kind, value: d.kind === "amount" ? d.value / 100 : d.value, minimum: d.minimum / 100, appliesTo: d.appliesTo, startsAt: d.startsAt.slice(0, 10), endsAt: d.endsAt?.slice(0, 10) ?? null, limited: d.limit !== null, limit: d.limit }
      : { code: "", kind: "percent", value: 10, minimum: 0, appliesTo: "all", startsAt: new Date().toISOString().slice(0, 10), endsAt: null, limited: false, limit: 100 }

  const randomCode = () => {
    const words = ["HARBOUR", "TIDE", "SHORE", "GALWAY", "PRINTS", "COAST", "FRAME"]
    return `${words[Math.floor(Math.random() * words.length)]}${Math.floor(10 + Math.random() * 40)}`
  }

  const COLLECTIONS = ["all", "Coast", "Walks", "Places", "Kitchen"] as const

  let draft = $state.raw<Draft>(toDraft())
  let errors = $state.raw<Record<string, string>>({})

  $effect(() => {
    if (discount) {
      draft = toDraft(existing)
      errors = {}
    }
  })

  function set(patch: Partial<Draft>) {
    draft = { ...draft, ...patch }
    errors = {}
  }

  function save(event: SubmitEvent) {
    event.preventDefault()
    const code = draft.code.trim().toUpperCase()
    const next: Record<string, string> = {}
    if (!/^[A-Z0-9-]{3,20}$/.test(code)) next.code = "3 to 20 letters, numbers or dashes."
    else if (currentState.discounts.some((d) => d.code === code && d.id !== existing?.id)) next.code = `${code} already exists.`
    if (draft.kind === "percent" && (!draft.value || draft.value <= 0 || draft.value > 90)) next.value = "Between 1% and 90%."
    if (draft.kind === "amount" && (!draft.value || draft.value <= 0)) next.value = "More than €0."
    if (!draft.startsAt) next.startsAt = "Choose a start date."
    if (draft.endsAt && draft.startsAt && draft.endsAt < draft.startsAt) next.endsAt = "The end comes before the start."
    if (draft.limited && (!draft.limit || draft.limit < 1)) next.limit = "At least one use."
    errors = next
    if (Object.keys(next).length || !draft.startsAt) return
    actions.saveDiscount(
      {
        id: existing?.id ?? `d${Date.now().toString(36)}`,
        code,
        kind: draft.kind,
        value: draft.kind === "amount" ? Math.round((draft.value ?? 0) * 100) : draft.kind === "percent" ? Math.round(draft.value ?? 0) : 0,
        minimum: Math.round((draft.minimum ?? 0) * 100),
        appliesTo: draft.appliesTo,
        startsAt: iso(Date.parse(`${draft.startsAt}T00:00:00Z`)),
        endsAt: draft.endsAt ? iso(Date.parse(`${draft.endsAt}T23:59:00Z`)) : undefined,
        limit: draft.limited ? (draft.limit ?? null) : null,
        used: existing?.used ?? 0,
        paused: existing?.paused ?? false,
      },
      !existing,
    )
    onClose()
  }

  let preview = $derived(describe({ kind: draft.kind, value: draft.kind === "amount" ? Math.round((draft.value ?? 0) * 100) : (draft.value ?? 0), minimum: Math.round((draft.minimum ?? 0) * 100), appliesTo: draft.appliesTo }))
</script>

<Drawer open={!!discount} onOpenChange={(open) => !open && onClose()} side="end">
  <DrawerBackdrop />
  <DrawerContent aria-label={existing ? `Edit ${existing.code}` : "Create discount"} class="[--drawer-width:440px]">
    <form onsubmit={save} novalidate class="flex h-full min-h-0 flex-col">
      <DrawerHeader class="px-6 pt-6">
        <DrawerTitle>{existing ? `Edit ${existing.code}` : "Create discount"}</DrawerTitle>
        <DrawerDescription>{draft.code ? `${draft.code.toUpperCase()}: ${preview}` : "Customers type the code at checkout."}</DrawerDescription>
      </DrawerHeader>
      <div class="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-4">
        <LabelledField label="Code" error={errors.code}>
          <div class="flex gap-2">
            <Input
              value={draft.code}
              data-autofocus
              spellcheck={false}
              placeholder="WINTER25"
              class="font-mono uppercase"
              onValueChange={(value) => set({ code: value.toUpperCase() })}
            />
            <Button onclick={() => set({ code: randomCode() })} aria-label="Make up a code">
              <Shuffle {...icon} />
            </Button>
          </div>
        </LabelledField>
        <LabelledField label="What it gives" error={errors.value}>
          <SegmentedControl
            aria-label="Kind of discount"
            value={draft.kind}
            onValueChange={(v) => v && set({ kind: v as DiscountKind, value: v === "percent" ? 10 : v === "amount" ? 10 : 0 })}
            class="flex w-full [&>[data-slot=segmented-control-item]]:flex-1 [&_[data-slot=segmented-control-item-copy]]:flex-1"
          >
            <SegmentedControlItem value="percent">Percent</SegmentedControlItem>
            <SegmentedControlItem value="amount">Amount</SegmentedControlItem>
            <SegmentedControlItem value="shipping">Free shipping</SegmentedControlItem>
          </SegmentedControl>
          {#if draft.kind !== "shipping"}
            <NumberInput
              value={draft.value}
              min={0}
              max={draft.kind === "percent" ? 90 : undefined}
              step={5}
              format={draft.kind === "percent" ? { style: "unit", unit: "percent" } : { style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
              onValueChange={(v) => set({ value: v })}
              class="mt-2"
            >
              <NumberInputGroup>
                <NumberInputControl aria-label={draft.kind === "percent" ? "Percent off" : "Euros off"} />
              </NumberInputGroup>
            </NumberInput>
          {/if}
        </LabelledField>
        <div class="grid grid-cols-2 gap-3">
          <LabelledField label="Applies to">
            <Choice
              label="Applies to"
              value={draft.appliesTo}
              onChange={(v) => set({ appliesTo: v as Draft["appliesTo"] })}
              options={COLLECTIONS.map((c) => ({ value: c, label: c === "all" ? "Every print" : c }))}
            />
          </LabelledField>
          <LabelledField label="Order minimum">
            <NumberInput
              value={draft.minimum}
              min={0}
              step={10}
              format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
              onValueChange={(v) => set({ minimum: v })}
            >
              <NumberInputGroup>
                <NumberInputControl aria-label="Order minimum" />
              </NumberInputGroup>
            </NumberInput>
          </LabelledField>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <LabelledField label="Starts" error={errors.startsAt}>
            <DateField label="Starts" value={draft.startsAt} onChange={(v) => set({ startsAt: v })} />
          </LabelledField>
          <LabelledField label="Ends" error={errors.endsAt} hint="Leave empty to keep it running.">
            <DateField label="Ends" value={draft.endsAt} min={draft.startsAt ?? undefined} onChange={(v) => set({ endsAt: v })} />
          </LabelledField>
        </div>
        <div class="flex flex-col gap-2.5">
          <label class="flex items-center justify-between gap-4 text-[13px]" for={limitId}>
            <span class="flex flex-col gap-0.5">
              <span class="font-medium">Limit the number of uses</span>
              <span class="text-[12px] text-muted-foreground">Across all customers. It stops once they're used up.</span>
            </span>
            <Switch id={limitId} checked={draft.limited} onCheckedChange={(next) => set({ limited: next === true })} />
          </label>
          {#if draft.limited}
            <LabelledField label="Uses" error={errors.limit}>
              <NumberInput value={draft.limit} min={1} step={10} onValueChange={(v) => set({ limit: v })} class="w-40">
                <NumberInputGroup>
                  <NumberInputControl aria-label="Most uses" />
                </NumberInputGroup>
              </NumberInput>
            </LabelledField>
          {/if}
        </div>
      </div>
      <div class="flex items-center justify-end gap-2 border-t border-border px-6 pt-4">
        <Button variant="ghost" onclick={onClose}>Cancel</Button>
        <Button variant="primary" type="submit">{existing ? "Save" : "Create discount"}</Button>
      </div>
    </form>
  </DrawerContent>
</Drawer>
