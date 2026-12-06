<script setup lang="ts">
import { LayoutGrid } from "@lucide/vue"

import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"

import { useT } from "../i18n"
import { icon } from "../kit"

defineOptions({ inheritAttrs: false })
defineProps<{ title: string }>()
const t = useT()
</script>

<template>
  <Empty class="min-h-56 rounded-[14px] border border-dashed border-border">
    <EmptyHeader>
      <EmptyMedia variant="icon"><LayoutGrid v-bind="icon" /></EmptyMedia>
      <EmptyTitle>{{ t("This page is in preparation.") }}</EmptyTitle>
    </EmptyHeader>
  </Empty>
</template>
