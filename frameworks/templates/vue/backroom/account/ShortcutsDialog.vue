<script setup lang="ts">
import { useShortcut } from "@ui-sdk/vue/shortcuts"

import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { KbdCombo } from "@/components/keyframery/kbd"

import { useShellState } from "../shell-state"

defineOptions({ inheritAttrs: false })
const { open, setOpen } = useShellState()
useShortcut("shift+?", () => setOpen("shortcuts", true))

const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ["mod", "k"], label: "Search and commands" },
  { keys: ["mod", "b"], label: "Show or hide the sidebar" },
  { keys: ["mod", "1"], label: "Switch to Tideline Prints" },
  { keys: ["mod", "2"], label: "Switch to Tideline Wholesale" },
  { keys: ["mod", "3"], label: "Switch to the sandbox" },
  { keys: ["shift", "?"], label: "This list" },
  { keys: ["esc"], label: "Close a menu, dialog or panel" },
]
</script>

<template>
  <Dialog :open="open.shortcuts" @open-change="setOpen('shortcuts', $event)">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:420px]">
      <DialogHeader>
        <DialogTitle>Keyboard shortcuts</DialogTitle>
        <DialogDescription>They work anywhere in Backroom.</DialogDescription>
      </DialogHeader>
      <DialogClose variant="icon" />
      <ul class="mt-4 flex flex-col divide-y divide-border">
        <li v-for="shortcut in SHORTCUTS" :key="shortcut.label" class="flex items-center justify-between gap-4 py-2.5 text-[13px]">
          <span>{{ shortcut.label }}</span>
          <KbdCombo :keys="shortcut.keys" />
        </li>
      </ul>
    </DialogContent>
  </Dialog>
</template>
