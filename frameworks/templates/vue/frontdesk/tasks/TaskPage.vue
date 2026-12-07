<script setup lang="ts">
import { computed } from "vue"

import { ErrorPage } from "../errors"
import { useStore } from "../store"
import { boardPath } from "../tasks"
import TasksPage from "./TasksPage.vue"
import TodoPage from "./TodoPage.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ id: string; from: string | null }>()
const { state } = useStore()
const task = computed(() => state.tasks.find((item) => item.id === props.id))
const board = computed(() => state.boards.find((item) => item.id === task.value?.boardId))
const path = computed(() => props.from?.split("?")[0])
const destination = computed(() => board.value ? boardPath(board.value.id) : "/tasks")
const fromBoard = computed(() => path.value === destination.value || (path.value === "/tasks" && state.boards[0]?.id === board.value?.id))
</script>

<template>
  <ErrorPage v-if="!task || !board" code="404" />
  <TodoPage v-else-if="path === '/tasks/todo'" :detail="task" :origin="from!" />
  <TasksPage v-else :board-id="path === '/tasks' && fromBoard ? undefined : board.id" :detail="task" :origin="fromBoard ? from! : destination" />
</template>
