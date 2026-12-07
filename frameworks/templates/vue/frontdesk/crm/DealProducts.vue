<script setup lang="ts">
import { computed } from "vue"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/keyframery/empty"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import type { Deal } from "../data"
import { count, money } from "../format"
import { useLanguage, useT } from "../i18n"
import { useStore } from "../store"

const props = defineProps<{ deal: Deal }>()
const readerLanguage = useLanguage()
const { state } = useStore()
const t = useT()
const productsTotal = computed(() => props.deal.lineItems.reduce((total, item) => total + item.price * item.quantity, 0))
</script>

<template>
  <Card>
      <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Products") }}</CardTitle></CardHeader>
      <CardContent>
        <template v-if="deal.lineItems.length"><Table :aria-label='t("Deal products")' class="w-full">
            <TableHeader>
              <TableRow>
                <TableHead class="ps-0">{{ t("Product") }}</TableHead>
                <TableHead class="text-end">{{ t("Qty") }}</TableHead>
                <TableHead class="hidden text-end sm:table-cell">{{ t("Unit price") }}</TableHead>
                <TableHead class="pe-0 text-end">{{ t("Amount") }}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-for="(item) in deal.lineItems" :key="item.id"><TableRow>
                  <TableCell class="ps-0 whitespace-normal">
                    <div class="font-medium wrap-anywhere">{{ item.name }}</div>
                    <template v-if="item.planId"><div class="text-xs text-muted-foreground">{{ state.plans.find((plan) => plan.id === item.planId)?.name }}</div></template>
                  </TableCell>
                  <TableCell class="text-end tabular-nums">{{ count(item.quantity, readerLanguage) }}</TableCell>
                  <TableCell class="hidden text-end tabular-nums text-muted-foreground sm:table-cell">{{ money(item.price, readerLanguage) }}</TableCell>
                  <TableCell class="pe-0 text-end tabular-nums">{{ money(item.price * item.quantity, readerLanguage) }}</TableCell>
                </TableRow></template>
            </TableBody>
            <TableFooter>
              <TableRow class="bg-transparent">
                <TableCell class="ps-0 font-medium">{{ t("Products total") }}</TableCell>
                <TableCell />
                <TableCell class="hidden sm:table-cell" />
                <TableCell class="pe-0 text-end font-semibold tabular-nums">{{ money(productsTotal, readerLanguage) }}</TableCell>
              </TableRow>
            </TableFooter>
          </Table></template><template v-else><Empty class="min-h-28">
            <EmptyHeader><EmptyTitle>{{ t("No products on this deal") }}</EmptyTitle></EmptyHeader>
          </Empty></template>
      </CardContent>
    </Card>
</template>
