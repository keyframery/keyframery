<script setup lang="ts">
import { computed } from "vue"

import { Button } from "@/components/keyframery/button"
import { Menu, MenuTrigger } from "@/components/keyframery/menu"

import { useT } from "../i18n"
import { PersonAvatar } from "../kit"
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
        <Button v-bind="props" variant="ghost" size="icon" class="rounded-full p-0 shadow-none dark:shadow-none">
          <PersonAvatar :person="person" size="md" />
        </Button>
      </template>
    </MenuTrigger>
    <AccountMenuContent align="end" />
  </Menu>
</template>
