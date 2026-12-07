<script setup lang="ts">
/** The drawer and dialogs the header, menus and keyboard open. */
import { useShortcut } from "@ui-sdk/vue/shortcuts"

import { useSidebar } from "@/components/keyframery/sidebar"

import { ShortcutsDialog, SignOutDialog } from "../account"
import { AppearanceDrawer } from "../appearance"
import { CommandMenu } from "../command-menu"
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
</template>
