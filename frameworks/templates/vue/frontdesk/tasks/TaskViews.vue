<script setup lang="ts">
import { LayoutGrid, ListChecks } from "@lucide/vue"
import { mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"

import { useT } from "../i18n"
import { icon } from "../kit"
import { linkProps, useRouter } from "../router"

defineOptions({ inheritAttrs: false })
defineProps<{ view: "board" | "todo" }>()
const router = useRouter()
const t = useT()
const views = [
  { id: "board", label: "Board", to: "/tasks", glyph: LayoutGrid },
  { id: "todo", label: "Todo", to: "/tasks/todo", glyph: ListChecks },
] as const
</script>

<template>
  <nav :aria-label="t('Tasks')" class="flex items-center gap-1">
    <Button v-for="item in views" :key="item.id" size="sm" :variant="view === item.id ? 'default' : 'ghost'">
      <template #render="{ props, children }">
        <a v-bind="mergeProps(props, linkProps(router, item.to))" :aria-current="view === item.id ? 'page' : undefined"><component :is="children" /></a>
      </template>
      <component :is="item.glyph" v-bind="icon" />{{ t(item.label) }}
    </Button>
  </nav>
</template>
