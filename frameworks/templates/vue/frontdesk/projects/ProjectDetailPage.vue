<script setup lang="ts">
import { CalendarDays } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Tabs, TabsList, TabsPanel, TabsPanels, TabsTab } from "@/components/keyframery/tabs"

import { ErrorPage } from "../errors"
import { useT } from "../i18n"
import { icon, PageHeader, pageStack } from "../kit"
import { sections } from "../projects-detail"
import { ProjectDate, projectPath, ProjectStatus } from "../projects-kit"
import { useProjectsT } from "../projects-strings"
import { linkProps, useRouter } from "../router"
import { can, useStore } from "../store"
import ProjectActivity from "./ProjectActivity.vue"
import ProjectFiles from "./ProjectFiles.vue"
import ProjectOverview from "./ProjectOverview.vue"
import ProjectTasks from "./ProjectTasks.vue"
import ProjectTeam from "./ProjectTeam.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ id: string }>()
const t = useProjectsT()
const ui = useT()
const router = useRouter()
const { state } = useStore()
const project = computed(() => state.projects.find((item) => item.id === props.id))
const views = computed(() => sections.filter((section) => !("permission" in section) || can(state, section.permission)))
const view = computed(() => views.value.find(({ id }) => id === router.query.get("tab"))?.id ?? "overview")
const showTasks = computed(() => can(state, "tasks:read"))
const tasks = computed(() => showTasks.value ? state.tasks.filter(({ projectId }) => projectId === props.id) : [])
const files = computed(() => can(state, "files:read") ? state.files.filter(({ projectId }) => projectId === props.id) : [])
const board = computed(() => state.boards.find(({ projectId }) => projectId === props.id))
const folder = computed(() => state.folders.find(({ projectId, parentId }) => projectId === props.id && !parentId))
const destination = (tab: string) => projectPath(props.id) + (tab === "overview" ? "" : `?tab=${tab}`)

function choose(next: unknown) {
  if (typeof next === "string" && next !== view.value) router.navigate(destination(next))
}
</script>

<template>
  <div v-if="project" :class="pageStack">
    <PageHeader :back="{ to: '/projects', label: ui('Projects') }">
      <template #title><bdi class="wrap-anywhere">{{ project.name }}</bdi></template>
      <template #badges><ProjectStatus :status="project.status" /></template>
      <template #actions>
        <p class="flex items-center gap-2 text-[13px] text-muted-foreground">
          <CalendarDays v-bind="icon" />{{ t("Due") }} <ProjectDate :value="project.dueAt" />
        </p>
      </template>
    </PageHeader>
    <Tabs :value="view" class="min-w-0 gap-[var(--fd-section)]" @value-change="choose">
      <TabsList :aria-label="t('Project sections')" class="max-w-full overflow-x-auto">
        <TabsTab v-for="{ id: tab, title } in views" :key="tab" :value="tab">
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, destination(tab)))"><component :is="children" /></a></template>
          {{ ui(title) }}
        </TabsTab>
      </TabsList>
      <TabsPanels class="mt-0">
        <TabsPanel :value="view" class="min-w-0">
          <ProjectOverview v-if="view === 'overview'" :project="project" :tasks="tasks" :files="files" :show-tasks="showTasks" />
          <ProjectTasks v-else-if="view === 'tasks'" :tasks="tasks" :board-id="board?.id" />
          <ProjectFiles v-else-if="view === 'files'" :files="files" :folder-id="folder?.id" />
          <ProjectTeam v-else-if="view === 'team'" :project="project" />
          <ProjectActivity v-else-if="view === 'activity'" :project="project" :tasks="tasks" :files="files" />
        </TabsPanel>
      </TabsPanels>
    </Tabs>
  </div>
  <ErrorPage v-else code="404" />
</template>
