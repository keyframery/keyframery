<script setup lang="ts">
import { MessageSquare, Search } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/keyframery/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/keyframery/input-group"
import { Item } from "@/components/keyframery/item"
import { cn } from "@/lib/utils"

import { conversationName } from "../chat"
import { conversationPath, isChannel } from "../chat-data"
import type { Conversation } from "../data"
import { count } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon } from "../kit"
import { linkProps, useRouter } from "../router"
import { me, useStore } from "../store"
import ConversationMark from "./ConversationMark.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ channels: Conversation[]; dms: Conversation[]; active?: Conversation; explicit: boolean }>()
const query = defineModel<string>("query", { required: true })
const language = useLanguage()
const t = useT()
const router = useRouter()
const { state } = useStore()
const memberId = computed(() => me(state)?.id)
const queryKey = computed(() => query.value.trim().toLocaleLowerCase(language.value))
const rows = computed(() => [...props.channels, ...props.dms])
const matches = (value: string) => value.toLocaleLowerCase(language.value).includes(queryKey.value)
const conversationHits = computed(() => queryKey.value ? rows.value.filter((row) =>
  matches(conversationName(row, state.team, memberId.value)) || (isChannel(row) && matches(`#${row.name} ${row.description}`)),
) : [])
const messageHits = computed(() => queryKey.value ? rows.value.flatMap((row) => row.messages.flatMap((message) => {
  if (![message.body, ...message.attachments.map((file) => file.name)].some(matches)) return []
  const params = new URLSearchParams({ message: message.id })
  if (message.replyToId) params.set("thread", message.replyToId)
  return [{ row, message, to: `${conversationPath(row)}?${params}` }]
})).sort((a, b) => b.message.at.localeCompare(a.message.at)) : [])
const groups = computed(() => queryKey.value
  ? [{ title: "Conversations" as const, list: conversationHits.value }]
  : [{ title: "Channels" as const, list: props.channels }, { title: "Direct messages" as const, list: props.dms }])
</script>

<template>
  <nav :aria-label="t('Conversations')" :class="cn('flex min-h-0 min-w-0 flex-col border-border md:border-e', explicit && 'max-md:hidden')">
    <div class="border-b border-border p-3">
      <InputGroup class="w-full">
        <InputGroupAddon><Search v-bind="icon" /></InputGroupAddon>
        <InputGroupInput v-model:value="query" type="search" :aria-label="t('Search chat')" :placeholder="t('Search chat')" dir="auto" />
      </InputGroup>
    </div>
    <div class="min-h-0 flex-1 space-y-4 overflow-y-auto p-2">
      <template v-for="{ title, list } in groups" :key="title">
        <div v-if="list.length">
          <h2 class="px-2.5 pt-2 pb-1.5 text-[11.5px] font-semibold text-muted-foreground">{{ t(title) }}</h2>
          <ul class="flex flex-col gap-0.5">
            <li v-for="row in list" :key="row.id">
              <Item
                size="sm"
                :class="cn(
                  'min-h-9 rounded-[9px] text-start! data-[size=sm]:gap-2.5 data-[size=sm]:px-2.5 data-[size=sm]:py-1.5',
                  row.id === active?.id && (explicit ? '[--item-face:var(--accent)]' : 'md:[--item-face:var(--accent)]'),
                )"
                :aria-current="row.id === active?.id && explicit ? 'page' : undefined"
              >
                <template #render="{ props: item, children }">
                  <a v-bind="mergeProps(item, linkProps(router, conversationPath(row)))"><component :is="children" /></a>
                </template>
                <ConversationMark :conversation="row" />
                <span :class="cn('min-w-0 flex-1 truncate text-[13px]', row.unread ? 'font-semibold' : 'font-medium')">
                  <bdi>{{ conversationName(row, state.team, memberId) }}</bdi>
                </span>
                <span v-if="row.unread > 0" class="grid h-[18px] min-w-[18px] shrink-0 place-items-center rounded-full bg-primary px-1 text-[10.5px] font-semibold text-primary-foreground tabular-nums">
                  <span class="sr-only">{{ t("Unread messages") }} </span>
                  {{ count(row.unread, language) }}
                </span>
              </Item>
            </li>
          </ul>
        </div>
      </template>
      <div v-if="messageHits.length">
        <h2 class="px-2.5 pt-2 pb-1.5 text-[11.5px] font-semibold text-muted-foreground">{{ t("Messages") }}</h2>
        <ul class="flex flex-col gap-0.5">
          <li v-for="{ row, message, to } in messageHits" :key="message.id">
            <Item size="sm" class="rounded-[9px] text-start! data-[size=sm]:gap-2.5 data-[size=sm]:px-2.5 data-[size=sm]:py-2">
              <template #render="{ props: item, children }">
                <a v-bind="mergeProps(item, linkProps(router, to))"><component :is="children" /></a>
              </template>
              <MessageSquare v-bind="icon" class="shrink-0 text-muted-foreground" />
              <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="truncate text-[12.5px] font-semibold"><bdi>{{ isChannel(row) ? "#" : "" }}{{ conversationName(row, state.team, memberId) }}</bdi></span>
                <span class="truncate text-[12px] text-muted-foreground"><bdi>{{ [message.body, ...message.attachments.map((file) => file.name)].filter(Boolean).join(" · ") }}</bdi></span>
              </span>
            </Item>
          </li>
        </ul>
      </div>
      <Empty v-if="queryKey && !conversationHits.length && !messageHits.length" class="px-3 py-8">
        <EmptyHeader>
          <EmptyTitle>{{ t("No matches") }}</EmptyTitle>
          <EmptyDescription>{{ t("Try a name, channel, or word from a message.") }}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  </nav>
</template>
