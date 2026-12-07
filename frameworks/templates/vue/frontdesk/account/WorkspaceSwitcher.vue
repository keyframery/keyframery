<script setup lang="ts">
import { Button as ButtonPart } from "@ui-sdk/vue/button"
import { computed, mergeProps } from "vue"

import { SidebarLabel, SidebarMenuButton } from "@/components/keyframery/sidebar"

import { translate, useLanguage } from "../i18n"
import { WorkspaceMark } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const { state } = useStore()
const router = useRouter()
const language = useLanguage()
const home = computed(() => linkProps(router, "/"))
const plan = computed(() => state.plans.find(({ id }) => id === state.workspacePlanId))
</script>

<template>
  <SidebarMenuButton v-bind="home" :aria-label="state.settings.name" class="h-12 gap-2.5 px-2 group-data-collapsed/sidebar:px-[3px]">
    <template #render="{ props: menu, children }">
      <ButtonPart v-bind="menu">
        <template #render="{ props: button, children: content }">
          <a v-bind="mergeProps(button, { href: home.href })"><component :is="content" /></a>
        </template>
        <component :is="children" />
      </ButtonPart>
    </template>
    <WorkspaceMark />
    <SidebarLabel class="flex min-w-0 flex-col gap-1 text-start">
      <span class="truncate text-[13px] leading-none font-semibold">{{ state.settings.name }}</span>
      <span class="truncate text-[11.5px] leading-none font-normal opacity-75">{{ plan && translate(language, plan.name) }}</span>
    </SidebarLabel>
  </SidebarMenuButton>
</template>
