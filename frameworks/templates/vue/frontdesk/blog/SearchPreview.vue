<script setup lang="ts">
import { computed } from "vue"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"

import type { Post } from "../data"
import { useT } from "../i18n"

const props = defineProps<{ post: Pick<Post, "title" | "slug" | "excerpt"> }>()
const t = useT()
const title = computed(() => `${props.post.title || t("Untitled post")} · Larkspur`)
</script>

<template>
  <Card class="min-w-0">
    <CardHeader>
      <CardTitle>
        <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
        {{ t("Search preview") }}
      </CardTitle>
      <CardDescription>{{ t("How the post can appear in search results.") }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div class="flex min-w-0 flex-col gap-1" dir="ltr">
        <p class="truncate text-[12px] text-muted-foreground">larkspur.example › blog › {{ post.slug || "…" }}</p>
        <p class="line-clamp-2 text-[15px] leading-snug font-medium text-[color:var(--chart-1)]" dir="auto">{{ title }}</p>
        <p class="line-clamp-3 text-[13px] leading-relaxed text-muted-foreground" dir="auto">{{ post.excerpt || t("The excerpt appears here.") }}</p>
      </div>
      <p v-if="title.length > 60" class="mt-3 text-[12px] text-muted-foreground">{{ t("Titles over 60 characters may be cut short.") }}</p>
    </CardContent>
  </Card>
</template>
