<script setup lang="ts">
import { SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu } from "@/components/keyframery/sidebar"

import { useT } from "../i18n"
import type { NavGroup } from "../routes"
import NavEntry from "./NavEntry.vue"

defineOptions({ inheritAttrs: false })
defineProps<{ group: NavGroup; open: boolean }>()
const emit = defineEmits<{ openChange: [open: boolean] }>()
const t = useT()
</script>

<template>
  <SidebarGroup :open="open" @open-change="emit('openChange', $event)" collapsible>
    <SidebarGroupLabel>{{ t(group.label) }}</SidebarGroupLabel>
    <SidebarGroupContent>
      <SidebarMenu>
        <NavEntry v-for="item in group.items" :key="item.to" :item="item" />
      </SidebarMenu>
    </SidebarGroupContent>
  </SidebarGroup>
</template>
