<script setup lang="ts">
import { ChevronDown, LayoutGrid, Plus } from "@lucide/vue"
import { computed, mergeProps, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"

import type { Task } from "../data"
import { ErrorPage } from "../errors"
import { count } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon, PageHeader, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, useStore } from "../store"
import { boardPath, currentAddress } from "../tasks"
import { useTaskText } from "../tasks-strings"
import TaskBoard from "./TaskBoard.vue"
import TaskSheet from "./TaskSheet.vue"
import TaskViews from "./TaskViews.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ boardId?: string; detail?: Task; origin?: string }>()
const router = useRouter()
const { state } = useStore()
const t = useT()
const language = useLanguage()
const taskText = useTaskText()
const creating = ref(false)
const board = computed(() => props.boardId ? state.boards.find((item) => item.id === props.boardId) : state.boards[0])
const items = computed(() => state.tasks.filter((task) => task.boardId === board.value?.id))
const description = computed(() => {
  if (!board.value) return undefined
  const done = items.value.filter((task) => task.status === "done").length
  return taskText("{open} open · {done} complete", { open: count(items.value.length - done, language.value), done: count(done, language.value) })
})
const back = computed(() => props.origin ?? currentAddress(router))
</script>

<template>
  <ErrorPage v-if="boardId && !board" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :description="description" :back="boardId ? { to: '/tasks', label: t('Tasks') } : undefined">
      <template #title><bdi v-if="boardId && board">{{ board.title }}</bdi><template v-else>{{ t("Tasks") }}</template></template>
      <template v-if="board && can(state, 'tasks:write')" #actions>
        <Button variant="primary" @click="creating = true"><Plus v-bind="icon" /> {{ taskText("New task") }}</Button>
      </template>
    </PageHeader>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <TaskViews view="board" />
      <Menu v-if="board">
        <MenuTrigger :aria-label="`${t('Board')}: ${board.title}`">
          <template #render="{ props: trigger, children }"><Button v-bind="trigger" class="max-w-full"><component :is="children" /></Button></template>
          <bdi class="truncate">{{ board.title }}</bdi><ChevronDown v-bind="icon" />
        </MenuTrigger>
        <MenuContent align="end" class="min-w-44">
          <MenuItem v-for="item in state.boards" :key="item.id" :value="item.id">
            <template #render="{ props: menu, children }">
              <a v-bind="mergeProps(menu, linkProps(router, boardPath(item.id)))" :aria-current="board.id === item.id ? 'page' : undefined"><component :is="children" /></a>
            </template>
            <bdi>{{ item.title }}</bdi>
          </MenuItem>
        </MenuContent>
      </Menu>
    </div>
    <TaskBoard v-if="board" :key="board.id" :board="board" :origin="back" />
    <Empty v-else class="min-h-52 rounded-[14px] border border-dashed">
      <EmptyHeader><EmptyMedia variant="icon"><LayoutGrid v-bind="icon" /></EmptyMedia><EmptyTitle>{{ taskText("No task boards yet") }}</EmptyTitle></EmptyHeader>
    </Empty>
    <TaskSheet v-if="creating && board" :board="board" @close="creating = false" />
    <TaskSheet v-if="detail && board" :key="detail.id" :task="detail" :board="board" @close="router.navigate(back, { replace: true })" />
  </div>
</template>
