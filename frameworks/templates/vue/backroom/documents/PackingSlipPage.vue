<script setup lang="ts">
import { computed } from "vue"

import type { Order } from "../data"
import { ErrorPage } from "../errors"
import { storeSlug } from "../export"
import { plural } from "../format"
import { PdfDocument } from "../pdf"
import { customerOf, orderByNumber, useStore } from "../store"
import DocumentFrame from "./DocumentFrame.vue"
import DocumentSwitch from "./DocumentSwitch.vue"
import PackingSlipSheet from "./PackingSlipSheet.vue"
import { downloadPdf, packingSlipPage } from "./document-data"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ numbers: number[] }>()
const { state, toaster } = useStore()
const orders = computed(() => props.numbers.map((number) => orderByNumber(state, number)).filter((order): order is Order => !!order))
const single = computed(() => props.numbers.length === 1 ? orders.value[0] : null)

async function download() {
  const list = orders.value
  const order = single.value
  const doc = new PdfDocument(order ? `Packing slip #${order.number}` : `Packing slips, ${list.length} orders`)
  for (const line of list) await packingSlipPage(doc, state, line, customerOf(state, line.customerId))
  downloadPdf(`${storeSlug(state)}-packing-slip${order ? `-${order.number}` : `s-${list.length}-orders`}.pdf`, doc.save(), toaster)
}
</script>

<template>
  <DocumentFrame
    v-if="orders.length"
    :title="single ? `Packing slip · #${single.number}` : `Packing slips · ${plural(orders.length, 'order')}`"
    :back="single ? { to: `/orders/${single.number}`, label: `Back to order ${single.number}` } : { to: '/orders', label: 'Back to orders' }"
    :on-download="download"
  >
    <template #switcher><DocumentSwitch v-if="single" :order="single" current="packing-slip" /></template>
    <PackingSlipSheet v-for="order in orders" :key="order.number" :state="state" :order="order" :customer="customerOf(state, order.customerId)" />
  </DocumentFrame>
  <ErrorPage v-else code="404" standalone />
</template>
