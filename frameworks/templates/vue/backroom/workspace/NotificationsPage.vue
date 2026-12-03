<script setup lang="ts">
import { computed, mergeProps } from "vue"
import { Check } from "@lucide/vue"
import { Button } from "@/components/keyframery/button"
import { Card } from "@/components/keyframery/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/keyframery/empty"
import { Item } from "@/components/keyframery/item"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import type { Notification } from "../data"
import { date } from "../format"
import { PageHeader, icon, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import NotificationContent from "./NotificationContent.vue"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const router = useRouter()
const show = computed(() => router.query.get("show") === "unread" ? "unread" : "all")
const unread = computed(() => state.notifications.filter((n) => !n.read).length)

const groups = computed(() => {
  const list = state.notifications
    .filter((n) => show.value === "all" || !n.read)
    .sort((a, b) => b.at.localeCompare(a.at))
  const result: { label: string; items: Notification[] }[] = []
  const now = Date.now()
  for (const n of list) {
    const days = Math.floor((now - Date.parse(n.at)) / 86_400_000)
    const label = days < 1 ? "Today" : days < 2 ? "Yesterday" : date(n.at)
    const last = result[result.length - 1]
    if (last?.label === label) last.items.push(n)
    else result.push({ label, items: [n] })
  }
  return result
})
</script>

<template>
  <div :class="pageStack">
    <PageHeader title="Notifications" :description="unread ? `${unread} unread` : 'All read'">
      <template #actions>
        <SegmentedControl
          aria-label="Show"
          :value="show"
          @value-change="(v) => v && router.setQuery({ show: v === 'unread' ? 'unread' : null }, { replace: true })"
        >
          <SegmentedControlItem value="all">All</SegmentedControlItem>
          <SegmentedControlItem value="unread">Unread</SegmentedControlItem>
        </SegmentedControl>
        <Button :disabled="!unread" @click="actions.markNotificationsRead('all')">
          <Check v-bind="icon" />
          Mark all read
        </Button>
      </template>
    </PageHeader>
    <template v-if="groups.length">
      <section v-for="g in groups" :key="g.label" :aria-label="g.label" class="flex flex-col gap-2">
        <h2 class="px-1 text-[12px] font-medium text-muted-foreground">{{ g.label }}</h2>
        <Card class="py-1.5">
          <ul class="flex flex-col px-1.5">
            <li v-for="n in g.items" :key="n.id">
              <template v-if="n.to && router.exists(n.to)">
                <Item size="sm" class="rounded-[10px] px-2.5 py-2.5 hover:bg-foreground/[0.04]">
                  <template #render="{ props: anchorProps }">
                    <a v-bind="mergeProps(anchorProps, linkProps(router, n.to!, () => actions.markNotificationsRead([n.id])))">
                      <NotificationContent :item="n" />
                    </a>
                  </template>
                </Item>
              </template>
              <template v-else>
                <Item size="sm" class="rounded-[10px] px-2.5 py-2.5">
                  <NotificationContent :item="n" />
                </Item>
              </template>
            </li>
          </ul>
        </Card>
      </section>
    </template>
    <template v-else>
      <Empty class="py-16">
        <EmptyHeader>
          <EmptyTitle>Nothing unread</EmptyTitle>
          <EmptyDescription>New orders, low stock and payouts show up here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </template>
  </div>
</template>
