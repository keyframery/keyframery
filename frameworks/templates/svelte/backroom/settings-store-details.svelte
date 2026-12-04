<script lang="ts">
  import { untrack } from "svelte"

  import { Input, type InputProps } from "$lib/components/keyframery/input"

  import type { StoreSettings } from "./data"
  import { Choice, LabelledField } from "./kit"
  import FormCard from "./settings-form-card.svelte"
  import { useStore } from "./store.svelte"

  type TextField = "name" | "legalName" | "email" | "phone" | "vatNumber" | "orderPrefix"

  const TIMEZONES = ["Europe/Dublin", "Europe/London", "Europe/Lisbon", "Europe/Paris", "Europe/Amsterdam", "Europe/Berlin"].map((value) => ({ value, label: value.replace("Europe/", "").replace("_", " ") }))

  const store = useStore()
  let draft = $state.raw<StoreSettings>(untrack(() => store.state.settings))
  let errors = $state<Record<string, string>>({})
  const dirty = $derived(JSON.stringify(draft) !== JSON.stringify(store.state.settings))

  function set(patch: Partial<StoreSettings>) {
    draft = { ...draft, ...patch }
  }

  function setAddress(patch: Partial<StoreSettings["address"]>) {
    set({ address: { ...draft.address, ...patch } })
  }

  function reset() {
    draft = store.state.settings
    errors = {}
  }

  function save() {
    const next: Record<string, string> = {}
    if (!draft.name.trim()) next.name = "The store needs a name."
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(draft.email)) next.email = "Enter an email address like hello@example.com."
    if (draft.vatNumber && !/^[A-Z]{2}[0-9A-Z]{8,12}$/.test(draft.vatNumber.replaceAll(" ", ""))) next.vatNumber = "A VAT number starts with the country code: IE1234567T."
    if (!/^[A-Z#-]{0,4}$/.test(draft.orderPrefix)) next.orderPrefix = "Up to four capital letters, # or -."
    errors = next
    if (!Object.keys(next).length) store.actions.updateSettings({ ...draft, name: draft.name.trim() }, "Store details saved")
  }
</script>

{#snippet text(key: TextField, label: string, props: InputProps = {}, hint?: string)}
  <LabelledField {label} error={errors[key]} {hint}>
    <Input value={draft[key]} onValueChange={(value) => {
      draft = { ...draft, [key]: value }
      errors[key] = ""
    }} {...props} />
  </LabelledField>
{/snippet}

<FormCard title="Store" description="Shown on receipts, invoices and the emails customers get." {dirty} onSave={save} onReset={reset}>
  <div class="grid gap-4 sm:grid-cols-2">
    {@render text("name", "Store name")}
    {@render text("legalName", "Legal name", {}, "For invoices.")}
    {@render text("email", "Contact email", { type: "email" })}
    {@render text("phone", "Phone", { type: "tel" })}
  </div>
</FormCard>
<FormCard title="Address and tax" {dirty} onSave={save} onReset={reset}>
  <div class="grid gap-4 sm:grid-cols-2">
    <LabelledField label="Street address" class="sm:col-span-2">
      <Input value={draft.address.line1} onValueChange={(line1) => setAddress({ line1 })} />
    </LabelledField>
    <LabelledField label="Town or city">
      <Input value={draft.address.city} onValueChange={(city) => setAddress({ city })} />
    </LabelledField>
    <LabelledField label="Postcode">
      <Input value={draft.address.postcode} onValueChange={(postcode) => setAddress({ postcode })} />
    </LabelledField>
    {@render text("vatNumber", "VAT number", { spellcheck: false })}
    <LabelledField label="Time zone" hint="Order times and the dashboard's days follow it.">
      <Choice label="Time zone" value={draft.timezone} onChange={(timezone) => set({ timezone })} options={TIMEZONES} />
    </LabelledField>
    <LabelledField label="Currency" hint="Changing currency needs a new store.">
      <Input value="Euro (€)" disabled />
    </LabelledField>
    {@render text("orderPrefix", "Order number prefix", { spellcheck: false, placeholder: "#" }, `Orders read ${draft.orderPrefix || ""}1462.`)}
  </div>
</FormCard>
