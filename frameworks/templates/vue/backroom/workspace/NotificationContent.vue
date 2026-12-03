<script setup lang="ts">
import { ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/keyframery/item"
import { cn } from "@/lib/utils"
import type { Notification } from "../data"
import { time } from "../format"
import { icon } from "../kit"
import { KIND_ICON } from "../notifications"

defineOptions({ inheritAttrs: false })
defineProps<{ item: Notification }>()
</script>

<template>
  <ItemMedia variant="icon" class="size-9 rounded-[10px]">
    <component :is="KIND_ICON[item.kind]" v-bind="icon" />
  </ItemMedia>
  <ItemContent class="gap-0.5">
    <ItemTitle :class="cn('text-[13.5px]', item.read ? 'font-medium' : 'font-semibold')">{{ item.title }}</ItemTitle>
    <ItemDescription class="text-[12.5px]">{{ item.body }}</ItemDescription>
  </ItemContent>
  <span class="flex shrink-0 items-center gap-2 self-start pt-0.5 text-[12px] text-muted-foreground tabular-nums">
    {{ time(item.at) }}
    <span
      :aria-label="item.read ? undefined : 'Unread'"
      :class="cn('size-2 rounded-full', item.read ? 'bg-transparent' : 'bg-[var(--chart-1)]')"
    />
  </span>
</template>
