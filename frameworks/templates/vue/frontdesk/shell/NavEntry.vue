<script setup lang="ts">
import { Button as ButtonPart } from "@ui-sdk/vue/button"
import { computed, mergeProps } from "vue"

import { SidebarLabel, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/keyframery/sidebar"

import { count as formatCount } from "../format"
import { useT } from "../i18n"
import { icon } from "../kit"
import { linkProps, useRouter } from "../router"
import type { NavLink } from "../routes"
import { badgeLabel, isActive } from "../shell"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ item: NavLink }>()
const { state } = useStore()
const router = useRouter()
const sidebar = useSidebar()
const t = useT()
const count = computed(() => props.item.badge?.(state) ?? 0)
const badge = computed(() => formatCount(count.value, state.appearance.language))
const active = computed(() => isActive(router.path, props.item.to))
const link = computed(() => linkProps(router, props.item.to, () => {
  if (sidebar.isMobile.value) sidebar.setOpenMobile(false)
}))
</script>

<template>
  <SidebarMenuItem>
    <SidebarMenuButton v-bind="link" :is-active="active" :aria-current="active ? 'page' : undefined" class="text-start">
      <template #render="{ props: menu, children }">
        <ButtonPart v-bind="menu">
          <template #render="{ props: button, children: content }">
            <a v-bind="mergeProps(button, { href: link.href })"><component :is="content" /></a>
          </template>
          <component :is="children" />
        </ButtonPart>
      </template>
      <component :is="item.icon" v-if="item.icon" v-bind="icon" />
      <SidebarLabel>{{ t(item.label) }}</SidebarLabel>
      <SidebarMenuBadge v-if="count > 0" role="img" :aria-label="badgeLabel(state, item, badge)">{{ badge }}</SidebarMenuBadge>
    </SidebarMenuButton>
  </SidebarMenuItem>
</template>
