<script setup lang="ts">
/* The bell opens a popover of store notifications, newest first. */
import { Bell, BellOff } from "@lucide/vue"
import { computed, mergeProps, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"
import { Item } from "@/components/keyframery/item"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/keyframery/popover"
import { ScrollArea, ScrollAreaContent, ScrollAreaScrollbar, ScrollAreaThumb, ScrollAreaViewport } from "@/components/keyframery/scroll-area"

import { icon } from "./kit"
import NotificationRow from "./notifications/NotificationRow.vue"
import { linkProps, useRouter } from "./router"
import { unreadCount, useStore } from "./store"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const router = useRouter()
const open = ref(false)
const close = () => { open.value = false }
const unread = computed(() => unreadCount(state))
const list = computed(() => [...state.notifications].sort((a, b) => b.at.localeCompare(a.at)))

function read(id: string) {
  actions.markNotificationsRead([id])
  close()
}
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger :aria-label="unread ? `Notifications, ${unread} unread` : 'Notifications'">
      <template #render="{ props }">
        <Button v-bind="props" variant="ghost" size="icon" class="relative">
          <Bell v-bind="icon" />
          <span v-if="unread > 0" aria-hidden="true" class="absolute top-1.5 end-1.5 size-2 rounded-full bg-[var(--chart-1)] shadow-[0_0_0_2px_var(--background)]" />
        </Button>
      </template>
    </PopoverTrigger>
    <PopoverContent align="end" class="w-[min(380px,calc(100vw-16px))] p-0 [--popover-padding:0]">
      <div class="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <PopoverTitle class="text-[14px] font-semibold">
          Notifications
          <span v-if="unread > 0" class="ms-2 text-[12px] font-medium text-muted-foreground tabular-nums">{{ unread }} new</span>
        </PopoverTitle>
        <Button size="sm" variant="ghost" :disabled="!unread" class="-me-1.5" @click="actions.markNotificationsRead('all')">
          Mark all read
        </Button>
      </div>
      <Empty v-if="!list.length" class="py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon"><BellOff v-bind="icon" /></EmptyMedia>
          <EmptyTitle>You're all caught up</EmptyTitle>
          <EmptyDescription>New orders, low stock and payouts show up here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
      <ScrollArea v-else class="max-h-[min(420px,60vh)]">
        <ScrollAreaViewport class="max-h-[min(420px,60vh)]">
          <ScrollAreaContent>
            <ul class="flex flex-col p-1.5" aria-label="Notifications">
              <li v-for="notification in list" :key="notification.id">
                <Item v-if="notification.to && router.exists(notification.to)" size="sm" class="rounded-[10px] px-2.5 hover:bg-foreground/[0.04]">
                  <template #render="{ props }">
                    <a v-bind="mergeProps(props, linkProps(router, notification.to!, () => read(notification.id)))">
                      <NotificationRow :notification="notification" />
                    </a>
                  </template>
                </Item>
                <Item v-else size="sm" class="rounded-[10px] px-2.5" :data-unread="notification.read ? undefined : ''">
                  <NotificationRow :notification="notification" />
                </Item>
              </li>
            </ul>
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar>
          <ScrollAreaThumb />
        </ScrollAreaScrollbar>
      </ScrollArea>
      <div v-if="router.exists('/notifications')" class="border-t border-border p-1.5">
        <Button variant="ghost" size="sm" class="w-full">
          See all notifications
          <template #render="{ props, children }">
            <a v-bind="mergeProps(props, linkProps(router, '/notifications', close))"><component :is="children" /></a>
          </template>
        </Button>
      </div>
    </PopoverContent>
  </Popover>
</template>
