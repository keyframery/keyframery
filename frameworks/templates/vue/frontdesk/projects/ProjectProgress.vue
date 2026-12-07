<script setup lang="ts">
import { computed } from "vue"

import { Progress, ProgressIndicator, ProgressTrack } from "@/components/keyframery/progress"

import type { Task } from "../data"
import { localeForLanguage } from "../format"
import { useLanguage } from "../i18n"
import { useProjectsT } from "../projects-strings"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ tasks: Task[] }>()
const t = useProjectsT()
const language = useLanguage()
const done = computed(() => props.tasks.filter((task) => task.status === "done").length)
const value = computed(() => props.tasks.length ? done.value / props.tasks.length : 0)
const percent = computed(() => new Intl.NumberFormat(localeForLanguage(language.value), { style: "percent" }).format(value.value))
</script>

<template>
  <div class="flex items-center gap-3">
    <Progress
      :value="Math.round(value * 100)"
      :aria-label="t('Task progress')"
      :locale="localeForLanguage(language)"
      class="min-w-12 flex-1 [--progress-fill:var(--chart-1)] [--progress-height:0.25rem]"
    >
      <ProgressTrack><ProgressIndicator /></ProgressTrack>
    </Progress>
    <bdi aria-hidden="true" class="min-w-[4ch] text-end text-xs text-muted-foreground tabular-nums">{{ percent }}</bdi>
  </div>
</template>
