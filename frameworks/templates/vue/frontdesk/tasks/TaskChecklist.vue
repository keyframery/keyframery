<script setup lang="ts">
import { Plus } from "@lucide/vue"
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Checkbox } from "@/components/keyframery/checkbox"
import { Input } from "@/components/keyframery/input"

import type { Task } from "../data"
import { count } from "../format"
import { useLanguage } from "../i18n"
import { icon } from "../kit"
import { useStore } from "../store"
import { useTaskText } from "../tasks-strings"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ task: Task; writable: boolean }>()
const { actions } = useStore()
const taskText = useTaskText()
const language = useLanguage()
const added = ref("")
const completed = computed(() => props.task.checklist.filter((item) => item.done).length)

function add() {
  if (!added.value.trim()) return
  actions.updateTask(props.task.id, {
    checklist: [...props.task.checklist, { id: crypto.randomUUID(), title: added.value.trim(), done: false }],
  })
  added.value = ""
}
</script>

<template>
  <p class="text-muted-foreground">{{ taskText("{done} of {total} complete", { done: count(completed, language), total: count(task.checklist.length, language) }) }}</p>
  <ul v-if="task.checklist.length" class="divide-y divide-border rounded-xl border border-border">
    <li v-for="item in task.checklist" :key="item.id" class="flex min-h-11 items-center gap-3 px-3 py-2">
      <Checkbox :aria-label="item.title" :checked="item.done" :read-only="!writable" @checked-change="(done: unknown) => actions.setTaskChecklistItem(task.id, item.id, done === true)" />
      <span dir="auto" :class="item.done ? 'text-muted-foreground line-through' : undefined">{{ item.title }}</span>
    </li>
  </ul>
  <form v-if="writable" class="flex items-center gap-2" @submit.prevent="add">
    <Input v-model:value="added" :aria-label="taskText('New checklist item')" :placeholder="taskText('New checklist item')" :max-length="160" />
    <Button type="submit" :disabled="!added.trim()"><Plus v-bind="icon" /> {{ taskText("Add") }}</Button>
  </form>
</template>
