<script setup lang="ts">
import { X } from "@lucide/vue"
import { computed } from "vue"

import { Button } from "@/components/keyframery/button"
import { Drawer, DrawerBackdrop, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/keyframery/drawer"
import { Tabs, TabsList, TabsPanel, TabsPanels, TabsTab } from "@/components/keyframery/tabs"

import type { Board, Task } from "../data"
import { useT } from "../i18n"
import { icon } from "../kit"
import { can, useStore } from "../store"
import { useTaskText } from "../tasks-strings"
import TaskAttachments from "./TaskAttachments.vue"
import TaskChecklist from "./TaskChecklist.vue"
import TaskComments from "./TaskComments.vue"
import TaskFields from "./TaskFields.vue"

defineOptions({ inheritAttrs: false })
defineProps<{ task?: Task; board: Board }>()
const emit = defineEmits<{ close: [] }>()
const { state } = useStore()
const t = useT()
const taskText = useTaskText()
const writable = computed(() => can(state, "tasks:write"))
const tabBody = "mt-4 flex min-w-0 flex-col gap-4 text-[13px] [&[hidden]]:hidden"
</script>

<template>
  <Drawer open side="end" @open-change="(open: boolean) => { if (!open) emit('close') }">
    <DrawerBackdrop />
    <DrawerContent class="overflow-hidden [--drawer-width:460px] max-sm:data-[side=left]:w-[calc(100vw-16px)] max-sm:data-[side=right]:w-[calc(100vw-16px)]">
      <DrawerHeader class="shrink-0 flex-row items-start justify-between gap-3 border-b border-border px-5 pt-5 pb-4">
        <div class="min-w-0 space-y-1">
          <DrawerTitle class="wrap-anywhere" dir="auto">{{ task?.title ?? taskText("New task") }}</DrawerTitle>
          <DrawerDescription dir="auto">{{ task ? board.title : taskText("Add an item to a task board.") }}</DrawerDescription>
        </div>
        <Button variant="ghost" size="icon-sm" class="shrink-0" :aria-label="taskText('Close')" @click="emit('close')"><X v-bind="icon" /></Button>
      </DrawerHeader>
      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
        <Tabs v-if="task" default-value="details" class="w-full min-w-0">
          <TabsList :aria-label="t('Task')" class="max-w-full overflow-x-auto [scrollbar-width:none] max-sm:[&_[role=tab]]:px-2 max-sm:[&_[data-slot=tabs-indicator]]:hidden max-sm:[&_[aria-selected=true]]:bg-background max-sm:[&_[aria-selected=true]]:text-foreground rtl:[&_[data-slot=tabs-indicator]]:hidden rtl:[&_[aria-selected=true]]:bg-background rtl:[&_[aria-selected=true]]:text-foreground">
            <TabsTab value="details">{{ taskText("Details") }}</TabsTab>
            <TabsTab value="checklist">{{ taskText("Checklist") }}</TabsTab>
            <TabsTab value="comments">{{ taskText("Comments") }}</TabsTab>
            <TabsTab value="attachments">{{ taskText("Attachments") }}</TabsTab>
          </TabsList>
          <TabsPanels class="mt-0">
            <TabsPanel value="details" :class="tabBody" keep-mounted><TaskFields :board="board" :task="task" @created="emit('close')" /></TabsPanel>
            <TabsPanel value="checklist" :class="tabBody"><TaskChecklist :task="task" :writable="writable" /></TabsPanel>
            <TabsPanel value="comments" :class="tabBody"><TaskComments :task="task" :writable="writable" /></TabsPanel>
            <TabsPanel value="attachments" :class="tabBody"><TaskAttachments :task="task" :writable="writable" /></TabsPanel>
          </TabsPanels>
        </Tabs>
        <TaskFields v-else :board="board" @created="emit('close')" />
      </div>
    </DrawerContent>
  </Drawer>
</template>
