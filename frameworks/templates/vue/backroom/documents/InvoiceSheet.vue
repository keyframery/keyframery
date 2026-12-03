<script setup lang="ts">
import { computed } from "vue"

import { cn } from "@/lib/utils"

import type { Customer, Order } from "../data"
import { date, money } from "../format"
import type { State } from "../store"
import Paper from "./Paper.vue"
import PaperField from "./PaperField.vue"
import { addressLines, IBAN, invoiceNumber, muted, paymentNote, rule } from "./document-data"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ state: State; order: Order; customer?: Customer }>()
const note = computed(() => paymentNote(props.order))
const settings = computed(() => props.state.settings)
const balance = computed(() => props.order.payment === "pending" && props.order.status !== "cancelled" ? props.order.total : 0)
</script>

<template>
  <Paper :label="`Invoice ${invoiceNumber(order)}`">
    <div class="flex flex-wrap items-start justify-between gap-6">
      <div class="flex flex-col gap-0.5">
        <span class="text-[17px] leading-tight font-semibold tracking-tight">{{ settings.name }}</span>
        <span :class="muted">{{ settings.legalName }}</span>
        <span v-for="line in addressLines(settings.address)" :key="line" :class="muted">{{ line }}</span>
        <span :class="muted">{{ settings.email }} · {{ settings.phone }}</span>
      </div>
      <div class="flex flex-col items-start gap-1 sm:items-end sm:text-end">
        <span class="text-[24px] leading-none font-semibold tracking-tight">Invoice</span>
        <span class="mt-1 font-medium tabular-nums">{{ invoiceNumber(order) }}</span>
        <span :class="cn('tabular-nums', muted)">Issued {{ date(order.createdAt) }}</span>
        <span :class="cn('tabular-nums', muted)">Order #{{ order.number }}</span>
      </div>
    </div>

    <div :class="cn('mt-8 grid gap-6 border-t pt-6 sm:grid-cols-3', rule)">
      <PaperField label="Bill to">
        <span class="font-medium">{{ customer?.name ?? "Customer" }}</span>
        <span v-if="customer?.company">{{ customer.company }}</span>
        <template v-if="customer">
          <span v-for="line in addressLines(customer.address)" :key="line">{{ line }}</span>
          <span :class="muted">{{ customer.email }}</span>
        </template>
      </PaperField>
      <PaperField label="Ship to">
        <span class="font-medium">{{ customer?.name ?? "Customer" }}</span>
        <span v-for="line in addressLines(order.address)" :key="line">{{ line }}</span>
        <span :class="muted">{{ order.shippingMethod }}</span>
      </PaperField>
      <PaperField :label="note.label === 'Payment due' ? 'Payment' : 'Status'">
        <span class="font-medium">{{ note.label }}</span>
        <span :class="muted">{{ note.detail }}</span>
      </PaperField>
    </div>

    <table class="mt-8 w-full border-collapse tabular-nums" aria-label="Items">
      <thead>
        <tr :class="cn('border-b text-[10.5px] tracking-wide uppercase', rule, muted)">
          <th class="pb-2 text-start font-medium">Item</th>
          <th class="w-12 pb-2 text-end font-medium">Qty</th>
          <th class="w-20 pb-2 text-end font-medium">Price</th>
          <th class="w-24 pb-2 text-end font-medium">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="line in order.lines" :key="line.variantId" :class="cn('border-b align-top', rule)">
          <td class="py-2.5 pe-3">
            <span class="block font-medium">{{ line.name }}</span>
            <span :class="cn('block', muted)">{{ line.variantTitle }}</span>
          </td>
          <td class="py-2.5 text-end">{{ line.quantity }}</td>
          <td class="py-2.5 text-end">{{ money(line.price) }}</td>
          <td class="py-2.5 text-end">{{ money(line.price * line.quantity) }}</td>
        </tr>
      </tbody>
    </table>

    <dl class="mt-4 ms-auto grid w-full max-w-[280px] grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 tabular-nums">
      <dt :class="muted">Subtotal</dt>
      <dd class="text-end">{{ money(order.subtotal) }}</dd>
      <template v-if="order.discount > 0">
        <dt :class="muted">Discount{{ order.discountCode ? ` (${order.discountCode})` : "" }}</dt>
        <dd class="text-end">−{{ money(order.discount) }}</dd>
      </template>
      <dt :class="muted">Shipping</dt>
      <dd class="text-end">{{ money(order.shipping) }}</dd>
      <div aria-hidden="true" :class="cn('col-span-2 my-0.5 border-t', rule)" />
      <dt class="font-semibold">Total</dt>
      <dd class="text-end font-semibold">{{ money(order.total) }}</dd>
      <dt :class="muted">Includes VAT at 23%</dt>
      <dd :class="cn('text-end', muted)">{{ money(order.tax) }}</dd>
      <template v-if="order.refunded > 0">
        <dt :class="muted">Refunded</dt>
        <dd class="text-end">−{{ money(order.refunded) }}</dd>
      </template>
      <dt class="font-medium">{{ balance ? "Balance due" : "Amount paid" }}</dt>
      <dd class="text-end font-medium">{{ money(balance || (order.status === "cancelled" ? 0 : order.total - order.refunded)) }}</dd>
    </dl>

    <div :class="cn('mt-auto flex flex-col gap-1 border-t pt-5', rule, muted)">
      <span v-if="balance > 0">Please pay by bank transfer to {{ settings.legalName }}, IBAN {{ IBAN }}, quoting {{ invoiceNumber(order) }}.</span>
      <span v-else>Thank you for your order.</span>
      <span>{{ settings.legalName }} · VAT {{ settings.vatNumber }} · Registered in Ireland</span>
    </div>
  </Paper>
</template>
