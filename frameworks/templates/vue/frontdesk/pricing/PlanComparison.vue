<script setup lang="ts">
import { Check, Minus } from "@lucide/vue"
import { computed } from "vue"

import { Card } from "@/components/keyframery/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import type { Plan } from "../data/billing"
import { count } from "../format"
import { translate, useLanguage, useT } from "../i18n"
import { icon } from "../kit"

const props = defineProps<{ plans: Plan[] }>()
const language = useLanguage()
const t = useT()
const inherits = "Everything in "
const headerClass = "h-10 px-2 text-center whitespace-normal wrap-anywhere sm:px-4"
const labelClass = "h-10 px-2 text-start whitespace-normal sm:px-4"

function includedFeatures(plan: Plan, visited = new Set<string>()): Set<string> {
  if (visited.has(plan.id)) return new Set()
  visited.add(plan.id)
  const features = new Set<string>()
  for (const label of plan.features) {
    const parent = label.startsWith(inherits) && props.plans.find(({ name }) => name === label.slice(inherits.length))
    if (!parent) {
      features.add(label)
      continue
    }
    for (const feature of includedFeatures(parent, visited)) features.add(feature)
  }
  return features
}

const byPlan = computed(() => props.plans.map((plan) => includedFeatures(plan)))
const features = computed(() => [...new Set(byPlan.value.flatMap((items) => [...items]))])
</script>

<template>
  <section aria-labelledby="fd-plan-comparison">
    <h2 id="fd-plan-comparison" class="mb-3 text-lg font-semibold tracking-tight">{{ t("Compare plans") }}</h2>
    <Card class="min-w-0 gap-0 overflow-hidden p-0">
      <Table aria-labelledby="fd-plan-comparison" class="table-fixed max-sm:text-xs">
        <TableHeader class="bg-muted/50">
          <TableRow>
            <TableHead scope="col" :class="[labelClass, 'w-[43%] sm:w-[40%]']">{{ t("Feature") }}</TableHead>
            <TableHead v-for="{ id, name } in plans" :key="id" scope="col" :class="headerClass">{{ name }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableHead scope="row" :class="[labelClass, 'font-normal text-foreground']">{{ t("Team seats") }}</TableHead>
            <TableCell v-for="{ id, seats } in plans" :key="id" class="px-1 text-center"><bdi>{{ count(seats, language) }}</bdi></TableCell>
          </TableRow>
          <TableRow>
            <TableHead scope="row" :class="[labelClass, 'font-normal text-foreground']">{{ t("Storage allowance") }}</TableHead>
            <TableCell v-for="{ id, storageGb } in plans" :key="id" class="px-1 text-center whitespace-normal">{{ t("{amount} GB").replace("{amount}", count(storageGb, language)) }}</TableCell>
          </TableRow>
          <TableRow v-for="feature in features" :key="feature">
            <TableHead scope="row" :class="[labelClass, 'font-normal text-foreground']">{{ translate(language, feature) }}</TableHead>
            <TableCell v-for="({ id }, index) in plans" :key="id" class="px-1 text-center">
              <Check v-if="byPlan[index].has(feature)" v-bind="icon" class="mx-auto text-[#3c6c5d] dark:text-[#a4cbbb]" />
              <Minus v-else v-bind="icon" class="mx-auto text-muted-foreground" />
              <span class="sr-only">{{ t(byPlan[index].has(feature) ? "Included" : "Unavailable") }}</span>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </Card>
  </section>
</template>
