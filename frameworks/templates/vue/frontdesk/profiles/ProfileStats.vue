<script setup lang="ts">
import type { Component } from "vue"
import { Roll, Stat, StatComparison, StatGroup, StatIcon, StatLabel, StatValue } from "@/components/keyframery/stat"

defineProps<{ label: string; columns?: number; items: { label: string; value: number; format: (value: number) => string; detail: string; icon?: Component }[] }>()
</script>

<template>
  <StatGroup :aria-label="label" :grid-class-name="items.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'"
    :style="columns ? { '--stat-group-columns': columns } : undefined">
    <Stat v-for="item in items" :key="item.label" :label="item.label" :value="item.value" :format-value="item.format" class="[--stat-padding:0.875rem] sm:[--stat-padding:1.25rem]">
      <StatLabel />
      <StatIcon v-if="item.icon" class="hidden sm:grid"><component :is="item.icon" aria-hidden="true" /></StatIcon>
      <StatValue v-slot="{ state }" class="text-[24px] sm:text-[28px]"><bdi dir="ltr"><Roll :text="state.text" /></bdi></StatValue>
      <StatComparison class="whitespace-normal">{{ item.detail }}</StatComparison>
    </Stat>
  </StatGroup>
</template>
