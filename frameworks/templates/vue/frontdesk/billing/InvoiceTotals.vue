<script setup lang="ts">
import { computed } from "vue"

import type { Invoice } from "../data"
import { money } from "../format"
import { useLanguage } from "../i18n"
import { invoiceSummary } from "../invoice-pdf"
import { summaryLabel, usePeopleT } from "../people-strings"

const props = defineProps<{ invoice: Pick<Invoice, "subtotal" | "discount" | "taxRate" | "tax" | "total"> }>()
const readerLanguage = useLanguage()
const t = usePeopleT()
const amounts = computed(() => invoiceSummary(props.invoice))
</script>

<template>
  <dl class="grid gap-2.5 tabular-nums">
    <div v-for="({ id, value }, index) in amounts" :key="id" :class="index === amounts.length - 1 ? 'mt-1 flex justify-between gap-3 border-t border-border pt-3 font-semibold' : 'flex justify-between gap-3'">
        <dt :class="index === amounts.length - 1 ? undefined : 'text-muted-foreground'"><bdi>{{ summaryLabel(t, id, invoice.taxRate, readerLanguage) }}</bdi></dt>
        <dd><bdi dir="ltr">{{ money(value, readerLanguage) }}</bdi></dd>
      </div>
  </dl>
</template>
