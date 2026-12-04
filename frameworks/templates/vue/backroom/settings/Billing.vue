<script setup lang="ts">
import { ref } from "vue"
import { CreditCard, Download } from "@lucide/vue"
import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Meter, MeterIndicator, MeterTrack } from "@/components/keyframery/meter"
import { Radio, RadioGroup } from "@/components/keyframery/radio"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"
import { date, money } from "../format"
import { csvCell, downloadText, icon } from "../kit"
import { useStore } from "../store"
import CardDialog from "./CardDialog.vue"

defineOptions({ inheritAttrs: false })
const PLANS = [
  { name: "Starter", price: 1900, seats: 2, hint: "2 staff seats, 300 orders a month" },
  { name: "Growth", price: 4900, seats: 8, hint: "8 staff seats, 1,000 orders a month" },
  { name: "Studio", price: 9900, seats: 20, hint: "20 staff seats, unlimited orders, priority support" },
]

const { state, actions } = useStore()
const choosing = ref(false)
const plan = ref(state.plan.name)
const card = ref(false)

function choosePlan() {
  plan.value = state.plan.name
  choosing.value = true
}

function changePlan() {
  const choice = PLANS.find((item) => item.name === plan.value)
  if (choice) actions.changePlan(choice.name, choice.price, choice.seats)
}

function download(id: string, at: string, amount: number) {
  const s = state.settings
  const text = [
    ["Invoice", id],
    ["Date", date(at)],
    ["Billed to", s.legalName],
    ["Address", `${s.address.line1}, ${s.address.city} ${s.address.postcode}, ${s.address.country}`],
    ["VAT number", s.vatNumber],
    ["Description", `Backroom ${state.plan.name} plan, one month`],
    ["Amount (EUR)", (amount / 100).toFixed(2)],
    ["Paid with", `${state.account.card.brand} ending ${state.account.card.last4}`],
  ]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n")
  downloadText(`${id}.csv`, text + "\r\n")
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ state.plan.name }} plan</CardTitle>
      <CardDescription>{{ money(state.plan.price) }} a month · renews {{ date(state.plan.renews) }}</CardDescription>
      <CardAction>
        <Button @click="choosePlan">Change plan</Button>
      </CardAction>
    </CardHeader>
    <CardContent class="grid gap-4 sm:grid-cols-3">
      <Meter v-for="u in state.plan.usage" :key="u.label" :value="Math.min(u.used, u.limit)" :max="u.limit" :aria-label="u.label" class="flex flex-col gap-2">
        <span class="flex w-full justify-between gap-2 text-[12px]">
          <span class="font-medium">{{ u.label }}</span>
          <span class="text-muted-foreground tabular-nums">{{ `${u.used}${u.unit ? ` ${u.unit}` : ""} of ${u.limit}${u.unit ? ` ${u.unit}` : ""}` }}</span>
        </span>
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      </Meter>
    </CardContent>
  </Card>
  <Card>
    <CardHeader>
      <CardTitle>Payment method</CardTitle>
      <CardDescription>The plan is charged to this card each month.</CardDescription>
      <CardAction>
        <Button @click="card = true">Replace card</Button>
      </CardAction>
    </CardHeader>
    <CardContent>
      <div class="flex items-center gap-3 text-[13px]">
        <span class="grid size-10 place-items-center rounded-[10px] bg-muted">
          <CreditCard v-bind="icon" />
        </span>
        <span class="flex flex-col gap-0.5">
          <span class="font-medium">{{ state.account.card.brand }} ending {{ state.account.card.last4 }}</span>
          <span class="text-[12px] text-muted-foreground">Expires {{ state.account.card.expiry }}</span>
        </span>
      </div>
    </CardContent>
  </Card>
  <Card class="gap-3">
    <CardHeader>
      <CardTitle>Invoices</CardTitle>
      <CardDescription>Each one shows your VAT number, for your accountant.</CardDescription>
    </CardHeader>
    <CardContent class="overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
      <Table aria-label="Invoices" class="w-full min-w-[480px]">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">Invoice</TableHead>
            <TableHead class="text-start">Date</TableHead>
            <TableHead class="text-start">Status</TableHead>
            <TableHead class="text-end">Amount</TableHead>
            <TableHead class="w-16 text-end">
              <span class="sr-only">Download</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="inv in state.invoices" :key="inv.id">
            <TableCell class="font-medium tabular-nums">{{ inv.id }}</TableCell>
            <TableCell class="text-muted-foreground">{{ date(inv.date) }}</TableCell>
            <TableCell>
              <Badge :variant="inv.status === 'paid' ? 'secondary' : 'outline'">{{ inv.status === "paid" ? "Paid" : "Due" }}</Badge>
            </TableCell>
            <TableCell class="text-end tabular-nums">{{ money(inv.amount) }}</TableCell>
            <TableCell class="text-end">
              <Button size="icon-sm" variant="ghost" :aria-label="`Download ${inv.id}`" @click="download(inv.id, inv.date, inv.amount)">
                <Download v-bind="icon" />
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </CardContent>
  </Card>
  <Dialog v-model:open="choosing">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:500px]">
      <div class="flex flex-col gap-5">
        <DialogHeader>
          <DialogTitle>Change plan</DialogTitle>
          <DialogDescription>The new price starts on your next bill. Nothing is charged today.</DialogDescription>
        </DialogHeader>
        <RadioGroup aria-label="Plan" :value="plan" @value-change="(value) => { if (typeof value === 'string') plan = value }" class="flex flex-col gap-2">
          <label
            v-for="p in PLANS"
            :key="p.name"
            :data-disabled="p.seats < state.team.length ? '' : undefined"
            class="flex cursor-pointer items-start gap-3 rounded-[12px] p-3 text-[13px] shadow-[inset_0_0_0_1px_var(--border)] has-data-checked:shadow-[inset_0_0_0_1.5px_var(--foreground)] data-disabled:cursor-not-allowed data-disabled:opacity-50"
          >
            <Radio :value="p.name" :disabled="p.seats < state.team.length" class="mt-0.5" />
            <span class="flex flex-1 flex-col gap-0.5">
              <span class="font-medium">{{ p.name }}</span>
              <span class="text-[12px] text-muted-foreground">{{ p.seats < state.team.length ? `Your team of ${state.team.length} needs more seats.` : p.hint }}</span>
            </span>
            <span class="font-medium tabular-nums">{{ money(p.price) }}/mo</span>
          </label>
        </RadioGroup>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <DialogClose
            variant="primary"
            :disabled="plan === state.plan.name"
            :data-agent-confirm="`Changes the store's plan to ${plan}`"
            @click="changePlan"
          >Switch to {{ plan }}</DialogClose>
        </DialogFooter>
      </div>
    </DialogContent>
  </Dialog>
  <CardDialog :open="card" @close="card = false" />
</template>
