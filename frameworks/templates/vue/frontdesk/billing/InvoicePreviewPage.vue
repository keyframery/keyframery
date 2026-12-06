<script setup lang="ts">
import { computed, mergeProps } from "vue"
import { ArrowLeft, Download, Printer } from "@lucide/vue"

import { Button } from "@/components/keyframery/button"

import { ErrorPage } from "../errors"
import { date, decimal, money } from "../format"
import { addressLines, invoicePdf, invoiceSummary } from "../invoice-pdf"
import { icon, WorkspaceMark } from "../kit"
import { invoiceStatuses, summaryLabel, usePeopleT } from "../people-strings"
import { linkProps, useRouter } from "../router"
import { toaster, useStore } from "../store"
import { useLanguage } from "../i18n"

const props = defineProps<{ id: string }>()
const readerLanguage = useLanguage()
const { state } = useStore()
const router = useRouter()
const t = usePeopleT()
const invoice = computed(() => state.invoices.find((row) => row.id === props.id))
const company = computed(() => state.companies.find((row) => row.id === invoice.value?.companyId))
const contact = computed(() => state.contacts.find((row) => row.id === invoice.value?.contactId))
const settings = computed(() => state.settings)
const back = computed(() => "/billing/invoices/" + props.id)
const amounts = computed(() => invoice.value ? invoiceSummary(invoice.value) : [])
const print = () => window.print()

function download() {
  if (!invoice.value) return
  try {
    const bytes = invoicePdf(invoice.value, state.settings, company.value, contact.value)
    const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }))
    const link = document.createElement("a")
    link.href = url
    link.download = invoice.value.number + ".pdf"
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch {
    toaster.error(t("Couldn't make the PDF"), { description: t("Use Print to save a PDF from your browser.") })
  }
}

const printStyles = `
@page { size: A4; margin: 14mm; }

@media print {
  html:has([data-invoice-paper]), body:has([data-invoice-paper]) { background: white !important; }
  body:has([data-invoice-paper]) *:not(:has([data-invoice-paper])):not([data-invoice-paper]):not([data-invoice-paper] *) { display: none !important; }
  [data-frontdesk], [data-invoice-print], [data-invoice-paper] {
    color: #18181b !important;
    background: white !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    box-shadow: none !important;
  }
  [data-invoice-paper] { max-width: none !important; }
  [data-invoice-brand] { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  [data-invoice-paper] tr, [data-invoice-paper] dl { break-inside: avoid; }
  [data-invoice-paper] thead { display: table-header-group; }
}
`
</script>

<template>
  <main v-if="invoice" data-invoice-print="" class="flow-root min-h-svh bg-muted/50">
    <component :is="'style'" media="print">{{ printStyles }}</component>
  <header class="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur-md">
      <div class="mx-auto flex h-14 max-w-[54rem] items-center gap-2 px-3 sm:gap-3 sm:px-5">
        <Button variant="ghost" size="icon" :aria-label="t('Back to invoice')" class="shrink-0"><template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, back))"><component :is="children" /></a></template>
          <ArrowLeft v-bind="icon" class="rtl:-scale-x-100" />
        </Button>
        <h1 data-page-heading :tabindex="-1" class="min-w-0 flex-1 truncate text-sm font-semibold outline-none">
          {{ t("Invoice preview") }} <span class="hidden text-muted-foreground sm:inline">· <bdi>{{ invoice.number }}</bdi></span>
        </h1>
        <Button :aria-label="t('Download as PDF')" @click="download"><Download v-bind="icon" /><span class="max-sm:sr-only">{{ t("Download PDF") }}</span></Button>
        <Button variant="primary" :aria-label="t('Print')" @click="print"><Printer v-bind="icon" /><span class="max-sm:sr-only">{{ t("Print") }}</span></Button>
      </div>
    </header>

    <article data-invoice-paper="" :aria-label="invoice.number" class="mx-auto my-4 max-w-[794px] bg-white p-4 text-[13px] leading-relaxed text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_5px_18px_rgb(0_0_0/0.10)] sm:my-8 sm:min-h-[960px] sm:p-12">
      <div class="flex items-start justify-between gap-3 border-b border-zinc-200 pb-5 sm:gap-8 sm:pb-7">
        <div class="min-w-0">
          <div data-invoice-brand="" class="flex items-center gap-2"><WorkspaceMark size="sm" /><span class="font-semibold">{{ settings.name }}</span></div>
          <address class="mt-3 wrap-anywhere text-zinc-600 not-italic">
            <div><bdi>{{ settings.legalName }}</bdi></div>
            <div v-for="(line, index) in addressLines(settings.address)" :key="index"><bdi>{{ line }}</bdi></div>
            <div><bdi>{{ settings.email }}</bdi></div>
          </address>
        </div>
        <div class="shrink-0 text-end">
          <h2 class="text-2xl leading-tight font-semibold tracking-tight sm:text-4xl">{{ t("Invoice") }}</h2>
          <p class="mt-1 font-semibold"><bdi>{{ invoice.number }}</bdi></p>
          <p class="mt-1 text-xs text-zinc-600">{{ t(invoiceStatuses[invoice.status]) }}</p>
        </div>
      </div>

      <div class="my-6 grid grid-cols-[minmax(0,1fr)_auto] gap-4 sm:my-8">
        <div class="min-w-0">
          <h3 class="text-xs font-semibold text-zinc-600">{{ t("Bill to") }}</h3>
          <address class="mt-1.5 wrap-anywhere not-italic">
            <div class="font-semibold">{{ company?.name ?? t("Former client") }}</div>
            <div v-if="contact">{{ contact.name }}</div>
            <div v-for="(line, index) in addressLines(company?.address)" class="text-zinc-600" :key="index"><bdi>{{ line }}</bdi></div>
            <div v-if="contact" class="text-zinc-600"><bdi>{{ contact.email }}</bdi></div>
          </address>
        </div>
        <dl class="grid content-start gap-2 text-end tabular-nums">
          <div>
            <dt class="text-xs text-zinc-600">{{ t("Issued") }}</dt>
            <dd><bdi><time :datetime="invoice.issuedAt">{{ date(invoice.issuedAt, readerLanguage) }}</time></bdi></dd>
          </div>
          <div>
            <dt class="text-xs text-zinc-600">{{ t("Due") }}</dt>
            <dd class="font-medium"><bdi><time :datetime="invoice.dueAt">{{ date(invoice.dueAt, readerLanguage) }}</time></bdi></dd>
          </div>
        </dl>
      </div>

      <table class="w-full border-collapse text-[12px] tabular-nums sm:text-[13px]">
        <caption class="sr-only">{{ t("Invoice line items") }}</caption>
        <thead class="border-y border-zinc-200 bg-zinc-50">
          <tr>
            <th scope="col" class="py-2 ps-1.5 text-start sm:ps-3">{{ t("Description") }}</th>
            <th scope="col" class="px-1.5 py-2 text-end sm:px-3">{{ t("Qty") }}</th>
            <th scope="col" class="px-1.5 py-2 text-end sm:px-3">{{ t("Rate") }}</th>
            <th scope="col" class="py-2 pe-1.5 text-end sm:pe-3">{{ t("Amount") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="line in invoice.lineItems" :key="line.id" class="border-b border-zinc-200 align-top">
              <td class="py-2.5 ps-1.5 wrap-anywhere sm:ps-3">
                <span class="block font-semibold">{{ line.name }}</span>
                <span v-if="line.description" class="text-xs text-zinc-600">{{ line.description }}</span>
              </td>
              <td class="px-1.5 py-2.5 text-end sm:px-3">{{ decimal(line.quantity, readerLanguage) }}</td>
              <td class="px-1.5 py-2.5 text-end sm:px-3"><bdi>{{ money(line.price, readerLanguage) }}</bdi></td>
              <td class="py-2.5 pe-1.5 text-end font-medium sm:pe-3"><bdi>{{ money(Math.round(line.price * line.quantity), readerLanguage) }}</bdi></td>
            </tr>
        </tbody>
      </table>

      <dl class="mt-4 ms-auto grid max-w-64 gap-1.5 tabular-nums">
        <div v-for="({ id, value }) in amounts" class="flex justify-between gap-3 px-1.5 last:mt-1 last:border-t last:border-zinc-200 last:pt-2 last:font-semibold sm:px-3" :key="id">
            <dt>{{ summaryLabel(t, id, invoice.taxRate, readerLanguage) }}</dt><dd><bdi dir="ltr">{{ money(value, readerLanguage) }}</bdi></dd>
          </div>
      </dl>
      <section v-if="invoice.notes" class="mt-7 border-t border-zinc-200 pt-3">
          <h3 class="text-xs font-semibold text-zinc-600">{{ t("Notes") }}</h3>
          <p dir="auto" class="mt-1 whitespace-pre-wrap wrap-anywhere text-zinc-700">{{ invoice.notes }}</p>
        </section>
    </article>
  </main>
  <ErrorPage v-else code="404" standalone />
</template>
