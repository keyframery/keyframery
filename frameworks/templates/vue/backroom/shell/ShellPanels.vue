<script setup lang="ts">
import { useShortcut } from "@ui-sdk/vue/shortcuts"

import { useSidebar } from "@/components/keyframery/sidebar"

import { AgentConfirm, ShortcutsDialog, SignOutDialog } from "../account"
import { AppearanceDrawer } from "../appearance"
import CommandMenu from "../CommandMenu.vue"
import { useShellState } from "../shell-state"

defineOptions({ inheritAttrs: false })
const { open, setOpen } = useShellState()
const { toggle } = useSidebar()
useShortcut("mod+b", () => toggle())
useShortcut("mod+k", () => setOpen("command", !open.command))
</script>

<template>
  <CommandMenu :on-toggle-sidebar="toggle" />
  <AppearanceDrawer :open="open.appearance" @open-change="setOpen('appearance', $event)" />
  <ShortcutsDialog />
  <SignOutDialog />
  <AgentConfirm />
</template>
