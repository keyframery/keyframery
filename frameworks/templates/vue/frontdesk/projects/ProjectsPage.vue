<script setup lang="ts">
import { FolderKanban, LayoutGrid, List, Plus, Search } from "@lucide/vue"
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"
import { Input, InputGroup } from "@/components/keyframery/input"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"

import { useT } from "../i18n"
import { Choice, icon, PageHeader, pageStack } from "../kit"
import { projectStatuses } from "../projects-kit"
import { useProjectsT } from "../projects-strings"
import { useRouter } from "../router"
import { can, useStore } from "../store"
import CreateProjectDialog from "./CreateProjectDialog.vue"
import ProjectsTable from "./ProjectsTable.vue"
import ProjectTile from "./ProjectTile.vue"

defineOptions({ inheritAttrs: false })
const t = useProjectsT()
const ui = useT()
const router = useRouter()
const { state } = useStore()
const writable = computed(() => can(state, "projects:write"))
const showTasks = computed(() => can(state, "tasks:read"))
const grid = computed(() => router.query.get("view") === "grid")
const creating = computed(() => writable.value && router.query.get("new") === "1")
const search = ref("")
const status = ref("all")
const term = computed(() => search.value.trim().toLocaleLowerCase())
const options = computed(() => [{ value: "all", label: t("All statuses") }, ...Object.entries(projectStatuses).map(([value, label]) => ({ value, label: t(label) }))])
const rows = computed(() => state.projects
  .filter((project) => (status.value === "all" || project.status === status.value) && [project.name, project.description].some((text) => text.toLocaleLowerCase().includes(term.value)))
  .map((project) => ({
    project,
    lead: state.team.find(({ id }) => id === project.leadId),
    tasks: showTasks.value ? state.tasks.filter(({ projectId }) => projectId === project.id) : [],
  })))
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="ui('Projects')" :description="t('Track clinic rollouts and product work across the team.')">
      <template v-if="writable" #actions>
        <Button variant="primary" @click="router.setQuery({ new: '1' }, { replace: true })"><Plus v-bind="icon" />{{ t("New project") }}</Button>
      </template>
    </PageHeader>
    <div class="flex flex-wrap items-center gap-2">
      <InputGroup class="w-full sm:w-60">
        <Search v-bind="icon" />
        <Input :aria-label="t('Search projects')" :placeholder="t('Search projects')" :value="search" @input="search = ($event.target as HTMLInputElement).value" />
      </InputGroup>
      <Choice :label="t('Project status')" :value="status" class="w-36" :options="options" @change="status = $event" />
      <SegmentedControl
        :value="grid ? 'grid' : 'list'"
        :aria-label="t('Project view')"
        class="ms-auto [--segmented-control-height:1.75rem]"
        @value-change="(value: unknown) => value && router.setQuery({ view: value === 'grid' ? 'grid' : null })"
      >
        <SegmentedControlItem value="list"><List v-bind="icon" />{{ t("List") }}</SegmentedControlItem>
        <SegmentedControlItem value="grid"><LayoutGrid v-bind="icon" />{{ t("Grid") }}</SegmentedControlItem>
      </SegmentedControl>
    </div>
    <Empty v-if="!rows.length" class="min-h-52 rounded-[14px] border border-dashed border-border">
      <EmptyHeader>
        <EmptyMedia variant="icon"><FolderKanban v-bind="icon" /></EmptyMedia>
        <EmptyTitle>{{ t(state.projects.length ? "No matching projects" : "No projects yet") }}</EmptyTitle>
      </EmptyHeader>
      <Button v-if="term || status !== 'all'" @click="search = ''; status = 'all'">{{ t("Clear filters") }}</Button>
    </Empty>
    <div v-else-if="grid" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <ProjectTile v-for="row in rows" :key="row.project.id" v-bind="row" :show-tasks="showTasks" />
    </div>
    <ProjectsTable v-else :rows="rows" :show-tasks="showTasks" />
    <CreateProjectDialog v-if="creating" @close="router.setQuery({ new: null }, { replace: true })" />
  </div>
</template>
