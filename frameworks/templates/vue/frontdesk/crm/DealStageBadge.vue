<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"

import type { DealStage } from "../data"
import { translate, useLanguage, useT } from "../i18n"

defineProps<{ stage?: DealStage }>()
const t = useT()
const language = useLanguage()
</script>

<template>
  <span v-if="!stage" class="text-muted-foreground">{{ t("Unassigned") }}</span>
  <Badge v-else variant="outline" class="whitespace-nowrap">
      <span aria-hidden class="size-1.5 shrink-0 rounded-full" :style="{ background: stage.color }"></span>
      {{ translate(language, stage.name) }}
    </Badge>
</template>
