<script setup lang="ts">
import { icon } from "../kit"
import type { projectActivity } from "../projects-detail"
import { ProjectDate } from "../projects-kit"

defineOptions({ inheritAttrs: false })
defineProps<{ entries: ReturnType<typeof projectActivity> }>()
</script>

<template>
  <ol class="divide-y divide-border">
    <li v-for="{ id, at, label, text, glyph } in entries" :key="id" class="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <span class="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><component :is="glyph" v-bind="icon" /></span>
      <div class="min-w-0 flex-1 space-y-0.5">
        <div class="font-medium">{{ label }}</div>
        <div class="text-muted-foreground wrap-anywhere"><bdi>{{ text }}</bdi></div>
      </div>
      <span class="shrink-0 text-xs text-muted-foreground"><ProjectDate :value="at" /></span>
    </li>
  </ol>
</template>
