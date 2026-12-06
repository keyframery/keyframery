<script setup lang="ts">
import { Empty, EmptyHeader, EmptyTitle } from "@/components/keyframery/empty"
import { InlineLink } from "../kit"
import type { VNode } from "vue"

type RelatedRow = { id: string; title: string; to: string; description?: string; detail?: string | VNode }
defineProps<{ rows: RelatedRow[]; empty: string }>()
</script>

<template>
  <Empty v-if="!rows.length" class="min-h-24 py-6"><EmptyHeader><EmptyTitle>{{ empty }}</EmptyTitle></EmptyHeader></Empty>
  <ul v-else role="list" class="divide-y divide-border text-[13px]">
      <template v-for="(row) in rows" :key="row.id"><li class="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
          <div class="min-w-0">
            <InlineLink :to="row.to" class="max-w-full whitespace-normal text-start [overflow-wrap:anywhere]">{{ row.title }}</InlineLink>
            <template v-if="row.description"><p class="mt-0.5 text-[12px] text-muted-foreground">{{ row.description }}</p></template>
          </div>
          <template v-if="row.detail"><span class="shrink-0 text-[12px] text-muted-foreground tabular-nums"><template v-if="typeof row.detail === 'string'">{{ row.detail }}</template><component v-else :is="row.detail" /></span></template>
        </li></template>
    </ul>
</template>
