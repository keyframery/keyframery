<script setup lang="ts">
import { computed } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"

import { date, money } from "../format"
import { useLanguage } from "../i18n"
import { InlineLink } from "../kit"
import { invoiceStatuses, usePeopleT } from "../people-strings"
import { useStore } from "../store"

const props = defineProps<{ companyId: string }>()
const { state } = useStore()
const t = usePeopleT()
const readerLanguage = useLanguage()
const invoices = computed(() => state.invoices.filter((row) => row.companyId === props.companyId).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)).slice(0, 5))
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Recent invoices") }}</CardTitle>
    </CardHeader>
    <CardContent>
      <template v-if="invoices.length"><ul class="divide-y divide-border">
          <li v-for="invoice in invoices" :key="invoice.id" class="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <InlineLink :to="`/billing/invoices/${invoice.id}`"><bdi>{{ invoice.number }}</bdi></InlineLink>
              <bdi class="text-muted-foreground">{{ date(invoice.issuedAt, readerLanguage) }}</bdi>
              <Badge class="ms-auto" :variant="invoice.status === 'paid' ? 'success' : invoice.status === 'overdue' ? 'destructive' : invoice.status === 'draft' ? 'outline' : 'secondary'">
                {{ t(invoiceStatuses[invoice.status]) }}
              </Badge>
              <bdi dir="ltr" class="w-24 text-end font-medium tabular-nums">{{ money(invoice.total, readerLanguage) }}</bdi>
            </li>
        </ul></template><template v-else><p class="text-muted-foreground">{{ t("No invoices for this customer yet.") }}</p></template>
    </CardContent>
  </Card>
</template>
