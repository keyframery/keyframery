<script setup lang="ts">
import { Keyboard, LockKeyhole, LogOut, Shield, SlidersHorizontal } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { MenuContent, MenuGroup, MenuItem, MenuItemIcon, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuSub, MenuSubContent, MenuSubTrigger } from "@/components/keyframery/menu"

import { translate, useLanguage, useT } from "../i18n"
import { icon, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { accountLinks } from "../routes"
import { useShellState } from "../shell-state"
import { effectiveRole, me, useStore } from "../store"

defineOptions({ inheritAttrs: false })
defineProps<{ align: "start" | "end" }>()
const { state, actions } = useStore()
const router = useRouter()
const { setOpen } = useShellState()
const t = useT()
const language = useLanguage()
const person = computed(() => me(state))
const links = computed(() => accountLinks.filter((link) => router.canOpen(link.to)))
const roleName = computed(() => {
  const role = effectiveRole(state)
  return role ? translate(language.value, role.name) : undefined
})
const otherRoles = computed(() => state.roles.filter(({ id }) => id !== person.value?.role))
const viewAs = (id: unknown) => {
  if (typeof id === "string") actions.setViewAs(id === "current" ? null : id)
}
function lock() {
  actions.lockSession()
  const next = router.path + (router.query.size ? `?${router.query}` : "")
  router.navigate(`/lock-screen?next=${encodeURIComponent(next)}`)
}
</script>

<template>
  <MenuContent :align="align" class="w-64">
    <div class="flex items-center gap-2.5 px-2 pt-1.5 pb-2">
      <PersonAvatar :person="person ?? undefined" size="md" />
      <div class="flex min-w-0 flex-col gap-1">
        <span class="truncate text-[13px] leading-none font-semibold">{{ person?.name }}</span>
        <span class="truncate text-[12px] leading-none text-muted-foreground" dir="ltr">{{ person?.email }}</span>
      </div>
    </div>
    <MenuSeparator />
    <MenuGroup>
      <MenuItem v-for="link in links" :key="link.to">
        <template #render="{ props, children }">
          <a v-bind="mergeProps(props, linkProps(router, link.to))"><component :is="children" /></a>
        </template>
        <MenuItemIcon v-if="link.icon"><component :is="link.icon" v-bind="icon" /></MenuItemIcon>
        {{ t(link.label) }}
      </MenuItem>
      <MenuItem @click="setOpen('appearance', true)">
        <MenuItemIcon><SlidersHorizontal v-bind="icon" /></MenuItemIcon>
        {{ t("Appearance") }}
      </MenuItem>
      <MenuItem shortcut="shift+?" @click="setOpen('shortcuts', true)">
        <MenuItemIcon><Keyboard v-bind="icon" /></MenuItemIcon>
        {{ t("Keyboard shortcuts") }}
      </MenuItem>
      <MenuSub v-if="person?.role === 'owner'">
        <MenuSubTrigger>
          <Shield v-bind="icon" />
          {{ t("View as") }}
          <span v-if="state.viewAs" class="ms-auto text-xs text-muted-foreground">{{ roleName }}</span>
        </MenuSubTrigger>
        <MenuSubContent class="w-44">
          <MenuRadioGroup :value="state.viewAs ?? 'current'" @value-change="viewAs">
            <MenuRadioItem value="current" :label="t('Your role')">{{ t("Your role") }}</MenuRadioItem>
            <MenuRadioItem v-for="role in otherRoles" :key="role.id" :value="role.id" :label="translate(language, role.name)">{{ translate(language, role.name) }}</MenuRadioItem>
          </MenuRadioGroup>
        </MenuSubContent>
      </MenuSub>
    </MenuGroup>
    <MenuSeparator />
    <MenuItem :data-agent-confirm="`Locks the screen for ${person?.name ?? 'the current account'}`" @click="lock">
      <MenuItemIcon><LockKeyhole v-bind="icon" /></MenuItemIcon>
      {{ t("Lock screen") }}
    </MenuItem>
    <MenuItem destructive @click="setOpen('signOut', true)">
      <MenuItemIcon><LogOut v-bind="icon" class="rtl:-scale-x-100" /></MenuItemIcon>
      {{ t("Sign out") }}
    </MenuItem>
  </MenuContent>
</template>
