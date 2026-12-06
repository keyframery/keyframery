<script lang="ts">
  import { X } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Drawer, DrawerBackdrop, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "$lib/components/keyframery/drawer"
  import { Tabs, TabsList, TabsPanel, TabsTab } from "$lib/components/keyframery/tabs"

  import type { Board, Task } from "./data"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import { can, useStore } from "./store.svelte"
  import TaskAttachments from "./tasks-attachments.svelte"
  import TaskChecklist from "./tasks-checklist.svelte"
  import TaskComments from "./tasks-comments.svelte"
  import TaskFields from "./tasks-fields.svelte"
  import { useTaskText } from "./tasks-strings"

  let { task, board, onClose }: { task?: Task; board: Board; onClose: () => void } = $props()
  const store = useStore()
  const t = useT()
  const taskText = useTaskText()
  const tabBody = "mt-4 flex min-w-0 flex-col gap-4 text-[13px] [&[hidden]]:hidden"
  let writable = $derived(can(store.state, "tasks:write"))
</script>

<Drawer open onOpenChange={(open) => { if (!open) onClose() }} side="end">
  <DrawerBackdrop />
  <DrawerContent class="overflow-hidden [--drawer-width:460px] max-sm:data-[side=left]:w-[calc(100vw-16px)] max-sm:data-[side=right]:w-[calc(100vw-16px)]">
    <DrawerHeader class="shrink-0 flex-row items-start justify-between gap-3 border-b border-border px-5 pt-5 pb-4">
      <div class="min-w-0 space-y-1">
        <DrawerTitle class="wrap-anywhere" dir="auto">{task?.title ?? taskText("New task")}</DrawerTitle>
        <DrawerDescription dir="auto">{task ? board.title : taskText("Add an item to a task board.")}</DrawerDescription>
      </div>
      <Button variant="ghost" size="icon-sm" class="shrink-0" aria-label={taskText("Close")} onclick={onClose}><X {...icon} /></Button>
    </DrawerHeader>
    <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
      {#if task}
        <Tabs defaultValue="details" class="w-full min-w-0">
          <TabsList aria-label={t("Task")} class="max-w-full overflow-x-auto [scrollbar-width:none] max-sm:[&_[role=tab]]:px-2 max-sm:[&_[data-slot=tabs-indicator]]:hidden max-sm:[&_[aria-selected=true]]:bg-background max-sm:[&_[aria-selected=true]]:text-foreground rtl:[&_[data-slot=tabs-indicator]]:hidden rtl:[&_[aria-selected=true]]:bg-background rtl:[&_[aria-selected=true]]:text-foreground">
            <TabsTab value="details">{taskText("Details")}</TabsTab>
            <TabsTab value="checklist">{taskText("Checklist")}</TabsTab>
            <TabsTab value="comments">{taskText("Comments")}</TabsTab>
            <TabsTab value="attachments">{taskText("Attachments")}</TabsTab>
          </TabsList>
          <TabsPanel value="details" class={tabBody} keepMounted><TaskFields {board} {task} onCreated={onClose} /></TabsPanel>
          <TabsPanel value="checklist" class={tabBody}><TaskChecklist {task} {writable} /></TabsPanel>
          <TabsPanel value="comments" class={tabBody}><TaskComments {task} {writable} /></TabsPanel>
          <TabsPanel value="attachments" class={tabBody}><TaskAttachments {task} {writable} /></TabsPanel>
        </Tabs>
      {:else}
        <TaskFields {board} onCreated={onClose} />
      {/if}
    </div>
  </DrawerContent>
</Drawer>
