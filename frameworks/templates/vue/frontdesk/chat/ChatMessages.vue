<script setup lang="ts">
import { MessageSquare } from "@lucide/vue"
import { computed, onMounted, ref, watch } from "vue"

import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerViewport } from "@/components/keyframery/message-scroller"
import { cn } from "@/lib/utils"

import { replyCount } from "../chat-messages"
import type { ChatMessage, Conversation } from "../data"
import { localeForLanguage } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon } from "../kit"
import { me, useStore } from "../store"
import MessageRow from "./MessageRow.vue"
import TimelineDivider from "./TimelineDivider.vue"

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ conversation: Conversation; root?: ChatMessage; target: string | null; unread?: number; canPost: boolean }>(), { unread: 0 })
const language = useLanguage()
const t = useT()
const { state } = useStore()
const actor = computed(() => me(state)?.id)
const scroller = ref<InstanceType<typeof MessageScroller> | null>(null)
const messages = computed(() => props.root
  ? [props.root, ...props.conversation.messages.filter((message) => message.replyToId === props.root!.id)]
  : props.conversation.messages.filter((message) => !message.replyToId))
const firstUnreadId = props.unread > 0 ? messages.value[Math.max(0, messages.value.length - props.unread)]?.id : undefined
const day = computed(() => new Intl.DateTimeFormat(localeForLanguage(language.value), { dateStyle: "medium", timeZone: "UTC" }))

onMounted(() => {
  watch(() => props.target, (target, _, onCleanup) => {
    if (!target) return
    const frame = requestAnimationFrame(() => (scroller.value?.$el as HTMLElement | undefined)?.querySelector("[data-chat-target]")?.scrollIntoView({ block: "nearest" }))
    onCleanup(() => cancelAnimationFrame(frame))
  }, { immediate: true, flush: "post" })
})
</script>

<template>
  <MessageScroller ref="scroller" :stick-to-end="!root && !target" class="min-h-0 flex-1">
    <MessageScrollerViewport :aria-label="t('Messages')">
      <MessageScrollerContent class="justify-start gap-2.5 px-3 py-3 sm:px-4">
        <template v-if="messages.length">
          <MessageScrollerItem v-for="(message, index) in messages" :key="message.id" :value="message.id" :follow="message.authorId === actor">
            <TimelineDivider v-if="!root && message.at.slice(0, 10) !== messages[index - 1]?.at.slice(0, 10)">{{ day.format(new Date(message.at)) }}</TimelineDivider>
            <TimelineDivider v-if="message.id === firstUnreadId" unread>{{ t("New messages") }}</TimelineDivider>
            <div :data-chat-target="message.id === target ? '' : undefined" :class="cn('rounded-[10px] px-2 py-1.5 sm:py-2', message.id === target && 'bg-accent ring-1 ring-inset ring-border')">
              <MessageRow :conversation="conversation" :message="message" :replies="root ? [] : conversation.messages.filter((item) => item.replyToId === message.id)" :can-post="canPost" :in-thread="!!root" />
            </div>
            <TimelineDivider v-if="root && index === 0 && messages.length > 1">{{ replyCount(t, language, messages.length - 1) }}</TimelineDivider>
          </MessageScrollerItem>
        </template>
        <Empty v-else class="min-h-48">
          <EmptyHeader>
            <EmptyMedia variant="icon"><MessageSquare v-bind="icon" /></EmptyMedia>
            <EmptyTitle>{{ t("No messages yet") }}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      </MessageScrollerContent>
    </MessageScrollerViewport>
    <MessageScrollerButton class="rtl:-translate-x-1/2">{{ t("Jump to latest") }}</MessageScrollerButton>
  </MessageScroller>
</template>
