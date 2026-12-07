<script setup lang="ts">
import { FolderKanban } from "@lucide/vue"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"

import type { Member, Project, Task } from "../data"
import { icon, InlineLink, PersonAvatar } from "../kit"
import { ProjectDate, projectPath, ProjectProgress, ProjectStatus } from "../projects-kit"
import { useProjectsT } from "../projects-strings"

defineOptions({ inheritAttrs: false })
defineProps<{ project: Project; lead: Member | undefined; tasks: Task[]; showTasks: boolean }>()
const t = useProjectsT()
</script>

<template>
  <Card class="h-full gap-4">
    <CardHeader class="gap-2">
      <div class="flex items-center justify-between gap-3">
        <div class="grid size-9 shrink-0 place-items-center rounded-[9px] bg-[color-mix(in_oklab,var(--project-color)_14%,transparent)] text-[color:color-mix(in_oklab,var(--project-color)_72%,var(--foreground))]" :style="{ '--project-color': project.color }">
          <FolderKanban v-bind="icon" />
        </div>
        <ProjectStatus :status="project.status" />
      </div>
      <CardTitle>
        <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
        <InlineLink :to="projectPath(project.id)" class="block whitespace-normal text-[15px] wrap-anywhere">
          <bdi>{{ project.name }}</bdi>
        </InlineLink>
      </CardTitle>
      <p v-if="project.description" dir="auto" class="min-h-10 text-[13px] leading-5 text-muted-foreground wrap-anywhere">{{ project.description }}</p>
    </CardHeader>
    <CardContent class="mt-auto space-y-4">
      <ProjectProgress v-if="showTasks" :tasks="tasks" />
      <div class="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <span class="flex min-w-0 items-center gap-2" :title="t('Project lead')">
          <PersonAvatar :person="lead" />
          <bdi class="truncate">{{ lead?.name ?? "—" }}</bdi>
        </span>
        <span class="text-xs text-muted-foreground">{{ t("Due") }} <ProjectDate :value="project.dueAt" /></span>
      </div>
    </CardContent>
  </Card>
</template>
