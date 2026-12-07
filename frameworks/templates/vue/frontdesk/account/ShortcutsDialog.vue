<script setup lang="ts">
import { useShortcut } from "@ui-sdk/vue/shortcuts"

import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { KbdCombo } from "@/components/keyframery/kbd"

import { useT } from "../i18n"
import { useShellState } from "../shell-state"

defineOptions({ inheritAttrs: false })
const { open, setOpen } = useShellState()
const t = useT()
useShortcut("shift+?", () => setOpen("shortcuts", true))

const shortcuts = [
  { keys: ["mod", "k"], label: "Search and commands" },
  { keys: ["mod", "b"], label: "Toggle the sidebar" },
  { keys: ["shift", "?"], label: "Show keyboard shortcuts" },
  { keys: ["esc"], label: "Close a menu, dialog or panel" },
] as const
</script>

<template>
  <Dialog :open="open.shortcuts" @open-change="setOpen('shortcuts', $event)">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:420px]">
      <DialogHeader>
        <DialogTitle>{{ t("Keyboard shortcuts") }}</DialogTitle>
        <DialogDescription>{{ t("These shortcuts work across Frontdesk.") }}</DialogDescription>
      </DialogHeader>
      <DialogClose variant="icon" :aria-label="t('Close')" />
      <ul class="mt-4 flex flex-col divide-y divide-border">
        <li v-for="shortcut in shortcuts" :key="shortcut.label" class="flex items-center justify-between gap-4 py-2.5 text-[13px]">
          <span>{{ t(shortcut.label) }}</span>
          <KbdCombo :keys="[...shortcut.keys]" />
        </li>
      </ul>
    </DialogContent>
  </Dialog>
</template>
