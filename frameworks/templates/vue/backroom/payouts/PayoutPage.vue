<script setup lang="ts">
import { Download, Landmark } from "@lucide/vue"
import { computed } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import { ErrorPage } from "../errors"
import { date, day, money, plural, time } from "../format"
import { icon, InlineLink, pageStack, PageHeader, textNodes } from "../kit"
import { customerOf, payoutsOf, useStore } from "../store"
import PayoutBadge from "./PayoutBadge.vue"
import { exportPayouts, longDay } from "./payout-data"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ id: string }>()
const { state, toaster } = useStore()
const payout = computed(() => payoutsOf(state).find((entry) => entry.id === props.id))
const lines = computed(() => payout.value ? [...payout.value.lines].reverse() : [])
const charges = computed(() => lines.value.filter((line) => line.kind === "charge"))
const refunds = computed(() => lines.value.filter((line) => line.kind === "refund"))
const sentence = computed(() => {
  const entry = payout.value
  if (!entry) return ""
  if (entry.status === "scheduled") return `Goes out ${longDay(entry.initiatedAt)}, in the bank ${longDay(entry.arrivesAt)}. Still collecting payments.`
  if (entry.status === "in_transit") return `Sent ${longDay(entry.initiatedAt)} to ${entry.bank}, arriving ${longDay(entry.arrivesAt)}`
  return `Sent ${longDay(entry.initiatedAt)}, arrived ${longDay(entry.arrivesAt)} in ${entry.bank}`
})

function TakenAt({ at }: { at: string }) {
  return textNodes(day(at), ", ", time(at))
}

function download() {
  const entry = payout.value
  if (entry) exportPayouts(state, [entry], entry.id.replace("po-", ""), toaster)
}
</script>

<template>
  <div v-if="payout" :class="pageStack">
    <PageHeader :back="{ to: '/payouts', label: 'Back to payouts' }" :description="sentence">
      <template #title><span class="tabular-nums">{{ money(payout.amount) }}</span></template>
      <template #badges><PayoutBadge :status="payout.status" /></template>
      <template #actions><Button @click="download"><Download v-bind="icon" />Export</Button></template>
    </PageHeader>

    <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_320px]">
      <Card class="min-w-0 gap-3 self-start">
        <CardHeader>
          <CardTitle>Payments and refunds</CardTitle>
          <CardDescription>{{ (payout.from ? `Taken from ${date(payout.from)}` : "Taken since the shop opened") + (payout.to ? ` to ${date(Date.parse(payout.to) - 1)}` : " until it goes out") }}</CardDescription>
        </CardHeader>
        <CardContent class="overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
          <Table v-if="lines.length" aria-label="Payments and refunds in this payout" class="w-full min-w-[620px]">
            <TableHeader>
              <TableRow>
                <TableHead class="text-start">Order</TableHead>
                <TableHead class="text-start">Customer</TableHead>
                <TableHead class="text-start">Taken</TableHead>
                <TableHead class="text-end">Amount</TableHead>
                <TableHead class="text-end">Fee</TableHead>
                <TableHead class="text-end">Net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="line in lines" :key="line.id">
                <TableCell>
                  <span class="flex items-center gap-2">
                    <InlineLink :to="`/orders/${line.orderNumber}`" :label="`Order ${line.orderNumber}`" class="tabular-nums">#{{ line.orderNumber }}</InlineLink>
                    <Badge v-if="line.kind === 'refund'" variant="outline">Refund</Badge>
                  </span>
                </TableCell>
                <TableCell class="text-muted-foreground">{{ customerOf(state, line.customerId)?.name }}</TableCell>
                <TableCell class="text-muted-foreground tabular-nums"><TakenAt :at="line.at" /></TableCell>
                <TableCell class="text-end tabular-nums">{{ line.gross < 0 ? `−${money(-line.gross)}` : money(line.gross) }}</TableCell>
                <TableCell class="text-end text-muted-foreground tabular-nums">{{ line.fee ? `−${money(line.fee)}` : money(0) }}</TableCell>
                <TableCell class="text-end font-medium tabular-nums">{{ line.net < 0 ? `−${money(-line.net)}` : money(line.net) }}</TableCell>
              </TableRow>
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell :colspan="3" class="font-medium">{{ plural(payout.lines.length, "line") }}</TableCell>
                <TableCell class="text-end tabular-nums">{{ money(payout.charges - payout.refunds) }}</TableCell>
                <TableCell class="text-end text-muted-foreground tabular-nums">−{{ money(payout.fees) }}</TableCell>
                <TableCell class="text-end font-semibold tabular-nums">{{ money(payout.amount) }}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
          <p v-else class="px-3 py-6 text-[13px] text-muted-foreground">No card payments yet. They show here as they come in.</p>
        </CardContent>
      </Card>

      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card>
          <CardHeader><CardTitle>Summary</CardTitle></CardHeader>
          <CardContent>
            <dl class="grid grid-cols-[1fr_auto] gap-x-6 gap-y-2.5 text-[13px] tabular-nums">
              <dt class="text-muted-foreground">Payments ({{ charges.length }})</dt>
              <dd class="text-end">{{ money(payout.charges) }}</dd>
              <dt class="text-muted-foreground">Refunds ({{ refunds.length }})</dt>
              <dd class="text-end">{{ payout.refunds ? `−${money(payout.refunds)}` : money(0) }}</dd>
              <dt class="text-muted-foreground">Card fees (1.5% + €0.25)</dt>
              <dd class="text-end">−{{ money(payout.fees) }}</dd>
              <div aria-hidden="true" class="col-span-2 my-0.5 border-t border-border" />
              <dt class="font-semibold">{{ payout.status === "scheduled" ? "Payout so far" : "Payout" }}</dt>
              <dd class="text-end font-semibold">{{ money(payout.amount) }}</dd>
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Bank account</CardTitle></CardHeader>
          <CardContent class="flex items-center gap-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-[10px] bg-muted text-muted-foreground">
              <Landmark v-bind="icon" />
            </span>
            <span class="flex min-w-0 flex-col gap-0.5">
              <span class="text-[13px] font-medium">{{ payout.bank }}</span>
              <span class="truncate text-[12px] text-muted-foreground">{{ state.settings.legalName }}, EUR</span>
            </span>
          </CardContent>
        </Card>
      </div>
    </div>
  </div>
  <ErrorPage v-else code="404" />
</template>
