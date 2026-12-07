<script setup lang="ts">
import { Bell, BellOff } from "@lucide/vue"
import { computed, mergeProps, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"
import { Item } from "@/components/keyframery/item"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/keyframery/popover"
import { ScrollArea, ScrollAreaContent, ScrollAreaScrollbar, ScrollAreaThumb, ScrollAreaViewport } from "@/components/keyframery/scroll-area"

import { count } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import NotificationRow from "./NotificationRow.vue"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const language = useLanguage()
const open = ref(false)
const list = computed(() => state.notifications.filter((n) => !n.to || router.canOpen(n.to)).sort((a, b) => b.at.localeCompare(a.at)))
const ids = computed(() => list.value.filter((n) => !n.read).map((n) => n.id))
const unread = computed(() => ids.value.length)
const unreadLabel = computed(() => t("{count} unread").replace("{count}", count(unread.value, language.value)))
const opened = (id: string, read: boolean) => () => {
  if (!read) actions.markNotificationsRead([id])
  open.value = false
}
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger :aria-label="unread ? `${t('Notifications')} · ${unreadLabel}` : t('Notifications')">
      <template #render="{ props }">
        <Button v-bind="props" variant="ghost" size="icon" class="relative">
          <Bell v-bind="icon" />
          <span v-if="unread > 0" role="img" :aria-label="t('Unread')" class="absolute top-1.5 end-1.5 size-2 rounded-full bg-[var(--chart-1)] shadow-[0_0_0_2px_var(--background)]" />
        </Button>
      </template>
    </PopoverTrigger>
    <PopoverContent align="end" class="flex w-[min(380px,calc(100vw-16px))] flex-col p-0 [--popover-padding:0]">
      <div class="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
        <PopoverTitle class="text-[14px] font-semibold">
          {{ t("Notifications") }}<span v-if="unread > 0" class="ms-2 text-[12px] font-medium text-muted-foreground tabular-nums">{{ count(unread, language) }}</span>
        </PopoverTitle>
        <Button size="sm" variant="ghost" :disabled="!unread" class="-me-1.5" @click="actions.markNotificationsRead(ids)">
          {{ t("Mark all read") }}
        </Button>
      </div>
      <Empty v-if="list.length === 0" class="py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon"><BellOff v-bind="icon" /></EmptyMedia>
          <EmptyTitle>{{ t("You're all caught up") }}</EmptyTitle>
          <EmptyDescription>{{ t("Deal updates, tickets and team activity appear here.") }}</EmptyDescription>
        </EmptyHeader>
      </Empty>
      <ScrollArea v-else class="flex min-h-0 flex-col overflow-hidden [--scroll-area-fade:8px] [--notification-rows:6] [@media(max-height:660px)]:[--notification-rows:5] [@media(max-height:530px)]:[--notification-rows:4] [@media(max-height:440px)]:[--notification-rows:3]">
        <ScrollAreaViewport class="h-auto min-h-0 flex-auto max-h-[calc(var(--notification-rows)*4rem+0.375rem)] snap-y snap-proximity scroll-pt-1.5">
          <ScrollAreaContent>
            <ul class="flex flex-col px-1.5 pt-1.5" :aria-label="t('Notifications')">
              <li v-for="n in list" :key="n.id" class="h-16 snap-start [&>[data-slot=item]]:h-full [&>[data-slot=item]]:flex-nowrap [&>[data-slot=item]]:py-2!">
                <Item v-if="n.to && router.canOpen(n.to)" size="sm" class="rounded-[10px] px-2.5 hover:bg-foreground/[0.04]">
                  <template #render="{ props }">
                    <a v-bind="mergeProps(props, linkProps(router, n.to!, opened(n.id, n.read)))">
                      <NotificationRow :notification="n" />
                    </a>
                  </template>
                </Item>
                <Item v-else size="sm" class="rounded-[10px] px-2.5" :data-unread="n.read ? undefined : ''">
                  <NotificationRow :notification="n" />
                </Item>
              </li>
            </ul>
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar>
          <ScrollAreaThumb />
        </ScrollAreaScrollbar>
      </ScrollArea>
      <div v-if="router.exists('/notifications')" class="shrink-0 border-t border-border p-1.5">
        <Button variant="ghost" size="sm" class="w-full">
          <template #render="{ props, children }">
            <a v-bind="mergeProps(props, linkProps(router, '/notifications', () => { open = false }))"><component :is="children" /></a>
          </template>
          {{ t("See all notifications") }}
        </Button>
      </div>
    </PopoverContent>
  </Popover>
</template>
