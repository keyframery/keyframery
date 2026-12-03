<script setup lang="ts">
import { computed } from "vue"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Item } from "@/components/keyframery/item"
import { Skeleton } from "@/components/keyframery/skeleton"
import { Sparkline } from "@/components/keyframery/sparkline"

import { moneyWhole, plural } from "../format"
import { linkProps, useRouter } from "../router"
import { type overview, type Period } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ rows: ReturnType<typeof overview>["bestSellers"]; labels: string[]; period: Period; loading: boolean }>()
const router = useRouter()

/* Group daily bars into about ten points so small sales still read as a chart. */
const step = computed(() => Math.max(1, Math.ceil(props.labels.length / 10)))
const barLabels = computed(() => props.labels.filter((_, i) => i % step.value === 0))
const barPeriod = computed(() => {
  const unit = props.period === 90 ? "week" : "day"
  return step.value > 1 ? `${step.value} ${unit}s` : unit
})
const grouped = (values: number[]) => Array.from({ length: Math.ceil(values.length / step.value) }, (_, i) => (
  values.slice(i * step.value, (i + 1) * step.value).reduce((a, b) => a + b, 0)
))
const formatUnits = (v: number) => plural(v, "unit")
</script>

<template>
  <Card class="min-w-0">
    <CardHeader>
      <CardTitle>Best sellers</CardTitle>
      <CardDescription>Prints by units sold, last {{ period }} days</CardDescription>
    </CardHeader>
    <CardContent class="px-[calc(var(--card-padding,1.25rem)-0.5rem)]">
      <ol class="flex flex-col" aria-label="Best sellers">
        <li v-for="(row, i) in rows" :key="row.product.id">
          <Item size="sm" class="gap-3 rounded-[10px] px-2 py-2">
            <template v-if="router.exists(`/products/${row.product.id}`)" #render="{ props: item, children }">
              <a @click="linkProps(router, `/products/${row.product.id}`).onClick($event)" v-bind="item" :href="router.href(`/products/${row.product.id}`)" :aria-label="`${row.product.name}, ${plural(row.units, 'unit')}`"><component :is="children" /></a>
            </template>
            <template #default>
              <span class="w-3 shrink-0 text-center text-[12px] text-muted-foreground tabular-nums">{{ i + 1 }}</span>
              <img :src="row.product.photo" alt="" class="size-10 shrink-0 rounded-[9px] object-cover shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)]" />
              <span class="flex min-w-0 flex-1 flex-col gap-1">
                <span class="truncate text-[13px] leading-none font-medium">{{ row.product.name }}</span>
                <span class="truncate text-[12px] leading-none text-muted-foreground tabular-nums">
                  <Skeleton v-if="loading" class="h-3 w-16" />
                  <template v-else>{{ plural(row.units, 'unit') }} · {{ moneyWhole(row.revenue) }}</template>
                </span>
              </span>
              <span class="w-24 shrink-0">
                <Sparkline
                  v-if="!loading"
                  type="bar"
                  :data="grouped(row.perBucket)"
                  :labels="barLabels"
                  :label="`${row.product.name}, units per ${barPeriod}`"
                  :period="`last ${period} days`"
                  :format-value="formatUnits"
                  class="[--sparkline-height:1.75rem]"
                />
              </span>
            </template>
          </Item>
        </li>
      </ol>
    </CardContent>
  </Card>
</template>
