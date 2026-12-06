<script setup lang="ts">
import { ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/keyframery/item"

import type { Notification } from "../data"
import { ago } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon } from "../kit"
import { KIND_ICON } from "../notifications"

defineOptions({ inheritAttrs: false })
defineProps<{ notification: Notification }>()
const t = useT()
const language = useLanguage()
</script>

<template>
  <ItemMedia variant="icon" class="size-8 rounded-[9px]">
    <component :is="KIND_ICON[notification.kind]" v-bind="icon" />
  </ItemMedia>
  <ItemContent class="gap-0.5">
    <ItemTitle class="flex w-full items-baseline gap-2 text-[13px]">
      <span class="min-w-0 flex-1 truncate">{{ notification.title }}</span>
      <span class="shrink-0 text-[11px] font-normal text-muted-foreground tabular-nums">{{ ago(notification.at, language) }}</span>
    </ItemTitle>
    <ItemDescription class="line-clamp-2 text-[12px] leading-[1.45]">{{ notification.body }}</ItemDescription>
  </ItemContent>
  <span v-if="!notification.read" role="img" :aria-label="t('Unread')" class="mt-1.5 size-2 shrink-0 self-start rounded-full bg-[var(--chart-1)]" />
</template>
