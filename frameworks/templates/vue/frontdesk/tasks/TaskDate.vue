<script setup lang="ts">
import { computed } from "vue"

import { TODAY, type Task } from "../data"
import { day } from "../format"
import { useLanguage } from "../i18n"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ task: Task }>()
const language = useLanguage()
const overdue = computed(() => props.task.status !== "done" && props.task.dueAt && Date.parse(props.task.dueAt.slice(0, 10)) < TODAY)
</script>

<template>
  <time v-if="task.dueAt" :datetime="task.dueAt" :class="overdue ? 'text-destructive' : 'text-muted-foreground'">{{ day(task.dueAt, language) }}</time>
  <span v-else class="text-muted-foreground">—</span>
</template>
