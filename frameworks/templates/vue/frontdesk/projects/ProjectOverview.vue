<script setup lang="ts">
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"

import type { Project, Task, WorkspaceFile } from "../data"
import { count } from "../format"
import { useLanguage, useT } from "../i18n"
import { InlineLink, PeopleStack, PersonAvatar } from "../kit"
import { projectActivity, taskStatuses } from "../projects-detail"
import { ProjectDate, projectPath, ProjectProgress } from "../projects-kit"
import { useProjectsT } from "../projects-strings"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import ActivityList from "./ActivityList.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ project: Project; tasks: Task[]; files: WorkspaceFile[]; showTasks: boolean }>()
const t = useProjectsT()
const language = useLanguage()
const ui = useT()
const router = useRouter()
const { state } = useStore()
const lead = computed(() => state.team.find(({ id }) => id === props.project.leadId))
const activity = computed(() => projectActivity(props.project, props.tasks, props.files, t).slice(0, 4))
const upNext = computed(() => props.tasks.filter(({ status }) => status !== "done")
  .sort((a, b) => (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999")).slice(0, 4))
const activityPath = computed(() => projectPath(props.project.id) + "?tab=activity")
</script>

<template>
  <div :class="`grid gap-4 ${showTasks ? 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : ''}`">
    <Card class="gap-4">
      <CardHeader>
        <CardTitle>
          <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
          {{ t("Project details") }}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p v-if="project.description" class="mb-5 leading-relaxed wrap-anywhere" dir="auto">{{ project.description }}</p>
        <dl class="grid grid-cols-2 gap-4 border-t border-border pt-4 sm:grid-cols-3">
          <div class="min-w-0 space-y-1">
            <dt class="text-xs text-muted-foreground">{{ t("Project lead") }}</dt>
            <dd class="flex items-center gap-2"><PersonAvatar :person="lead" /><bdi class="truncate">{{ lead?.name ?? "—" }}</bdi></dd>
          </div>
          <div class="space-y-1">
            <dt class="text-xs text-muted-foreground">{{ t("Start date") }}</dt>
            <dd><ProjectDate :value="project.startAt" /></dd>
          </div>
          <div class="space-y-1">
            <dt class="text-xs text-muted-foreground">{{ ui("Due date") }}</dt>
            <dd><ProjectDate :value="project.dueAt" /></dd>
          </div>
        </dl>
      </CardContent>
    </Card>
    <Card v-if="showTasks" class="gap-4">
      <CardHeader>
        <CardTitle>
          <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
          {{ t("Task progress") }}
        </CardTitle>
      </CardHeader>
      <CardContent class="space-y-4">
        <ProjectProgress :tasks="tasks" />
        <dl class="grid grid-cols-2 gap-4 border-t border-border pt-4">
          <div class="space-y-1">
            <dt class="text-xs text-muted-foreground">{{ t("Done") }}</dt>
            <dd class="text-xl font-semibold tabular-nums">{{ count(tasks.filter(({ status }) => status === "done").length, language) }}</dd>
          </div>
          <div class="space-y-1">
            <dt class="text-xs text-muted-foreground">{{ ui("Total") }}</dt>
            <dd class="text-xl font-semibold tabular-nums">{{ count(tasks.length, language) }}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
    <Card v-if="showTasks" class="min-w-0 gap-3">
      <CardHeader>
        <CardTitle>
          <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
          {{ t("Up next") }}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul v-if="upNext.length" class="divide-y divide-border">
          <li v-for="task in upNext" :key="task.id" class="flex min-w-0 items-center gap-3 py-2.5 first:pt-0 last:pb-0">
            <div class="min-w-0 flex-1">
              <InlineLink :to="`/tasks/${encodeURIComponent(task.id)}`" class="block max-w-full truncate text-start"><bdi>{{ task.title }}</bdi></InlineLink>
              <span class="block text-xs text-muted-foreground">{{ t(taskStatuses[task.status]) }}</span>
            </div>
            <PeopleStack :people="task.assigneeIds.map((id) => state.team.find((member) => member.id === id))" :limit="2" />
            <span class="w-20 shrink-0 text-end text-xs text-muted-foreground">
              <ProjectDate v-if="task.dueAt" :value="task.dueAt" />
              <template v-else>{{ t("No due date") }}</template>
            </span>
          </li>
        </ul>
        <p v-else class="text-muted-foreground">{{ t("All tasks are complete") }}</p>
      </CardContent>
    </Card>
    <Card class="min-w-0 gap-3">
      <CardHeader>
        <CardTitle>
          <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
          {{ t("Recent activity") }}
        </CardTitle>
        <CardAction>
          <Button size="sm" variant="ghost">
            <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, activityPath))"><component :is="children" /></a></template>
            {{ t("View all") }}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent><ActivityList :entries="activity" /></CardContent>
    </Card>
  </div>
</template>
