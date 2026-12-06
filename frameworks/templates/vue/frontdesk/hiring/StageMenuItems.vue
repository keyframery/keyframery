<script setup lang="ts">
import { MenuItem } from "@/components/keyframery/menu"

import { candidateStages, type Candidate } from "../data"
import { useT } from "../i18n"
import { fill } from "../team-strings"
import { stageName, type MoveCandidate } from "./hiring-data"

defineProps<{ candidate: Candidate; move: MoveCandidate }>()
const t = useT()
</script>

<template>
  <MenuItem v-for="stage in candidateStages.filter((row) => row.id !== candidate.stage)" :key="stage.id" :value="stage.id"
    :destructive="stage.id === 'rejected'" @click="move(candidate, stage.id)">
    {{ stage.id === "rejected" ? t("Reject") : fill(t("Move to {stage}"), { stage: t(stageName(stage.id)) }) }}
  </MenuItem>
</template>
