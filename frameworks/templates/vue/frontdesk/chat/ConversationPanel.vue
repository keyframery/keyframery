<script setup lang="ts">
import { ArrowLeft, Users } from "@lucide/vue"
import { computed, mergeProps, onMounted, ref, useId, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Item } from "@/components/keyframery/item"
import { cn } from "@/lib/utils"

import { conversationName } from "../chat"
import { isChannel } from "../chat-data"
import { ChatMessages, ChatThread, MessageComposer } from "../chat-messages"
import type { Conversation } from "../data"
import { count } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon, PersonAvatar } from "../kit"
import { useLink, useRouter } from "../router"
import { can, me, useStore } from "../store"
import ConversationMark from "./ConversationMark.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ conversation: Conversation; explicit: boolean }>()
const language = useLanguage()
const t = useT()
const { state, actions } = useStore()
const router = useRouter()
const membersOpen = ref(false)
const channel = computed(() => isChannel(props.conversation) ? props.conversation : undefined)
const activeId = computed(() => me(state)?.id)
const canPost = computed(() => can(state, "chat:write"))
const members = computed(() => props.conversation.memberIds.flatMap((id) => state.team.find((person) => person.id === id) ?? []))
const name = computed(() => conversationName(props.conversation, state.team, activeId.value))
const label = computed(() => channel.value ? `#${name.value}` : name.value)
const threadId = computed(() => router.query.get("thread"))
const thread = computed(() => props.conversation.messages.find((message) => message.id === threadId.value && !message.replyToId))
const target = computed(() => router.query.get("message"))
const back = useLink("/chat")
const titleId = useId()

onMounted(() => {
  watch(() => [props.explicit, props.conversation.id, props.conversation.unread] as const, ([explicit, id, unread]) => {
    if (explicit && unread) actions.readConversation(id)
  }, { immediate: true })
})
</script>

<template>
  <section :aria-labelledby="titleId" :class="cn('flex min-h-0 min-w-0 flex-col', !explicit && 'max-md:hidden')">
    <header class="flex items-center gap-3 border-b border-border p-3 sm:px-4">
      <Button v-if="explicit" variant="ghost" size="icon" :aria-label="t('Back to chat')" class="md:hidden rtl:-scale-x-100">
        <template #render="{ props: button, children }"><a v-bind="mergeProps(button, back)"><component :is="children" /></a></template>
        <ArrowLeft v-bind="icon" />
      </Button>
      <ConversationMark :conversation="conversation" large />
      <div class="min-w-0 flex-1">
        <h2 :id="titleId" class="flex min-w-0 text-[14px] leading-5 font-semibold"><bdi class="min-w-0 truncate">{{ label }}</bdi></h2>
        <p class="flex min-w-0 text-[12px] leading-4 text-muted-foreground"><bdi class="min-w-0 truncate">{{ channel?.description ?? members.find((person) => person.id !== activeId)?.title }}</bdi></p>
      </div>
      <Button :aria-label="t('View members')" size="sm" @click="membersOpen = true">
        <Users v-bind="icon" />
        <span class="hidden lg:inline">{{ t("Members") }}</span>
        <span class="tabular-nums">{{ count(members.length, language) }}</span>
      </Button>
    </header>
    <ChatMessages :conversation="conversation" :target="thread ? null : target" :unread="conversation.unread" :can-post="canPost" />
    <MessageComposer v-if="canPost" :conversation="conversation" :label="label" />
    <p v-else class="border-t border-border p-3 ps-4 text-[13px] text-muted-foreground">{{ t("You can read this conversation but not post in it.") }}</p>
    <Dialog v-model:open="membersOpen">
      <DialogBackdrop />
      <DialogContent>
        <DialogHeader class="pe-8">
          <DialogTitle>{{ t("Members") }}</DialogTitle>
          <DialogDescription><bdi>{{ label }}</bdi></DialogDescription>
        </DialogHeader>
        <DialogClose variant="icon" :aria-label="t('Close')" class="rtl:right-auto rtl:left-3.5" />
        <ul class="mt-3 max-h-[64dvh] divide-y divide-border overflow-y-auto">
          <li v-for="person in members" :key="person.id">
            <Item size="sm" class="gap-3 px-0 py-2.5">
              <PersonAvatar :person="person" size="md" />
              <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="truncate text-[13px] font-medium"><bdi>{{ person.name }}</bdi></span>
                <span class="truncate text-[12px] text-muted-foreground"><bdi>{{ person.title }}</bdi></span>
              </span>
            </Item>
          </li>
        </ul>
      </DialogContent>
    </Dialog>
    <ChatThread v-if="thread" :key="thread.id" :conversation="conversation" :root="thread" :label="label" :target="target" :can-post="canPost" />
  </section>
</template>
