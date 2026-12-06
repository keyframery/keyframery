<script setup lang="ts">
import { ChevronsUpDown } from "@lucide/vue"
import { computed } from "vue"

import { Menu, MenuTrigger } from "@/components/keyframery/menu"
import { SidebarLabel, SidebarMenuButton } from "@/components/keyframery/sidebar"

import { useT } from "../i18n"
import { icon, PersonAvatar } from "../kit"
import { me, useStore } from "../store"
import AccountMenuContent from "./AccountMenuContent.vue"

defineOptions({ inheritAttrs: false })
const { state } = useStore()
const t = useT()
const person = computed(() => me(state))
</script>

<template>
  <Menu v-if="person">
    <MenuTrigger :aria-label="`${t('Account')} · ${person.name}`">
      <template #render="{ props }">
        <SidebarMenuButton v-bind="props" class="h-12 gap-2.5 px-2 data-open:bg-foreground/[0.05] group-data-collapsed/sidebar:px-1">
          <PersonAvatar :person="person" size="md" />
          <SidebarLabel class="flex min-w-0 flex-col gap-1 text-start">
            <span class="truncate text-[13px] leading-none font-medium">{{ person.name }}</span>
            <span class="truncate text-[11.5px] leading-none font-normal opacity-75" dir="ltr">{{ person.email }}</span>
          </SidebarLabel>
          <ChevronsUpDown v-bind="icon" class="ms-auto shrink-0 opacity-75 group-data-collapsed/sidebar:opacity-0" />
        </SidebarMenuButton>
      </template>
    </MenuTrigger>
    <AccountMenuContent align="start" />
  </Menu>
</template>
