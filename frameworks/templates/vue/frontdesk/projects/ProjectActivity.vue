<script setup lang="ts">
import { computed } from "vue"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"

import type { Project, Task, WorkspaceFile } from "../data"
import { useT } from "../i18n"
import { projectActivity } from "../projects-detail"
import { useProjectsT } from "../projects-strings"
import ActivityList from "./ActivityList.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ project: Project; tasks: Task[]; files: WorkspaceFile[] }>()
const t = useProjectsT()
const ui = useT()
const entries = computed(() => projectActivity(props.project, props.tasks, props.files, t))
</script>

<template>
  <Card class="gap-3">
    <CardHeader>
      <CardTitle>
        <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
        {{ ui("Activity") }}
      </CardTitle>
    </CardHeader>
    <CardContent><ActivityList :entries="entries" /></CardContent>
  </Card>
</template>
