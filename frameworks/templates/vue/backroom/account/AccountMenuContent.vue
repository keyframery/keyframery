<script setup lang="ts">
import { Keyboard, LogOut, SlidersHorizontal } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { MenuContent, MenuGroup, MenuItem, MenuItemIcon, MenuSeparator } from "@/components/keyframery/menu"

import { icon, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { accountLinks } from "../routes"
import { useShellState } from "../shell-state"
import { me, useStore } from "../store"

defineOptions({ inheritAttrs: false })
defineProps<{ align: "start" | "end" }>()

const { state } = useStore()
const router = useRouter()
const { setOpen } = useShellState()
const person = computed(() => me(state) ?? undefined)
const links = computed(() => accountLinks.filter((link) => router.exists(link.to)))
</script>

<template>
  <MenuContent :align="align" class="w-64">
    <div class="flex items-center gap-2.5 px-2 pt-1.5 pb-2">
      <PersonAvatar v-if="person" :person="person" size="md" />
      <div class="flex min-w-0 flex-col gap-1">
        <span class="truncate text-[13px] leading-none font-semibold">{{ person?.name }}</span>
        <span class="truncate text-[12px] leading-none text-muted-foreground">{{ person?.email }}</span>
      </div>
    </div>
    <MenuSeparator />
    <template v-if="links.length">
      <MenuGroup>
        <MenuItem v-for="link in links" :key="link.to">
          <template #render="{ props }">
            <a v-bind="mergeProps(props, linkProps(router, link.to))">
              <MenuItemIcon v-if="link.icon"><component :is="link.icon" v-bind="icon" /></MenuItemIcon>
              {{ link.label }}
            </a>
          </template>
        </MenuItem>
      </MenuGroup>
      <MenuSeparator />
    </template>
    <MenuGroup>
      <MenuItem @click="setOpen('appearance', true)">
        <MenuItemIcon><SlidersHorizontal v-bind="icon" /></MenuItemIcon>
        Appearance
      </MenuItem>
      <MenuItem shortcut="shift+?" @click="setOpen('shortcuts', true)">
        <MenuItemIcon><Keyboard v-bind="icon" /></MenuItemIcon>
        Keyboard shortcuts
      </MenuItem>
    </MenuGroup>
    <MenuSeparator />
    <MenuItem destructive @click="setOpen('signOut', true)">
      <MenuItemIcon><LogOut v-bind="icon" class="rtl:-scale-x-100" /></MenuItemIcon>
      Sign out
    </MenuItem>
  </MenuContent>
</template>
