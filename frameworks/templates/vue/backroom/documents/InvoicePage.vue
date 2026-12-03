<script setup lang="ts">
import { computed } from "vue"

import { ErrorPage } from "../errors"
import { storeSlug } from "../export"
import { PdfDocument } from "../pdf"
import { customerOf, orderByNumber, useStore } from "../store"
import DocumentFrame from "./DocumentFrame.vue"
import DocumentSwitch from "./DocumentSwitch.vue"
import InvoiceSheet from "./InvoiceSheet.vue"
import { downloadPdf, invoiceNumber, invoicePage } from "./document-data"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ number: number }>()
const { state, toaster } = useStore()
const order = computed(() => Number.isFinite(props.number) ? orderByNumber(state, props.number) : undefined)
const customer = computed(() => order.value && customerOf(state, order.value.customerId))

async function download() {
  const current = order.value
  if (!current) return
  const doc = new PdfDocument(`Invoice ${invoiceNumber(current)}`)
  invoicePage(doc, state, current, customer.value)
  downloadPdf(`${storeSlug(state)}-invoice-${current.number}.pdf`, doc.save(), toaster)
}
</script>

<template>
  <DocumentFrame
    v-if="order"
    :title="`Invoice ${invoiceNumber(order)}`"
    :back="{ to: `/orders/${order.number}`, label: `Back to order ${order.number}` }"
    :on-download="download"
  >
    <template #switcher><DocumentSwitch :order="order" current="invoice" /></template>
    <InvoiceSheet :state="state" :order="order" :customer="customer" />
  </DocumentFrame>
  <ErrorPage v-else code="404" standalone />
</template>
