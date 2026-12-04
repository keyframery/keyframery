<script setup lang="ts">
import { ArrowLeft, ArrowUp, Check, MoreHorizontal, RotateCcw } from "@lucide/vue"
import { computed, mergeProps, ref } from "vue"

import { Attachment, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle } from "@/components/keyframery/attachment"
import { Badge } from "@/components/keyframery/badge"
import { Bubble, BubbleContent } from "@/components/keyframery/bubble"
import { Button } from "@/components/keyframery/button"
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from "@/components/keyframery/menu"
import { Message, MessageAvatar, MessageContent, MessageFooter } from "@/components/keyframery/message"
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerViewport } from "@/components/keyframery/message-scroller"
import { Textarea } from "@/components/keyframery/textarea"

import { savedReplies, type Conversation } from "../extras"
import { ago, date, initials, time } from "../format"
import { icon, InlineLink, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ conversation: Conversation; keepView: string }>()
const { state, actions } = useStore()
const router = useRouter()
const draft = ref("")
const who = computed(() => state.customers.find((customer) => customer.id === props.conversation.customerId))
const order = computed(() => props.conversation.order ? state.orders.find((entry) => entry.number === props.conversation.order) : undefined)
const theirOrders = computed(() => state.orders
  .filter((entry) => entry.customerId === props.conversation.customerId)
  .sort((a, b) => b.number - a.number)
  .slice(0, 4),
)

/* Show the date above the first message from that day. */
const messages = computed(() => {
  let lastDay = ""
  return props.conversation.messages.map((message) => {
    const mine = message.from !== "customer"
    const day = date(message.at)
    const label = day !== lastDay ? day : null
    lastDay = day
    const author = mine ? state.team.find((member) => member.id === message.from) : who.value
    return { message, mine, label, author }
  })
})

function send() {
  const text = draft.value.trim()
  if (!text) return
  actions.sendMessage(props.conversation.id, text)
  draft.value = ""
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    send()
  }
}

function insertReply(text: string) {
  const current = draft.value.trim()
  draft.value = current ? `${current}\n\n${text}` : text
}
</script>

<template>
  <section :aria-label="`Conversation with ${who?.name}`" class="flex min-h-0 min-w-0 flex-col">
    <header class="flex items-center gap-3 border-b border-border px-4 py-3">
      <Button variant="ghost" size="icon" aria-label="Back to conversations" class="md:hidden rtl:-scale-x-100">
        <template #render="{ props: elementProps, children }">
          <a v-bind="mergeProps(elementProps, linkProps(router, `/inbox${keepView}`))"><component :is="children" /></a>
        </template>
        <ArrowLeft v-bind="icon" />
      </Button>
      <PersonAvatar :person="who" size="md" />
      <div class="flex min-w-0 flex-1 flex-col gap-0.5">
        <span class="truncate text-[14px] font-semibold">{{ conversation.subject }}</span>
        <span class="truncate text-[12px] text-muted-foreground">{{ who?.name }}{{ who?.company ? `, ${who.company}` : "" }} · by {{ conversation.channel }}</span>
      </div>
      <Button v-if="conversation.status === 'open'" @click="actions.setConversationStatus(conversation.id, 'done')">
        <Check v-bind="icon" /><span class="max-sm:sr-only">Mark as done</span>
      </Button>
      <Button v-else @click="actions.setConversationStatus(conversation.id, 'open')">
        <RotateCcw v-bind="icon" /><span class="max-sm:sr-only">Reopen</span>
      </Button>
      <Menu>
        <MenuTrigger>
          <template #render="{ props: elementProps }">
            <Button v-bind="elementProps" variant="ghost" size="icon" aria-label="More">
              <MoreHorizontal v-bind="icon" />
            </Button>
          </template>
        </MenuTrigger>
        <MenuContent align="end" class="w-52">
          <MenuItem v-if="who" value="customer" @click="router.navigate(`/customers/${who!.id}`)">View customer</MenuItem>
          <MenuItem v-if="order" value="order" @click="router.navigate(`/orders/${order!.number}`)">View order #{{ order.number }}</MenuItem>
          <MenuItem v-if="who" value="new-order" @click="router.navigate(`/orders/new?customer=${who!.id}`)">Create order for {{ who.name.split(" ")[0] }}</MenuItem>
        </MenuContent>
      </Menu>
    </header>

    <MessageScroller stick-to-end class="min-h-0 flex-1">
      <MessageScrollerViewport aria-label="Messages">
        <MessageScrollerContent class="px-4 py-5">
          <MessageScrollerItem v-for="{ message, mine, label, author } in messages" :key="message.id" :value="message.id" :follow="mine">
            <div v-if="label" class="mb-3 text-center text-[11.5px] font-medium text-muted-foreground">{{ label }}</div>
            <Message :align="mine ? 'end' : 'start'">
              <MessageAvatar aria-hidden="true">
                <img v-if="author?.avatar" :src="author.avatar" alt="" />
                <template v-else>{{ initials(author?.name ?? "") }}</template>
              </MessageAvatar>
              <MessageContent>
                <Bubble :variant="mine ? 'default' : 'muted'" :align="mine ? 'end' : 'start'">
                  <BubbleContent>{{ message.text }}</BubbleContent>
                </Bubble>
                <Attachment v-if="message.photo" orientation="vertical" class="w-44">
                  <AttachmentMedia variant="image" class="aspect-[4/3]"><img :src="message.photo.src" alt="" /></AttachmentMedia>
                  <AttachmentContent>
                    <AttachmentTitle>{{ message.photo.name }}</AttachmentTitle>
                    <AttachmentDescription>{{ message.photo.size }}</AttachmentDescription>
                  </AttachmentContent>
                </Attachment>
                <MessageFooter>{{ mine ? `${author?.name.split(" ")[0] ?? "You"} · ` : "" }}{{ time(message.at) }}</MessageFooter>
              </MessageContent>
            </Message>
          </MessageScrollerItem>
        </MessageScrollerContent>
      </MessageScrollerViewport>
      <MessageScrollerButton />
    </MessageScroller>

    <form class="flex flex-col gap-2 border-t border-border p-3" @submit.prevent="send">
      <Textarea
        v-model:value="draft"
        :aria-label="`Reply to ${who?.name}`"
        :placeholder="`Reply to ${who?.name.split(' ')[0]}`"
        :rows="2"
        @keydown="onKeyDown"
        class="min-h-[64px] resize-none"
      />
      <div class="flex items-center justify-between gap-2">
        <Menu>
          <MenuTrigger>
            <template #render="{ props: elementProps }"><Button v-bind="elementProps" variant="ghost" size="sm">Saved replies</Button></template>
          </MenuTrigger>
          <MenuContent align="start" class="w-64">
            <MenuGroup>
              <MenuGroupLabel>Insert</MenuGroupLabel>
              <MenuItem v-for="reply in savedReplies" :key="reply.title" :value="reply.title" @click="insertReply(reply.text)">{{ reply.title }}</MenuItem>
            </MenuGroup>
            <MenuSeparator />
            <MenuItem value="manage" :disabled="!router.exists('/help')" @click="router.navigate('/help')">How saved replies work</MenuItem>
          </MenuContent>
        </Menu>
        <span class="flex items-center gap-2">
          <span class="text-[11.5px] text-muted-foreground max-sm:hidden">Enter to send, Shift+Enter for a new line</span>
          <Button variant="primary" size="sm" type="submit" :disabled="!draft.trim()"><ArrowUp v-bind="icon" />Send</Button>
        </span>
      </div>
    </form>
  </section>

  <aside aria-label="About the customer" class="hidden min-h-0 flex-col gap-5 overflow-y-auto border-s border-border p-4 lg:flex">
    <div class="flex flex-col items-center gap-2 pt-2 text-center">
      <PersonAvatar :person="who" size="lg" />
      <InlineLink :to="`/customers/${conversation.customerId}`" class="ms-0">{{ who?.name }}</InlineLink>
      <span class="text-[12px] text-muted-foreground">{{ who?.company ? `${who.company} · ` : "" }}{{ who?.address.city }}, {{ who?.address.country }}</span>
      <span v-if="who?.tags.length" class="flex flex-wrap justify-center gap-1">
        <Badge v-for="tag in who.tags" :key="tag" variant="outline">{{ tag }}</Badge>
      </span>
    </div>
    <div class="flex flex-col gap-2">
      <span class="text-[12px] font-medium text-muted-foreground">Recent orders</span>
      <ul class="flex flex-col gap-0.5">
        <li v-for="entry in theirOrders" :key="entry.number" class="flex items-center justify-between gap-2 text-[12.5px]">
          <InlineLink :to="`/orders/${entry.number}`">#{{ entry.number }}</InlineLink>
          <span class="text-muted-foreground tabular-nums">{{ ago(entry.createdAt) }}</span>
        </li>
      </ul>
    </div>
    <div v-if="who?.note" class="flex flex-col gap-1.5">
      <span class="text-[12px] font-medium text-muted-foreground">Note</span>
      <p class="text-[12.5px] leading-relaxed">{{ who.note }}</p>
    </div>
  </aside>
</template>
