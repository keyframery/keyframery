<script setup lang="ts">
import { computed } from "vue"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { type Channel, type Customer, type OrderLine } from "../data"
import { money, plural } from "../format"
import { CHANNEL_LABEL } from "../store"

defineOptions({ inheritAttrs: false })

const {
  customer,
  channel,
  lines,
  subtotal,
  shipping,
  total,
} = defineProps<{
  customer?: Customer
  channel: Channel
  lines: OrderLine[]
  subtotal: number
  shipping: { cost: number; method: string }
  total: number
}>()
const count = computed(() => lines.reduce((n, l) => n + l.quantity, 0))
</script>

<template>
  <Card class="h-fit lg:sticky lg:top-20">
    <CardHeader>
      <CardTitle>Summary</CardTitle>
      <CardDescription>{{ customer ? `${customer.name} · ${CHANNEL_LABEL[channel]}` : "No customer yet" }}</CardDescription>
    </CardHeader>
    <CardContent>
      <dl class="grid grid-cols-[1fr_auto] gap-x-6 gap-y-2.5 text-[13px] tabular-nums">
        <dt class="text-muted-foreground">{{ plural(count, "print") }}</dt>
        <dd class="text-end">{{ money(subtotal) }}</dd>
        <dt class="text-muted-foreground">{{ shipping.method }}</dt>
        <dd class="text-end">{{ shipping.cost ? money(shipping.cost) : "Free" }}</dd>
        <dt class="text-muted-foreground">VAT included (23%)</dt>
        <dd class="text-end">{{ money(Math.round((total * 23) / 123)) }}</dd>
        <div aria-hidden="true" class="col-span-2 my-0.5 border-t border-border" />
        <dt class="font-semibold">Total</dt>
        <dd class="text-end font-semibold">{{ money(total) }}</dd>
      </dl>
    </CardContent>
  </Card>
</template>
