<script setup lang="ts">
import { CalendarDays, GripVertical, ListChecks, MessageSquare, Paperclip } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { KanbanCard, KanbanCardHandle, KanbanCardMeta, KanbanCardTitle } from "@/components/keyframery/kanban"

import type { Task } from "../data"
import { count } from "../format"
import { useLanguage } from "../i18n"
import { icon, linkLook } from "../kit"
import PeopleStack from "../kit/PeopleStack.vue"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import { detailPath } from "../tasks"
import { useTaskText } from "../tasks-strings"
import TaskDate from "./TaskDate.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ task: Task; writable: boolean; origin: string }>()
const { state } = useStore()
const router = useRouter()
const taskText = useTaskText()
const language = useLanguage()
const people = computed(() => props.task.assigneeIds.flatMap((id) => state.team.find((member) => member.id === id) ?? []))
const checked = computed(() => count(props.task.checklist.filter((item) => item.done).length, language.value))
const total = computed(() => count(props.task.checklist.length, language.value))
const stats = computed(() => [
  { amount: props.task.comments.length, label: props.task.comments.length === 1 ? "{count} comment" as const : "{count} comments" as const, glyph: MessageSquare },
  { amount: props.task.attachments.length, label: props.task.attachments.length === 1 ? "{count} attachment" as const : "{count} attachments" as const, glyph: Paperclip },
].filter(({ amount }) => amount > 0))
</script>

<template>
  <KanbanCard :value="task.id" class="gap-2">
    <div v-if="task.labels.length || writable" class="flex min-w-0 items-center justify-between gap-2">
      <div class="flex min-w-0 flex-wrap items-center gap-1">
        <Badge v-for="label in task.labels.slice(0, 2)" :key="label" variant="secondary" class="max-w-full"><span class="truncate" dir="auto">{{ label }}</span></Badge>
      </div>
      <KanbanCardHandle v-if="writable" :value="task.id" :aria-label="taskText('Move {task}', { task: task.title })" class="ms-auto shrink-0 text-muted-foreground"><GripVertical v-bind="icon" /></KanbanCardHandle>
    </div>
    <KanbanCardTitle :value="task.id" class="leading-tight">
      <Button variant="ghost" size="sm" :class="`${linkLook} inline text-start whitespace-normal wrap-anywhere`">
        <template #render="{ props: button, children }">
          <a v-bind="mergeProps(button, linkProps(router, detailPath(task, origin)))" dir="auto" data-kanban-no-drag=""><component :is="children" /></a>
        </template>
        {{ task.title }}
      </Button>
    </KanbanCardTitle>
    <KanbanCardMeta :value="task.id" class="flex min-h-6 flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <span v-if="task.dueAt" class="inline-flex items-center gap-1"><CalendarDays :size="13" aria-hidden="true" /><TaskDate :task="task" /></span>
        <span v-if="task.checklist.length" :aria-label="taskText('{done} of {total} checklist items complete', { done: checked, total })" class="inline-flex items-center gap-1"><ListChecks :size="13" aria-hidden="true" /><bdi>{{ checked }}/{{ total }}</bdi></span>
        <span v-for="{ amount, label, glyph } in stats" :key="label" :aria-label="taskText(label, { count: count(amount, language) })" class="inline-flex items-center gap-1">
          <component :is="glyph" :size="13" aria-hidden="true" />{{ count(amount, language) }}
        </span>
      </div>
      <PeopleStack :people="people" class="ms-auto" />
    </KanbanCardMeta>
  </KanbanCard>
</template>
