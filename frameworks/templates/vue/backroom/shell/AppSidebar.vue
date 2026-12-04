<script setup lang="ts">
import { computed } from "vue"

import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu } from "@/components/keyframery/sidebar"
import { cn } from "@/lib/utils"

import { SidebarAccount, WorkspaceSwitcher } from "../account"
import { useRouter } from "../router"
import { nav } from "../routes"
import NavEntry from "./NavEntry.vue"

defineOptions({ inheritAttrs: false })
const router = useRouter()
const groups = computed(() => nav.map((g) => ({ ...g, items: g.items.filter((item) => router.exists(item.to)) })).filter((g) => g.items.length))
const sidebarClass = cn(
  "sticky top-0 h-svh data-mobile:fixed data-mobile:h-svh",
  "rtl:data-mobile:right-0 rtl:data-mobile:left-auto rtl:data-mobile:translate-x-[calc(100%+48px)] rtl:data-mobile:data-open:translate-x-0",
  "rtl:not-data-mobile:shadow-[inset_1px_0_0_rgb(0_0_0/0.07)] dark:rtl:not-data-mobile:shadow-[inset_1px_0_0_rgb(255_255_255/0.07)]",
  "group-data-[sidebar-style=inset]/shell:not-data-mobile:bg-transparent group-data-[sidebar-style=inset]/shell:not-data-mobile:shadow-none",
  "group-data-[sidebar-style=floating]/shell:not-data-mobile:m-2 group-data-[sidebar-style=floating]/shell:not-data-mobile:h-[calc(100svh-1rem)] group-data-[sidebar-style=floating]/shell:not-data-mobile:top-2 group-data-[sidebar-style=floating]/shell:not-data-mobile:rounded-[14px]",
  "group-data-[sidebar-style=floating]/shell:not-data-mobile:bg-background group-data-[sidebar-style=floating]/shell:not-data-mobile:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.08),0_12px_32px_-12px_rgb(0_0_0/0.16)]",
  "dark:group-data-[sidebar-style=floating]/shell:not-data-mobile:bg-card dark:group-data-[sidebar-style=floating]/shell:not-data-mobile:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_12px_32px_-12px_rgb(0_0_0/0.7)]",
)
</script>

<template>
  <Sidebar aria-label="Main navigation" :class="sidebarClass">
    <SidebarHeader class="h-auto px-2 pt-2 pb-1">
      <WorkspaceSwitcher />
    </SidebarHeader>
    <SidebarContent class="pt-2">
      <SidebarGroup v-for="group in groups" :key="group.label">
        <SidebarGroupLabel>{{ group.label }}</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <NavEntry v-for="item in group.items" :key="item.to" :item="item" />
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
    <SidebarFooter>
      <SidebarAccount />
    </SidebarFooter>
  </Sidebar>
</template>
