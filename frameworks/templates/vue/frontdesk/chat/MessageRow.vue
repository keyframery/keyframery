<script setup lang="ts">
import { MessageSquare, SmilePlus } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"
import { cn } from "@/lib/utils"

import { conversationPath } from "../chat-data"
import { reactions, replyCount } from "../chat-messages"
import { AttachmentLinks } from "../comms-attachments"
import type { ChatMessage, Conversation } from "../data"
import { count, localeForLanguage } from "../format"
import { useLanguage, useT } from "../i18n"
import { PersonAvatar, icon } from "../kit"
import { linkProps, useRouter } from "../router"
import { me, useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ conversation: Conversation; message: ChatMessage; replies: ChatMessage[]; canPost: boolean; inThread: boolean }>()
const { state, actions } = useStore()
const router = useRouter()
const language = useLanguage()
const t = useT()
const author = computed(() => state.team.find((person) => person.id === props.message.authorId))
const actor = computed(() => me(state)?.id)
const time = computed(() => new Intl.DateTimeFormat(localeForLanguage(language.value), { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(props.message.at)))
const threadHref = computed(() => `${conversationPath(props.conversation)}?thread=${encodeURIComponent(props.message.id)}`)
const canOpenThread = computed(() => !props.inThread && (props.canPost || props.replies.length > 0))
const react = (emoji: string) => actions.reactToMessage(props.conversation.id, props.message.id, emoji)
const currentReactions = computed(() => props.message.reactions.map((reaction) => ({
  emoji: reaction.emoji,
  selected: !!actor.value && reaction.memberIds.includes(actor.value),
  label: reactions.find((entry) => entry.emoji === reaction.emoji)?.label,
  count: count(reaction.memberIds.length, language.value),
})))
</script>

<template>
  <article class="flex min-w-0 items-start gap-3">
    <PersonAvatar :person="author" size="md" />
    <div class="flex min-w-0 flex-1 flex-col items-start gap-1.5">
      <header class="flex min-w-0 max-w-full flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <bdi class="max-w-full truncate text-[13px] font-semibold">{{ author?.name }}</bdi>
        <time :datetime="message.at" class="text-[11.5px] text-muted-foreground tabular-nums">{{ time }}</time>
      </header>
      <p v-if="message.body" class="max-w-xl whitespace-pre-wrap wrap-anywhere text-start text-[13px] leading-5" dir="auto">{{ message.body }}</p>
      <AttachmentLinks :files="message.attachments" />
      <div v-if="currentReactions.length || canPost || canOpenThread" class="flex flex-wrap items-center gap-1">
        <Button
          v-for="reaction in currentReactions"
          :key="reaction.emoji"
          size="sm"
          :variant="reaction.selected ? 'default' : 'ghost'"
          :class="cn('h-7 gap-1.5 rounded-full bg-accent/55 px-2 text-[12px]', reaction.selected && 'text-[var(--chart-1)] ring-1 ring-inset ring-[var(--chart-1)]')"
          :aria-pressed="reaction.selected"
          :aria-label="`${reaction.label ? t(reaction.label) : reaction.emoji} · ${reaction.count}`"
          :disabled="!canPost"
          @click="react(reaction.emoji)"
        >
          <span aria-hidden="true">{{ reaction.emoji }}</span><bdi aria-hidden="true">{{ reaction.count }}</bdi>
        </Button>
        <Menu v-if="canPost">
          <MenuTrigger :aria-label="t('Add reaction')">
            <template #render="{ props }">
              <Button v-bind="props" size="icon-sm" variant="ghost" class="bg-none! text-muted-foreground shadow-none!"><SmilePlus v-bind="icon" /></Button>
            </template>
          </MenuTrigger>
          <MenuContent align="start" class="w-40">
            <MenuItem v-for="{ emoji, label } in reactions" :key="emoji" :value="emoji" @click="react(emoji)">
              <span aria-hidden="true" class="me-2">{{ emoji }}</span>{{ t(label) }}
            </MenuItem>
          </MenuContent>
        </Menu>
        <Button
          v-if="canOpenThread"
          size="sm"
          variant="ghost"
          :aria-label="replies.length ? undefined : t('Reply in thread')"
          :class="cn('h-7 gap-1.5 bg-none! px-2 text-[11.5px] shadow-none!', replies.length ? 'text-[var(--chart-1)]' : 'text-muted-foreground')"
        >
          <template #render="{ props: button, children }"><a v-bind="mergeProps(button, linkProps(router, threadHref))"><component :is="children" /></a></template>
          <MessageSquare v-bind="icon" class="size-3.5!" />
          {{ replies.length ? replyCount(t, language, replies.length) : t("Reply") }}
        </Button>
      </div>
    </div>
  </article>
</template>
