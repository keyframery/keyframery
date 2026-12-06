<script setup lang="ts">
import { ref, watch } from "vue"

import { SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu } from "@/components/keyframery/sidebar"

import { useT } from "../i18n"
import type { NavGroup } from "../routes"
import NavEntry from "./NavEntry.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ group: NavGroup; active: boolean }>()
const t = useT()
const open = ref(props.active || props.group.label === "Dashboards" || props.group.label === "Apps")
watch(() => props.active, (active) => {
  if (active) open.value = true
})
</script>

<template>
  <SidebarGroup v-model:open="open" collapsible>
    <SidebarGroupLabel>{{ t(group.label) }}</SidebarGroupLabel>
    <SidebarGroupContent>
      <SidebarMenu>
        <NavEntry v-for="item in group.items" :key="item.to" :item="item" />
      </SidebarMenu>
    </SidebarGroupContent>
  </SidebarGroup>
</template>
