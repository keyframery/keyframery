<script setup lang="ts">
import { computed, type VNodeChild } from "vue"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"

import { usePeopleT } from "../people-strings"

const props = defineProps<{ title: string; items: [string, VNodeChild][]; empty?: string }>()
const t = usePeopleT()
const present = computed(() => props.items.filter(([, value]) => value))
</script>

<template>
  <Card class="gap-3">
    <CardHeader>
      <CardTitle>
        <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
        {{ title }}
      </CardTitle>
    </CardHeader>
    <CardContent>
      <dl v-if="present.length" class="divide-y divide-border/70">
        <div v-for="([label, value], index) in present" :key="`${label}-${index}`"
          class="grid gap-0.5 py-3 first:pt-0 last:pb-0 sm:grid-cols-[8.25rem_minmax(0,1fr)] sm:gap-3">
          <dt class="text-xs/5 text-muted-foreground">{{ label }}</dt>
          <dd class="min-w-0 text-[13px]/5 wrap-anywhere">
            <template v-if="typeof value === 'string'">{{ value }}</template>
            <component :is="() => value" v-else />
          </dd>
        </div>
      </dl>
      <p v-else class="text-[13px] text-muted-foreground">{{ empty ?? t("No details available.") }}</p>
    </CardContent>
  </Card>
</template>
