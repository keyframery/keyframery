<script setup lang="ts">
import { computed, ref } from "vue"
import { Input } from "@/components/keyframery/input"
import type { StoreSettings } from "../data"
import { Choice, LabelledField } from "../kit"
import { useStore } from "../store"
import FormCard from "./FormCard.vue"

defineOptions({ inheritAttrs: false })
const TIMEZONES = ["Europe/Dublin", "Europe/London", "Europe/Lisbon", "Europe/Paris", "Europe/Amsterdam", "Europe/Berlin"].map((value) => ({ value, label: value.replace("Europe/", "").replace("_", " ") }))
const { state, actions } = useStore()
const draft = ref<StoreSettings>(state.settings)
const errors = ref<Record<string, string>>({})
const dirty = computed(() => JSON.stringify(draft.value) !== JSON.stringify(state.settings))

function set(patch: Partial<StoreSettings>) {
  draft.value = { ...draft.value, ...patch }
}

function setAddress(patch: Partial<StoreSettings["address"]>) {
  set({ address: { ...draft.value.address, ...patch } })
}

function setText(key: "name" | "legalName" | "email" | "phone" | "vatNumber" | "orderPrefix", value: string) {
  set({ [key]: value })
  errors.value = { ...errors.value, [key]: "" }
}

function reset() {
  draft.value = state.settings
  errors.value = {}
}

function save() {
  const current = draft.value
  const next: Record<string, string> = {}
  if (!current.name.trim()) next.name = "The store needs a name."
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(current.email)) next.email = "Enter an email address like hello@example.com."
  if (current.vatNumber && !/^[A-Z]{2}[0-9A-Z]{8,12}$/.test(current.vatNumber.replaceAll(" ", ""))) next.vatNumber = "A VAT number starts with the country code: IE1234567T."
  if (!/^[A-Z#-]{0,4}$/.test(current.orderPrefix)) next.orderPrefix = "Up to four capital letters, # or -."
  errors.value = next
  if (!Object.keys(next).length) actions.updateSettings({ ...current, name: current.name.trim() }, "Store details saved")
}
</script>

<template>
  <FormCard
    title="Store"
    description="Shown on receipts, invoices and the emails customers get."
    :dirty="dirty"
    @save="save"
    resettable @reset="reset"
  >
    <div class="grid gap-4 sm:grid-cols-2">
      <LabelledField label="Store name" :error="errors.name">
        <Input :value="draft.name" @value-change="(value) => setText('name', value)" />
      </LabelledField>
      <LabelledField label="Legal name" :error="errors.legalName" hint="For invoices.">
        <Input :value="draft.legalName" @value-change="(value) => setText('legalName', value)" />
      </LabelledField>
      <LabelledField label="Contact email" :error="errors.email">
        <Input :value="draft.email" type="email" @value-change="(value) => setText('email', value)" />
      </LabelledField>
      <LabelledField label="Phone" :error="errors.phone">
        <Input :value="draft.phone" type="tel" @value-change="(value) => setText('phone', value)" />
      </LabelledField>
    </div>
  </FormCard>
  <FormCard title="Address and tax" :dirty="dirty" @save="save" resettable @reset="reset">
    <div class="grid gap-4 sm:grid-cols-2">
      <LabelledField label="Street address" class="sm:col-span-2">
        <Input :value="draft.address.line1" @value-change="(value) => setAddress({ line1: value })" />
      </LabelledField>
      <LabelledField label="Town or city">
        <Input :value="draft.address.city" @value-change="(value) => setAddress({ city: value })" />
      </LabelledField>
      <LabelledField label="Postcode">
        <Input :value="draft.address.postcode" @value-change="(value) => setAddress({ postcode: value })" />
      </LabelledField>
      <LabelledField label="VAT number" :error="errors.vatNumber">
        <Input :value="draft.vatNumber" :spellcheck="false" @value-change="(value) => setText('vatNumber', value)" />
      </LabelledField>
      <LabelledField label="Time zone" hint="Order times and the dashboard's days follow it.">
        <Choice label="Time zone" :value="draft.timezone" @change="(timezone) => set({ timezone })" :options="TIMEZONES" />
      </LabelledField>
      <LabelledField label="Currency" hint="Changing currency needs a new store.">
        <Input value="Euro (€)" disabled />
      </LabelledField>
      <LabelledField label="Order number prefix" :error="errors.orderPrefix" :hint="`Orders read ${draft.orderPrefix || ''}1462.`">
        <Input :value="draft.orderPrefix" :spellcheck="false" placeholder="#" @value-change="(value) => setText('orderPrefix', value)" />
      </LabelledField>
    </div>
  </FormCard>
</template>
