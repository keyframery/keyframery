<script setup lang="ts">
import { ChevronsUpDown } from "@lucide/vue"
import { useShortcut } from "@ui-sdk/vue/shortcuts"
import { computed } from "vue"

import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/keyframery/menu"
import { SidebarLabel, SidebarMenuButton } from "@/components/keyframery/sidebar"

import { workspaces } from "../data"
import { icon } from "../kit"
import { useStore, workspaceOf } from "../store"
import WorkspaceMark from "./WorkspaceMark.vue"
import WorkspaceShortcut from "./WorkspaceShortcut.vue"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const current = computed(() => workspaceOf(state))
useShortcut("mod+1", () => actions.switchWorkspace(workspaces[0].id))
useShortcut("mod+2", () => actions.switchWorkspace(workspaces[1].id))
useShortcut("mod+3", () => actions.switchWorkspace(workspaces[2].id))
</script>

<template>
  <Menu>
    <MenuTrigger :aria-label="`Store: ${current.name}. Switch store`">
      <template #render="{ props }">
        <SidebarMenuButton v-bind="props" class="h-12 gap-2.5 px-2 data-open:bg-foreground/[0.05] group-data-collapsed/sidebar:px-[3px]">
          <WorkspaceMark :id="current.id" />
          <SidebarLabel class="flex min-w-0 flex-col gap-1 text-start">
            <span class="truncate text-[13px] leading-none font-semibold text-foreground">{{ current.name }}</span>
            <span class="truncate text-[11.5px] leading-none font-normal text-muted-foreground">{{ current.plan }}</span>
          </SidebarLabel>
          <ChevronsUpDown v-bind="icon" class="ms-auto shrink-0 text-muted-foreground transition-opacity group-data-collapsed/sidebar:opacity-0" />
        </SidebarMenuButton>
      </template>
    </MenuTrigger>
    <MenuContent align="start" class="w-64">
      <MenuGroup>
        <MenuGroupLabel>Stores</MenuGroupLabel>
        <MenuRadioGroup :value="current.id" @value-change="actions.switchWorkspace">
          <MenuRadioItem v-for="workspace in workspaces" :key="workspace.id" :value="workspace.id" :label="workspace.name" class="h-11 gap-2.5">
            <WorkspaceMark :id="workspace.id" size="sm" />
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="truncate leading-none">{{ workspace.name }}</span>
              <span class="truncate text-[11.5px] leading-none text-muted-foreground">{{ workspace.plan }}</span>
            </span>
            <WorkspaceShortcut :keys="workspace.shortcut" />
          </MenuRadioItem>
        </MenuRadioGroup>
      </MenuGroup>
    </MenuContent>
  </Menu>
</template>
