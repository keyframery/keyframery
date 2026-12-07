<script setup lang="ts">
import { Plus, Trash2 } from "@lucide/vue"
import { computed, mergeProps, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Input } from "@/components/keyframery/input"
import { Textarea } from "@/components/keyframery/textarea"

import { asciiDigits } from "../crm-values"
import { DAY, invoiceTotals, iso, NOW, type Invoice } from "../data"
import { count, localeForLanguage, money } from "../format"
import { Choice, FrontdeskDatePicker, icon, LabelledField, pageStack, PageHeader } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import { useLanguage } from "../i18n"

import { usePeopleT } from "../people-strings"
import { listPath } from "./invoice-path"
import InvoiceTotals from "./InvoiceTotals.vue"

type NumericField = number | string
type InvoiceLineInput = { id: string; name: string; description: string; quantity: NumericField; price: NumericField }
const newLine = (id: string): InvoiceLineInput => ({ id, name: "", description: "", quantity: 1, price: "" })
const decimal = (text: NumericField) => {
  if (typeof text === "number") return text
  const value = asciiDigits(text).trim().replace(/[٫,]/g, ".")
  return /^\d+(?:\.\d{1,2})?$/.test(value) ? Number(value) : NaN
}
const cents = (value: NumericField) => Math.round(decimal(value) * 100)

const { invoice } = defineProps<{ invoice?: Invoice }>()
const readerLanguage = useLanguage()
const { state, actions } = useStore()
const router = useRouter()
const t = usePeopleT()
const companyId = ref(invoice?.companyId ?? "")
const contactId = ref(invoice?.contactId ?? "")
const dueAt = ref<string | null>((invoice?.dueAt ?? iso(NOW + 14 * DAY)).slice(0, 10))
const formatInput = (digits = 0) => new Intl.NumberFormat(localeForLanguage(readerLanguage.value), {
  useGrouping: false, minimumFractionDigits: digits, maximumFractionDigits: digits || 20,
}).format
const displayNumber = (value: NumericField, format: Intl.NumberFormat["format"]) => typeof value === "number" ? format(value) : value
const wholeInput = computed(() => formatInput())
const priceInput = computed(() => formatInput(2))
const lines = ref<InvoiceLineInput[]>(invoice?.lineItems.map((line) => ({
  ...line, price: line.price / 100, description: line.description ?? "",
})) ?? [newLine("invoice-line-new")])
const taxRate = ref<NumericField>(invoice?.taxRate ?? 0)
const discount = ref<NumericField>(invoice ? invoice.discount / 100 : 0)
const notes = ref(invoice?.notes ?? "")
const errors = ref<Record<string, string>>({})
const saveError = ref("")
const issued = (invoice?.issuedAt ?? iso(NOW)).slice(0, 10)
const contacts = computed(() => state.contacts.filter((contact) => contact.companyId === companyId.value))
const company = computed(() => state.companies.find((record) => record.id === companyId.value))
const lineItems = computed(() => lines.value.map((line) => ({
  id: line.id, name: line.name.trim(), description: line.description.trim() || undefined,
  quantity: decimal(line.quantity), price: cents(line.price),
})))
const tax = computed(() => decimal(taxRate.value || "0"))
const discountCents = computed(() => cents(discount.value || "0"))
const previewLines = computed(() => lineItems.value.map((line) => ({
  ...line, quantity: line.quantity > 0 && line.quantity <= 10000 ? line.quantity : 0,
  price: line.price >= 0 && line.price <= 100_000_000 ? line.price : 0,
})))
const subtotal = computed(() => invoiceTotals(previewLines.value, 0, 0).subtotal)
const amount = computed(() => {
  const rate = tax.value >= 0 && tax.value <= 100 ? tax.value : 0
  const off = discountCents.value >= 0 && discountCents.value <= subtotal.value ? discountCents.value : 0
  return { ...invoiceTotals(previewLines.value, rate, off), taxRate: rate, discount: off }
})
const back = invoice ? listPath + "/" + invoice.id : listPath

function setLine(id: string, patch: Partial<InvoiceLineInput>) {
  lines.value = lines.value.map((line) => line.id === id ? { ...line, ...patch } : line)
}
function addLine() {
  lines.value = [...lines.value, newLine("invoice-line-" + crypto.randomUUID())]
}
function removeLine(id: string) {
  lines.value = lines.value.filter((line) => line.id !== id)
}
function chooseCompany(id: string) {
  companyId.value = id
  contactId.value = ""
}

function save() {
  const next: Record<string, string> = {}
  if (!company.value) next.company = t("Choose a company.")
  if (!dueAt.value || !Number.isFinite(Date.parse(dueAt.value)) || dueAt.value < issued) next.due = t("Choose a date on or after the issue date.")
  if (!(tax.value >= 0 && tax.value <= 100)) next.tax = t("Enter a tax rate from 0 to 100.")
  if (!(discountCents.value >= 0 && discountCents.value <= subtotal.value)) next.discount = t("Enter a discount between zero and the subtotal.")
  for (const line of lineItems.value) {
    if (!line.name) next[`${line.id}-name`] = t("Enter a description.")
    if (!(line.quantity > 0 && line.quantity <= 10000)) next[`${line.id}-quantity`] = t("Enter a quantity from 0.01 to 10,000.")
    if (!(line.price >= 0 && line.price <= 100_000_000)) next[`${line.id}-price`] = t("Enter a price from $0 to $1,000,000.")
  }
  errors.value = next
  saveError.value = ""
  if (!company.value || !dueAt.value || Object.keys(next).length) return
  const draft = {
    companyId: company.value.id, contactId: contacts.value.some((contact) => contact.id === contactId.value) ? contactId.value : undefined,
    dueAt: iso(Date.parse(dueAt.value)), lineItems: lineItems.value, taxRate: tax.value, discount: discountCents.value, notes: notes.value.trim(),
  }
  try {
    const saved = invoice
      ? actions.updateInvoice(invoice.id, draft)
      : actions.createInvoice({ ...draft, issuedAt: iso(NOW), currency: "USD" })
    router.navigate(`${listPath}/${saved.id}`)
  } catch (cause) {
    saveError.value = cause instanceof Error ? cause.message : t("The invoice could not be saved.")
  }
}
</script>

<template>
  <form novalidate :class="pageStack" @submit.prevent="save">
    <PageHeader
      :title="t(invoice ? 'Edit invoice' : 'Create invoice')"
      :back="{ to: back, label: invoice ? t('Back to invoice') : t('Back to invoices') }"
    ><template #description><bdi>{{ invoice?.number ?? t("Prepare a bill before sending it to a client.") }}</bdi></template></PageHeader>
    <div class="grid items-start gap-[var(--fd-gap)] xl:grid-cols-[minmax(0,1fr)_19rem]">
      <div class="grid min-w-0 gap-[var(--fd-gap)]">
        <Card class="gap-4">
          <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Client and payment terms") }}</CardTitle></CardHeader>
          <CardContent class="grid gap-4 sm:grid-cols-2">
            <LabelledField :label="t('Company')" :error="errors.company">
              <Choice :label="t('Company')" :value="companyId || null" @change="chooseCompany" :placeholder="t('Choose a company')" :options="state.companies.map((record) => ({ value: record.id, label: record.name }))" />
            </LabelledField>
            <LabelledField :label="t('Billing contact')">
              <Choice :label="t('Billing contact')" :value="contactId" @change="contactId = $event" :disabled="!company || !contacts.length" :options="[
                { value: '', label: t('No contact selected') },
                ...contacts.map((contact) => ({ value: contact.id, label: contact.name })),
              ]" />
            </LabelledField>
            <LabelledField :label="t('Due date')" :error="errors.due">
              <FrontdeskDatePicker :label="t('Due date')" :value="dueAt" :min="issued" @change="dueAt = $event" />
            </LabelledField>
          </CardContent>
        </Card>

        <Card class="gap-0">
          <CardHeader class="pb-4"><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Line items") }}</CardTitle></CardHeader>
          <CardContent class="grid gap-4">
            <fieldset v-for="(line, index) in lines" :key="line.id" class="min-w-0 border-t border-border pt-3">
                <legend class="pe-2 text-xs font-medium text-muted-foreground">{{ t("Item {n}", { n: count(index + 1, readerLanguage) }) }}</legend>
                <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-3 md:grid-cols-[minmax(0,1fr)_5.5rem_7.5rem_auto]">
                  <LabelledField :label="t('Item name')" :error="errors[`${line.id}-name`]" class="max-md:col-span-full">
                    <Input :value="line.name" :maxlength="120" :placeholder="t('e.g. Growth subscription')" @input="setLine(line.id, { name: ($event.target as HTMLInputElement).value })" />
                  </LabelledField>
                  <LabelledField :label="t('Quantity')" :error="errors[`${line.id}-quantity`]">
                    <Input dir="ltr" inputmode="decimal" :value="displayNumber(line.quantity, wholeInput)" @input="setLine(line.id, { quantity: ($event.target as HTMLInputElement).value })" />
                  </LabelledField>
                  <LabelledField :label="t('Unit price (USD)')" :error="errors[`${line.id}-price`]">
                    <Input dir="ltr" inputmode="decimal" :placeholder="priceInput(0)" :value="displayNumber(line.price, priceInput)" @input="setLine(line.id, { price: ($event.target as HTMLInputElement).value })" />
                  </LabelledField>
                  <Button type="button" variant="ghost" size="icon" class="mt-6" :aria-label="t('Remove item {n}', { n: count(index + 1, readerLanguage) })" :disabled="lines.length === 1" @click="removeLine(line.id)">
                    <Trash2 v-bind="icon" />
                  </Button>
                  <LabelledField :label="t('Item details')" class="col-span-full">
                    <Input :value="line.description" :maxlength="260" :placeholder="t('Optional details for the client')" @input="setLine(line.id, { description: ($event.target as HTMLInputElement).value })" />
                  </LabelledField>
                </div>
              </fieldset>
            <Button type="button" class="justify-self-start" @click="addLine">
              <Plus v-bind="icon" />{{ t("Add line item") }}
            </Button>
          </CardContent>
        </Card>

        <Card class="gap-4">
          <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Notes") }}</CardTitle></CardHeader>
          <CardContent>
            <LabelledField :label="t('Message for the client')">
              <Textarea :value="notes" :maxlength="2000" :placeholder="t('Optional message on the invoice')" @input="notes = ($event.target as HTMLTextAreaElement).value" />
            </LabelledField>
          </CardContent>
        </Card>
      </div>

      <Card class="min-w-0 gap-4 xl:sticky xl:top-4">
        <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Invoice totals") }}</CardTitle></CardHeader>
        <CardContent class="grid gap-4">
          <div class="grid grid-cols-2 gap-3">
            <LabelledField :label="t('Discount (USD)')" :error="errors.discount">
              <Input inputmode="decimal" dir="ltr" :value="displayNumber(discount, invoice ? priceInput : wholeInput)" @input="discount = ($event.target as HTMLInputElement).value" />
            </LabelledField>
            <LabelledField :error="errors.tax"><template #label><bdi>{{ t("Tax rate (%)") }}</bdi></template>
              <Input inputmode="decimal" dir="ltr" :value="displayNumber(taxRate, wholeInput)" @input="taxRate = ($event.target as HTMLInputElement).value" />
            </LabelledField>
          </div>
          <div class="border-t border-border pt-4"><InvoiceTotals :invoice="amount" /></div>
          <div class="flex flex-wrap justify-end gap-2">
            <Button><template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, back))"><component :is="children" /></a></template>{{ t("Cancel") }}</Button>
            <Button type="submit" variant="primary" :data-agent-confirm="invoice && invoice.status !== 'draft' ? `Changes issued invoice ${invoice.number} to ${money(amount.total, readerLanguage)}` : undefined">
              {{ invoice ? t("Save changes") : t("Create draft") }}
            </Button>
          </div>
          <p v-if="Object.keys(errors).length > 0" role="alert" class="text-xs text-destructive">{{ t("Review the highlighted fields before saving.") }}</p>
          <p v-if="saveError" role="alert" class="text-xs text-destructive">{{ saveError }}</p>
        </CardContent>
      </Card>
    </div>
  </form>
</template>
