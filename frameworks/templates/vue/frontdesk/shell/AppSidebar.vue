<script setup lang="ts">
import { computed, mergeProps, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuItem, useSidebar } from "@/components/keyframery/sidebar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/keyframery/tooltip"
import { cn } from "@/lib/utils"

import { SidebarAccount, WorkspaceSwitcher } from "../account"
import { useT } from "../i18n"
import { icon } from "../kit"
import { useRouter } from "../router"
import type { NavGroup } from "../routes"
import { isActive, useNavigation } from "../shell"
import { useStore } from "../store"
import GroupMenu from "./GroupMenu.vue"
import NavEntry from "./NavEntry.vue"
import NavigationGroup from "./NavigationGroup.vue"

defineOptions({ inheritAttrs: false })
const { state } = useStore()
const router = useRouter()
const sidebar = useSidebar()
const t = useT()
const navigation = useNavigation()
const groups = computed(navigation)
const activeGroup = computed(() => groups.value.find((group) => group.items.some(({ to }) => isActive(router.path, to))) ?? groups.value[0])
const chosen = ref<NavGroup["label"]>()
watch(() => router.path, () => { chosen.value = undefined })

const group = computed(() => groups.value.find(({ label }) => label === chosen.value) ?? activeGroup.value)
const isRail = computed(() => sidebar.collapsed.value && !sidebar.isMobile.value)
const isTwoColumn = computed(() => state.appearance.layout === "two-column" && !sidebar.isMobile.value && !isRail.value)
const hidden = computed(() => state.appearance.layout === "horizontal" && !sidebar.isMobile.value)

const sidebarClass = cn(
  "sticky top-0 h-svh max-md:not-data-mobile:hidden data-mobile:fixed data-mobile:h-svh",
  "rtl:data-mobile:right-0 rtl:data-mobile:left-auto rtl:data-mobile:translate-x-[calc(100%+48px)] rtl:data-mobile:data-open:translate-x-0",
  "rtl:not-data-mobile:shadow-[inset_1px_0_0_rgb(0_0_0/0.07)] dark:rtl:not-data-mobile:shadow-[inset_1px_0_0_rgb(255_255_255/0.07)]",
  "group-data-[sidebar-style=inset]/shell:not-data-mobile:bg-transparent group-data-[sidebar-style=inset]/shell:not-data-mobile:shadow-none",
  "group-data-[sidebar-style=floating]/shell:not-data-mobile:m-2 group-data-[sidebar-style=floating]/shell:not-data-mobile:h-[calc(100svh-1rem)] group-data-[sidebar-style=floating]/shell:not-data-mobile:top-2 group-data-[sidebar-style=floating]/shell:not-data-mobile:rounded-[14px]",
  "group-data-[sidebar-style=floating]/shell:not-data-mobile:bg-background group-data-[sidebar-style=floating]/shell:not-data-mobile:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.08),0_12px_32px_-12px_rgb(0_0_0/0.16)]",
  "dark:group-data-[sidebar-style=floating]/shell:not-data-mobile:bg-card dark:group-data-[sidebar-style=floating]/shell:not-data-mobile:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_12px_32px_-12px_rgb(0_0_0/0.7)]",
)
</script>

<template>
  <Sidebar v-if="!hidden" :aria-label="t('Main navigation')" :class="sidebarClass">
    <SidebarHeader class="h-auto px-2 pt-2 pb-1">
      <WorkspaceSwitcher />
    </SidebarHeader>
    <div v-if="isTwoColumn && group" class="flex min-h-0 flex-1 border-t border-border">
      <div class="flex w-14 shrink-0 flex-col items-center gap-1 overflow-y-auto border-e border-border py-2">
        <Tooltip v-for="entry in groups" :key="entry.label">
          <TooltipTrigger>
            <template #render="{ props }">
              <Button
                v-bind="mergeProps(props, { onClick: () => { chosen = entry.label } })"
                variant="ghost"
                size="icon"
                :aria-label="t(entry.label)"
                :aria-pressed="entry.label === group.label"
                class="aria-pressed:bg-foreground/10"
              >
                <component :is="entry.icon" v-bind="icon" />
              </Button>
            </template>
          </TooltipTrigger>
          <TooltipContent :side="state.appearance.dir === 'rtl' ? 'left' : 'right'">{{ t(entry.label) }}</TooltipContent>
        </Tooltip>
      </div>
      <SidebarContent class="pt-2">
        <SidebarGroup>
          <SidebarGroupLabel>{{ t(group.label) }}</SidebarGroupLabel>
          <SidebarMenu>
            <NavEntry v-for="item in group.items" :key="item.to" :item="item" />
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </div>
    <SidebarContent v-else :class="cn('pt-2', isRail && 'gap-1')">
      <SidebarMenu v-if="isRail">
        <SidebarMenuItem v-for="entry in groups" :key="entry.label"><GroupMenu :group="entry" rail /></SidebarMenuItem>
      </SidebarMenu>
      <template v-else>
        <NavigationGroup v-for="entry in groups" :key="entry.label" :group="entry" :active="entry === activeGroup" />
      </template>
    </SidebarContent>
    <SidebarFooter>
      <SidebarAccount />
    </SidebarFooter>
  </Sidebar>
</template>
