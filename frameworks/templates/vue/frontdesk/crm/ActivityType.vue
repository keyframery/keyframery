<script setup lang="ts">
import { computed } from "vue"

import { Badge } from "@/components/keyframery/badge"

import { activityTypes } from "../crm-activity"
import type { Activity } from "../data"
import { useT } from "../i18n"
import { icon } from "../kit"

const props = defineProps<{ type: Activity["type"] }>()
const t = useT()
const config = computed(() => activityTypes[props.type])
</script>

<template>
  <Badge variant="outline"><component :is="config.icon" v-bind="icon" class="size-3" />{{ t(config.label) }}</Badge>
</template>
