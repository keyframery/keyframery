<script setup lang="ts">
import { Monitor, Moon, Sun } from "@lucide/vue"
import { computed } from "vue"

import { Button } from "@/components/keyframery/button"
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/keyframery/menu"

import { useT } from "../i18n"
import { icon } from "../kit"
import { type Appearance, useStore } from "../store"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const t = useT()
const theme = computed(() => state.appearance.theme)
const glyph = computed(() => theme.value === "dark" ? Moon : theme.value === "light" ? Sun : Monitor)
</script>

<template>
  <Menu>
    <MenuTrigger :aria-label="`${t('Theme')}: ${t(theme === 'dark' ? 'Dark' : theme === 'light' ? 'Light' : 'System')}`">
      <template #render="{ props }">
        <Button v-bind="props" variant="ghost" size="icon" class="hidden sm:inline-flex">
          <component :is="glyph" v-bind="icon" />
        </Button>
      </template>
    </MenuTrigger>
    <MenuContent align="end" class="w-40">
      <MenuRadioGroup :value="theme" @value-change="(value: unknown) => actions.setAppearance({ theme: value as Appearance['theme'] })">
        <MenuRadioItem value="light" :label="t('Light')">
          <Sun v-bind="icon" class="text-muted-foreground" />
          {{ t("Light") }}
        </MenuRadioItem>
        <MenuRadioItem value="dark" :label="t('Dark')">
          <Moon v-bind="icon" class="text-muted-foreground" />
          {{ t("Dark") }}
        </MenuRadioItem>
        <MenuRadioItem value="system" :label="t('System')">
          <Monitor v-bind="icon" class="text-muted-foreground" />
          {{ t("System") }}
        </MenuRadioItem>
      </MenuRadioGroup>
    </MenuContent>
  </Menu>
</template>
