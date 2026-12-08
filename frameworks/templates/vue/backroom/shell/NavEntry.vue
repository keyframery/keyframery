<script setup lang="ts">
import { ChevronRight } from "@lucide/vue"
import { CollapsibleTrigger as CollapsibleTriggerPart } from "@ui-sdk/vue/collapsible"
import { computed, mergeProps, ref, watch } from "vue"

import { Collapsible, CollapsiblePanel } from "@/components/keyframery/collapsible"
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuTrigger } from "@/components/keyframery/menu"
import { SidebarLabel, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/keyframery/sidebar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/keyframery/tooltip"

import { icon } from "../kit"
import { linkProps, useRouter } from "../router"
import type { NavItem } from "../routes"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const { item } = defineProps<{ item: NavItem }>()
const { state } = useStore()
const router = useRouter()
const sidebar = useSidebar()
const rail = computed(() => sidebar.collapsed.value && !sidebar.isMobile.value)
const children = computed(() => (item.children ?? []).filter((child) => router.exists(child.to)))
const count = computed(() => item.badge?.(state) ?? 0)
const isActive = (to: string) => router.path === to || (to !== "/" && router.path.startsWith(`${to}/`))
const activeChild = computed(() => children.value.find((child) => child.to === item.to ? router.path === child.to : isActive(child.to)))
const open = ref(!!activeChild.value)
watch(activeChild, (child) => {
  if (child) open.value = true
})
</script>

<template>
  <SidebarMenuItem>
    <template v-if="!children.length">
      <Tooltip v-if="rail">
        <TooltipTrigger>
          <template #render="{ props }">
            <SidebarMenuButton v-bind="mergeProps(props, linkProps(router, item.to))" :is-active="isActive(item.to)" :aria-label="item.label">
              <component :is="item.icon" v-if="item.icon" v-bind="icon" class="rtl:[&.lucide-chevron-right]:-scale-x-100" />
              <SidebarLabel>{{ item.label }}</SidebarLabel>
              <SidebarMenuBadge v-if="count > 0" :aria-label="`${count} to do`">{{ count }}</SidebarMenuBadge>
            </SidebarMenuButton>
          </template>
        </TooltipTrigger>
        <TooltipContent side="right">{{ count > 0 ? `${item.label} · ${count}` : item.label }}</TooltipContent>
      </Tooltip>
      <SidebarMenuButton v-else v-bind="linkProps(router, item.to)" :is-active="isActive(item.to)">
        <component :is="item.icon" v-if="item.icon" v-bind="icon" class="rtl:[&.lucide-chevron-right]:-scale-x-100" />
        <SidebarLabel>{{ item.label }}</SidebarLabel>
        <SidebarMenuBadge v-if="count > 0" :aria-label="`${count} to do`">{{ count }}</SidebarMenuBadge>
      </SidebarMenuButton>
    </template>
    <Menu v-else-if="rail">
      <MenuTrigger :aria-label="item.label">
        <template #render="{ props }">
          <SidebarMenuButton v-bind="props" :is-active="!!activeChild">
            <component :is="item.icon" v-if="item.icon" v-bind="icon" class="rtl:[&.lucide-chevron-right]:-scale-x-100" />
            <SidebarLabel>{{ item.label }}</SidebarLabel>
            <SidebarMenuBadge v-if="count > 0" :aria-label="`${count} to do`">{{ count }}</SidebarMenuBadge>
          </SidebarMenuButton>
        </template>
      </MenuTrigger>
      <MenuContent side="right" align="start" class="w-56">
        <MenuGroup>
          <MenuGroupLabel>{{ item.label }}</MenuGroupLabel>
          <MenuItem v-for="child in children" :key="child.to">
            <template #render="{ props }">
              <a v-bind="mergeProps(props, linkProps(router, child.to))" :aria-current="child === activeChild ? 'page' : undefined">{{ child.label }}</a>
            </template>
          </MenuItem>
        </MenuGroup>
      </MenuContent>
    </Menu>
    <Collapsible v-else v-model:open="open">
      <CollapsibleTriggerPart>
        <template #render="{ props }">
          <SidebarMenuButton v-bind="props" class="group/nav-parent">
            <component :is="item.icon" v-if="item.icon" v-bind="icon" class="rtl:[&.lucide-chevron-right]:-scale-x-100" />
            <SidebarLabel>{{ item.label }}</SidebarLabel>
            <SidebarMenuBadge v-if="count > 0" :aria-label="`${count} to do`">{{ count }}</SidebarMenuBadge>
            <ChevronRight v-bind="icon" class="ms-auto size-3.5 text-muted-foreground transition-[rotate] duration-[calc(280ms*var(--kf-speed,1))] ease-spring group-data-[panel-open]/nav-parent:rotate-90 rtl:-scale-x-100 motion-reduce:transition-none" />
          </SidebarMenuButton>
        </template>
      </CollapsibleTriggerPart>
      <CollapsiblePanel>
        <SidebarMenu class="relative ms-[1.375rem] mt-px border-s border-border ps-2">
          <SidebarMenuItem v-for="child in children" :key="child.to">
            <SidebarMenuButton v-bind="linkProps(router, child.to)" :is-active="child === activeChild" class="h-7 text-[12.5px]">
              <SidebarLabel>{{ child.label }}</SidebarLabel>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </CollapsiblePanel>
    </Collapsible>
  </SidebarMenuItem>
</template>
