<script setup lang="ts">
import { computed } from "vue"

import { useT } from "../i18n"
import { useNavigation } from "../shell"
import GroupMenu from "./GroupMenu.vue"

defineOptions({ inheritAttrs: false })
const navigation = useNavigation()
const groups = computed(navigation)
const t = useT()
</script>

<template>
  <nav data-fd-top-nav="" :aria-label="t('Main navigation')" class="flex min-w-0 flex-wrap gap-1 border-y border-border bg-background px-[var(--fd-page-x)] py-1.5">
    <GroupMenu v-for="group in groups" :key="group.label" :group="group" />
  </nav>
</template>
