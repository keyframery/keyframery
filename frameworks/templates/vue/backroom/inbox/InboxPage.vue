<script setup lang="ts">
/* The conversation list and thread share a split view, with one pane visible on phones. */
import { MessageSquareText, PenSquare } from "@lucide/vue"
import { computed, mergeProps, onMounted, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"
import { Input } from "@/components/keyframery/input"
import { Item } from "@/components/keyframery/item"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { cn } from "@/lib/utils"

import type { Conversation } from "../extras"
import { ago } from "../format"
import { icon, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import InboxThread from "./InboxThread.vue"
import NewMessageDialog from "./NewMessageDialog.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ id: string | null }>()
const { state, actions } = useStore()
const router = useRouter()
const query = ref("")
const composing = ref(false)

const view = computed(() => router.query.get("view") === "done" ? "done" : "open")
const customerOf = (conversation: Conversation) => state.customers.find((customer) => customer.id === conversation.customerId)
const list = computed(() => {
  const search = query.value.trim().toLowerCase()
  return state.conversations
    .filter((conversation) => conversation.status === view.value)
    .filter((conversation) => {
      if (!search) return true
      const customer = customerOf(conversation)
      return [customer?.name, customer?.company, conversation.subject, ...conversation.messages.map((message) => message.text)]
        .some((text) => text?.toLowerCase().includes(search))
    })
    .sort((a, b) => b.messages[b.messages.length - 1].at.localeCompare(a.messages[a.messages.length - 1].at))
    .map((conversation) => ({
      conversation,
      who: customerOf(conversation),
      last: conversation.messages[conversation.messages.length - 1],
    }))
})
const open = computed(() => props.id ? state.conversations.find((conversation) => conversation.id === props.id) : undefined)
const keepView = computed(() => view.value === "done" ? "?view=done" : "")
const counts = computed(() => ({
  open: state.conversations.filter((conversation) => conversation.status === "open").length,
  done: state.conversations.filter((conversation) => conversation.status === "done").length,
}))

onMounted(() => {
  watch(open, (conversation) => {
    if (conversation?.unread) actions.readConversation(conversation.id)
  }, { immediate: true })
})

function changeView(value: string | null) {
  if (!value) return
  const path = props.id ? `/inbox/${props.id}` : "/inbox"
  router.navigate(`${path}${value === "done" ? "?view=done" : ""}`, { replace: true })
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div :class="cn('flex flex-wrap items-end justify-between gap-4', id && 'max-md:hidden')">
      <div class="flex flex-col gap-1.5">
        <h1 data-page-heading tabindex="-1" class="text-[24px] leading-tight font-semibold tracking-tight outline-none">Inbox</h1>
        <p class="text-[13px] text-muted-foreground">Questions from customers and stockists, by email and chat.</p>
      </div>
      <Button variant="primary" @click="composing = true"><PenSquare v-bind="icon" />New message</Button>
    </div>

    <!-- On a phone the track is as wide as the viewport, even with a long conversation. -->
    <div class="grid h-[calc(100svh-12.5rem)] min-h-[540px] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[16px] bg-card shadow-[0_0_0_1px_var(--border)] md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)_280px] max-md:h-[calc(100svh-6.5rem)]">
      <section aria-label="Conversations" :class="cn('flex min-h-0 min-w-0 flex-col border-border md:border-e', id && 'max-md:hidden')">
        <div class="flex flex-col gap-2.5 border-b border-border p-3">
          <Input :value="query" @value-change="(value: string) => query = value" aria-label="Search conversations" placeholder="Search" />
          <SegmentedControl
            aria-label="Show"
            :value="view"
            @value-change="changeView"
            class="flex w-full [&>[data-slot=segmented-control-item]]:flex-1 [&_[data-slot=segmented-control-item-copy]]:flex-1"
          >
            <SegmentedControlItem value="open">Open · {{ counts.open }}</SegmentedControlItem>
            <SegmentedControlItem value="done">Done · {{ counts.done }}</SegmentedControlItem>
          </SegmentedControl>
        </div>
        <ul class="min-h-0 flex-1 overflow-y-auto p-1.5">
          <li v-for="{ conversation, who, last } in list" :key="conversation.id">
            <Item
              size="sm"
              :aria-current="conversation.id === id ? 'page' : undefined"
              :class="cn('items-start gap-3 rounded-[10px] px-2.5 py-2.5', conversation.id === id ? 'bg-accent' : 'hover:bg-foreground/[0.04]')"
            >
              <template #render="{ props: elementProps }">
                <a v-bind="mergeProps(elementProps, linkProps(router, `/inbox/${conversation.id}${keepView}`))">
                  <PersonAvatar :person="who" size="md" />
                  <span class="flex min-w-0 flex-1 flex-col gap-1">
                    <span class="flex items-center gap-2">
                      <span :class="cn('min-w-0 flex-1 truncate text-[13px]', conversation.unread ? 'font-semibold' : 'font-medium')">{{ who?.company ?? who?.name }}</span>
                      <span class="shrink-0 text-[11.5px] text-muted-foreground tabular-nums">{{ ago(last.at) }}</span>
                    </span>
                    <span class="truncate text-[12.5px]">{{ conversation.subject }}</span>
                    <span class="flex items-center gap-2">
                      <span class="min-w-0 flex-1 truncate text-[12px] text-muted-foreground">{{ last.from === "customer" ? "" : "You: " }}{{ last.text }}</span>
                      <span v-if="conversation.unread > 0" class="grid h-[18px] min-w-[18px] shrink-0 place-items-center rounded-full bg-primary px-1 text-[10.5px] font-semibold text-primary-foreground tabular-nums">
                        <span class="sr-only">Unread: </span>{{ conversation.unread }}
                      </span>
                    </span>
                  </span>
                </a>
              </template>
            </Item>
          </li>
          <Empty v-if="!list.length" class="py-10">
            <EmptyHeader>
              <EmptyTitle>{{ query ? "Nothing matches" : view === "done" ? "Nothing done yet" : "All caught up" }}</EmptyTitle>
              <EmptyDescription>{{ query ? "Try a name, a shop or a word from the message." : "New questions from customers land here." }}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </ul>
      </section>

      <InboxThread v-if="open" :key="open.id" :conversation="open" :keep-view="keepView" />
      <div v-else class="grid place-items-center max-md:hidden lg:col-span-2">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><MessageSquareText v-bind="icon" /></EmptyMedia>
            <EmptyTitle>Choose a conversation</EmptyTitle>
            <EmptyDescription>Or start a new one with a customer.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    </div>

    <NewMessageDialog :open="composing" @close="composing = false" />
  </div>
</template>
