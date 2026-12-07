<script setup lang="ts">
import { Card } from "@/components/keyframery/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import { useT } from "../i18n"
import { InlineLink, PersonAvatar } from "../kit"
import type { ProjectRow } from "../projects"
import { ProjectDate, projectPath, ProjectProgress, ProjectStatus } from "../projects-kit"
import { useProjectsT } from "../projects-strings"

defineOptions({ inheritAttrs: false })
defineProps<{ rows: ProjectRow[]; showTasks: boolean }>()
const t = useProjectsT()
const ui = useT()
</script>

<template>
  <Card class="min-w-0 py-0">
    <Table :aria-label="ui('Projects')" class="w-full table-fixed [--table-height:var(--fd-row-tall,3.5rem)] [--table-padding:1rem]">
      <TableHeader>
        <TableRow>
          <TableHead class="text-start">{{ ui("Project") }}</TableHead>
          <TableHead class="w-27 text-start sm:w-30">{{ ui("Status") }}</TableHead>
          <TableHead class="hidden w-34 text-start md:table-cell lg:w-40">{{ t("Project lead") }}</TableHead>
          <TableHead v-if="showTasks" class="hidden w-34 text-start lg:table-cell xl:w-42">{{ t("Task progress") }}</TableHead>
          <TableHead class="hidden w-30 text-start sm:table-cell lg:w-33">{{ ui("Due date") }}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="{ project, lead, tasks } in rows" :key="project.id">
          <TableCell class="py-2">
            <InlineLink :to="projectPath(project.id)" class="block max-w-full whitespace-normal text-start wrap-anywhere"><bdi>{{ project.name }}</bdi></InlineLink>
            <span class="block text-xs text-muted-foreground sm:hidden"><ProjectDate :value="project.dueAt" /></span>
            <span v-if="project.description" class="hidden truncate text-xs text-muted-foreground sm:block" dir="auto">{{ project.description }}</span>
          </TableCell>
          <TableCell><ProjectStatus :status="project.status" /></TableCell>
          <TableCell class="hidden md:table-cell">
            <span class="flex min-w-0 items-center gap-2">
              <PersonAvatar :person="lead" />
              <bdi class="truncate">{{ lead?.name ?? "—" }}</bdi>
            </span>
          </TableCell>
          <TableCell v-if="showTasks" class="hidden lg:table-cell"><ProjectProgress :tasks="tasks" /></TableCell>
          <TableCell class="hidden text-muted-foreground sm:table-cell"><ProjectDate :value="project.dueAt" /></TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </Card>
</template>
