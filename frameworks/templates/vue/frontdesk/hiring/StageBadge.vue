<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"

import type { CandidateStage } from "../data"
import { useT } from "../i18n"
import { stageColor, stageName } from "./hiring-data"

defineProps<{ stage: CandidateStage }>()
const t = useT()
</script>

<template>
  <Badge variant="outline" class="whitespace-nowrap">
    <span aria-hidden="true" class="size-1.5 shrink-0 rounded-full" :style="{ background: stageColor[stage] }" />{{ t(stageName(stage)) }}
  </Badge>
</template>
