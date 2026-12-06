<script setup lang="ts">
import { ChevronDown } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuTrigger } from "@/components/keyframery/menu"
import { SidebarMenuButton } from "@/components/keyframery/sidebar"
import { cn } from "@/lib/utils"

import { count as formatCount } from "../format"
import { useT } from "../i18n"
import { icon } from "../kit"
import { linkProps, useRouter } from "../router"
import type { NavGroup } from "../routes"
import { badgeLabel, isActive } from "../shell"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ group: NavGroup; rail?: boolean }>(), { rail: false })
const { state } = useStore()
const router = useRouter()
const t = useT()
const active = computed(() => props.group.items.some((item) => isActive(router.path, item.to)))
const items = computed(() => props.group.items.map((item) => {
  const count = item.badge?.(state) ?? 0
  return { item, count, badge: formatCount(count, state.appearance.language) }
}))
</script>

<template>
  <Menu>
    <MenuTrigger :aria-label="t(group.label)">
      <template #render="{ props: trigger }">
        <SidebarMenuButton v-if="rail" v-bind="trigger" :is-active="active">
          <component :is="group.icon" v-bind="icon" />
        </SidebarMenuButton>
        <Button v-else v-bind="trigger" variant="ghost" size="sm" :class="cn('shrink-0', active && 'bg-foreground/[0.06]')">
          {{ t(group.label) }} <ChevronDown v-bind="icon" class="size-3 opacity-65" />
        </Button>
      </template>
    </MenuTrigger>
    <MenuContent align="start" :side="rail ? (state.appearance.dir === 'rtl' ? 'left' : 'right') : 'bottom'" class="max-h-[min(65svh,440px)] w-52 overflow-y-auto">
      <MenuGroup>
        <MenuGroupLabel v-if="rail">{{ t(group.label) }}</MenuGroupLabel>
        <MenuItem v-for="{ item, count, badge } in items" :key="item.to">
          <template #render="{ props: entry, children }">
            <a v-bind="mergeProps(entry, linkProps(router, item.to))" :aria-current="isActive(router.path, item.to) ? 'page' : undefined"><component :is="children" /></a>
          </template>
          <component :is="item.icon" v-if="item.icon" v-bind="icon" />
          {{ t(item.label) }}
          <span v-if="count > 0" role="img" :aria-label="badgeLabel(state, item, badge)" class="ms-auto text-xs text-muted-foreground tabular-nums">{{ badge }}</span>
        </MenuItem>
      </MenuGroup>
    </MenuContent>
  </Menu>
</template>
