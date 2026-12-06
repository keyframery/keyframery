<script setup lang="ts">
import { MenuItem } from "@/components/keyframery/menu"

import type { MoveDeal } from "../crm-deal-stage"
import { fill } from "../crm-strings"
import type { Deal, DealStage } from "../data"
import { translate, useLanguage, useT } from "../i18n"

defineProps<{ deal: Deal; stages: DealStage[]; move: MoveDeal }>()
const t = useT()
const language = useLanguage()
</script>

<template>
  <template v-for="(stage) in stages.filter((stage) => stage.id !== deal.stageId)" :key="stage.id"><MenuItem :value="stage.id" :destructive='stage.kind === "lost"' @click="() => move(deal, stage)">
      {{ stage.kind === "won" ? t("Mark won") : stage.kind === "lost" ? t("Mark lost") : fill(t("Move to {stage}"), { stage: translate(language, stage.name) }) }}
    </MenuItem></template>
</template>
