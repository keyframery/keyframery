<script setup lang="ts">
import { MailOpen, PenLine, Reply, Send } from "@lucide/vue"
import { computed } from "vue"

import { Button } from "@/components/keyframery/button"
import { RichTextEditor, RichTextEditorViewport } from "@/components/keyframery/rich-text-editor"

import { AttachmentLinks } from "../comms-attachments"
import type { MailMessage, MailThread } from "../data"
import { localeForLanguage } from "../format"
import { frontdeskEditorLabels } from "../editor-strings"
import { useLanguage, useT } from "../i18n"
import { icon, PersonAvatar } from "../kit"
import { folderNames, useMailPeople, type MailDestination, type MailRemoval } from "../mail"
import { escapeMailText, type ComposeMail } from "../mail-compose"
import { mailText, mailboxFolder } from "../mail-data"
import { can, me, useStore } from "../store"
import MailActions from "./MailActions.vue"
import MailLabelBadge from "./MailLabelBadge.vue"
import StarMail from "./StarMail.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ thread: MailThread }>()
const emit = defineEmits<{ compose: [value: ComposeMail]; move: [ids: string[], target: MailDestination]; remove: [request: MailRemoval] }>()
const { state, actions } = useStore()
const t = useT()
const language = useLanguage()
const who = useMailPeople()
const email = computed(() => me(state)?.email)
const writable = computed(() => can(state, "mail:write"))
const locale = computed(() => localeForLanguage(language.value))
const date = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }))
const shortDate = computed(() => new Intl.DateTimeFormat(locale.value, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" }))
const last = computed(() => props.thread.messages.at(-1))
const tags = computed(() => state.mailLabels.filter((row) => props.thread.labelIds.includes(row.id)))

function reply(message: MailMessage) {
  const to = message.from === email.value ? [...message.to, ...message.cc] : [message.from]
  emit("compose", { mode: "Reply", threadId: props.thread.id, to, subject: props.thread.subject })
}

function forward(message: MailMessage) {
  const { subject } = props.thread
  const heading = escapeMailText(`${t("From")} ${message.from} · ${date.value.format(new Date(message.at))}`)
  emit("compose", {
    mode: "Forward", subject: /^fwd:/i.test(subject) ? subject : `Fwd: ${subject}`,
    body: `<p></p><blockquote><p><strong>${t("Forwarded message")}</strong><br>${heading}</p>${message.body}</blockquote>`,
    attachments: message.attachments,
  })
}
</script>

<template>
  <section :aria-label="t('Mail thread')" class="flex max-h-[calc(100svh-10rem)] min-h-[30rem] min-w-0 flex-col">
    <header class="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2.5">
      <div class="flex flex-wrap items-center gap-1.5">
        <MailLabelBadge v-for="row in tags" :key="row.id" :label="row" />
        <span v-if="!tags.length" class="text-xs text-muted-foreground">{{ t(folderNames[mailboxFolder(thread, email)]) }}</span>
      </div>
      <div class="flex items-center gap-1.5">
        <StarMail v-if="writable" :thread="thread" />
        <Button size="icon" variant="ghost" :aria-label="t(thread.unread ? 'Mark as read' : 'Mark as unread')" :aria-pressed="thread.unread" @click="actions.markMailRead(thread.id, thread.unread)">
          <MailOpen v-bind="icon" />
        </Button>
        <MailActions v-if="writable" :ids="[thread.id]" :folder="mailboxFolder(thread, email)" @move="(ids, target) => emit('move', ids, target)" @remove="emit('remove', $event)" />
      </div>
    </header>
    <div class="min-h-0 flex-1 overflow-y-auto">
      <article v-for="message in thread.messages" :key="message.id" class="flex min-w-0 flex-col gap-3 border-b border-border p-4 sm:px-5">
        <header class="flex min-w-0 items-start gap-2.5">
          <PersonAvatar :person="who(message.from)" size="md" />
          <div class="flex min-w-0 flex-1 flex-col">
            <h2 class="truncate text-[13px] font-semibold"><bdi>{{ who(message.from).name }}</bdi></h2>
            <p class="truncate text-xs text-muted-foreground">{{ t("To") }} <bdi>{{ message.to.join(", ") || message.cc.join(", ") }}</bdi></p>
            <p v-if="message.to.length > 0 && message.cc.length > 0" class="truncate text-xs text-muted-foreground">{{ t("Cc") }} <bdi>{{ message.cc.join(", ") }}</bdi></p>
            <p v-if="message.from === email && message.bcc.length > 0" class="truncate text-xs text-muted-foreground">{{ t("Bcc") }} <bdi>{{ message.bcc.join(", ") }}</bdi></p>
          </div>
          <time :datetime="message.at" class="max-w-[38%] text-end text-[11px] text-muted-foreground">
            <bdi class="sm:hidden">{{ shortDate.format(new Date(message.at)) }}</bdi>
            <bdi class="max-sm:hidden">{{ date.format(new Date(message.at)) }}</bdi>
          </time>
        </header>
        <RichTextEditor
          :labels="frontdeskEditorLabels(language)" read-only dir="auto" :label="t('Message')" format="html" :value="message.body" layout="composer"
          :starter-kit="{ heading: false }"
          class="border-0! [--rich-text-editor-body-size:0.875rem] [--rich-text-editor-surface:transparent]"
        >
          <RichTextEditorViewport v-slot="{ state: { ready } }" class="p-0! wrap-anywhere">
            <p v-if="!ready">{{ mailText(message.body) }}</p>
          </RichTextEditorViewport>
        </RichTextEditor>
        <AttachmentLinks :files="message.attachments" />
      </article>
      <div v-if="writable && last" class="flex flex-wrap items-center gap-2 p-4 sm:px-5">
        <Button v-if="thread.folder === 'drafts'" @click="emit('compose', { mode: 'Edit draft', threadId: thread.id, subject: thread.subject, ...last })"><PenLine v-bind="icon" />{{ t("Edit draft") }}</Button>
        <template v-else>
          <Button @click="reply(last)"><Reply v-bind="icon" class="rtl:-scale-x-100" />{{ t("Reply") }}</Button>
          <Button @click="forward(last)"><Send v-bind="icon" class="rtl:-scale-x-100" />{{ t("Forward") }}</Button>
        </template>
      </div>
    </div>
  </section>
</template>
