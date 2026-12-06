<script setup lang="ts">
import { ArrowUpRight } from "@lucide/vue"
import { mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"

import type { HelpArticle } from "../data"
import { articlePath } from "../help-topics"
import { icon } from "../kit"
import { linkProps, useRouter } from "../router"

defineProps<{ article: HelpArticle; publicPage: boolean; showSummary?: boolean }>()
const router = useRouter()
</script>

<template>
  <li>
    <Button variant="ghost" class="h-auto min-h-10 w-full justify-between gap-3 rounded-md bg-none! px-1 py-2.5 text-start whitespace-normal shadow-none!">
      <template #render="{ props, children }">
        <a v-bind="mergeProps(props, linkProps(router, articlePath(article, publicPage)))"><component :is="children" /></a>
      </template>
      <span class="min-w-0" lang="en" dir="auto">
        <span class="block break-words font-medium">{{ article.title }}</span>
        <span v-if="showSummary" class="mt-1 block text-[12px] leading-relaxed text-muted-foreground">{{ article.summary }}</span>
      </span>
      <ArrowUpRight v-bind="icon" class="shrink-0 text-muted-foreground rtl:-scale-x-100" />
    </Button>
  </li>
</template>
