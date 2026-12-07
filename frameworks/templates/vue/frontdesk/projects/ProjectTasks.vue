<script setup lang="ts">
import { ListChecks } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import type { Task } from "../data"
import { useT } from "../i18n"
import { icon, InlineLink, PeopleStack } from "../kit"
import { taskStatuses } from "../projects-detail"
import { ProjectDate } from "../projects-kit"
import { useProjectsT } from "../projects-strings"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ tasks: Task[]; boardId?: string }>()
const t = useProjectsT()
const ui = useT()
const router = useRouter()
const { state } = useStore()
const boardPath = computed(() => props.boardId && `/tasks/boards/${encodeURIComponent(props.boardId)}`)
</script>

<template>
  <Card class="min-w-0 gap-3">
    <CardHeader>
      <CardTitle>
        <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
        {{ ui("Tasks") }}
      </CardTitle>
      <CardAction v-if="boardPath && router.canOpen(boardPath)">
        <Button size="sm">
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, boardPath!))"><component :is="children" /></a></template>
          <ListChecks v-bind="icon" />{{ t("View board") }}
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent>
      <Table v-if="tasks.length" :aria-label="ui('Tasks')" class="w-full table-fixed [--table-padding:0.375rem]">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">{{ t("Name") }}</TableHead>
            <TableHead class="w-24 text-start sm:w-28">{{ ui("Status") }}</TableHead>
            <TableHead class="hidden w-32 text-start md:table-cell">{{ t("Assignees") }}</TableHead>
            <TableHead class="hidden w-32 text-start sm:table-cell">{{ ui("Due date") }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="task in tasks" :key="task.id">
            <TableCell class="py-2">
              <InlineLink :to="`/tasks/${encodeURIComponent(task.id)}`" class="block whitespace-normal text-start wrap-anywhere"><bdi>{{ task.title }}</bdi></InlineLink>
              <span class="block text-xs text-muted-foreground sm:hidden">
                <ProjectDate v-if="task.dueAt" :value="task.dueAt" />
                <template v-else>{{ t("No due date") }}</template>
              </span>
            </TableCell>
            <TableCell><Badge :variant="task.status === 'done' ? 'success' : 'secondary'">{{ t(taskStatuses[task.status]) }}</Badge></TableCell>
            <TableCell class="hidden md:table-cell"><PeopleStack :people="task.assigneeIds.map((id) => state.team.find((member) => member.id === id))" /></TableCell>
            <TableCell class="hidden text-muted-foreground sm:table-cell">
              <ProjectDate v-if="task.dueAt" :value="task.dueAt" />
              <template v-else>{{ t("No due date") }}</template>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <p v-else class="text-muted-foreground">{{ t("No tasks in this project") }}</p>
    </CardContent>
  </Card>
</template>
