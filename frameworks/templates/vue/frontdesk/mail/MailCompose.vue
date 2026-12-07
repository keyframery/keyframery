<script setup lang="ts">
import { Send } from "@lucide/vue"
import { withSource } from "@ui-sdk/vue/observe"
import { ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
import { RichTextEditor } from "@/components/keyframery/rich-text-editor"

import { currentAgentSource } from "../agent"
import { AttachmentInput, attachmentFromFile } from "../comms-attachments"
import { frontdeskEditorLabels } from "../editor-strings"
import { localeForLanguage } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon, LabelledField } from "../kit"
import type { ComposeMail } from "../mail-compose"
import { mailText } from "../mail-data"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ initial: ComposeMail }>()
const emit = defineEmits<{ close: []; save: [id: string, folder?: "drafts" | "sent"] }>()
const t = useT()
const language = useLanguage()
const { state, actions } = useStore()
const to = ref(props.initial.to?.join(", ") ?? "")
const cc = ref(props.initial.cc?.join(", ") ?? "")
const bcc = ref(props.initial.bcc?.join(", ") ?? "")
const showCopies = ref(Boolean(props.initial.cc?.length || props.initial.bcc?.length))
const subject = ref(props.initial.subject ?? "")
const body = ref(props.initial.body ?? "")
const kept = ref(props.initial.attachments ?? [])
const files = ref<File[]>([])
const errors = ref<Partial<Record<"to" | "cc" | "bcc" | "subject" | "body" | "action", string>>>({})
const pending = ref(false)

const addresses = (text: string) => [...new Set(text.split(/[,;\s]+/).filter(Boolean).map((email) => email.toLowerCase()))]
const validAddress = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function save(draft: boolean) {
  if (pending.value) return
  const { mode, threadId } = props.initial
  const snapshot = { to: addresses(to.value), cc: addresses(cc.value), bcc: addresses(bcc.value), threadId, subject: subject.value.trim(), body: body.value, draft }
  const next: typeof errors.value = {}
  for (const field of ["to", "cc", "bcc"] as const) {
    if (snapshot[field].some((email) => !validAddress.test(email))) next[field] = t("Enter valid email addresses.")
  }
  if (!draft && !snapshot.to.length && !snapshot.cc.length && !snapshot.bcc.length) next.to = t("Add at least one recipient.")
  if (!draft && !snapshot.subject) next.subject = t("Add a subject.")
  if (!draft && !mailText(snapshot.body) && !kept.value.length && !files.value.length && !/<img\b/i.test(snapshot.body)) next.body = t("Write a message.")
  errors.value = next
  if (Object.keys(next).length) return

  pending.value = true
  const source = currentAgentSource()
  try {
    const attachments = [...kept.value, ...await Promise.all(files.value.map(attachmentFromFile))]
    const id = withSource(source, () => actions.sendMail({ ...snapshot, attachments }))
    emit("save", id, draft ? "drafts" : mode === "Reply" ? undefined : "sent")
  } catch {
    errors.value = { action: t("The message could not be saved. Try again.") }
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <Dialog open @open-change="(next) => { if (!next && !pending) emit('close') }">
    <DialogBackdrop />
    <DialogContent class="max-h-[calc(100dvh-2rem)] overflow-y-auto [--dialog-width:640px]">
      <form novalidate class="flex min-w-0 flex-col gap-3" @submit.prevent="save(false)">
        <DialogHeader>
          <DialogTitle>{{ t(initial.mode) }}</DialogTitle>
          <DialogDescription>{{ t("Draft or send a message from your workspace address.") }}</DialogDescription>
        </DialogHeader>
        <div class="flex items-end gap-2">
          <LabelledField name="to" :label="t('To')" :error="errors.to" class="flex-1">
            <Input v-model:value="to" dir="auto" type="text" inputmode="email" autocomplete="off" :readonly="pending" :placeholder="t('Separate addresses with commas.')" />
          </LabelledField>
          <Button type="button" variant="ghost" :aria-expanded="showCopies" @click="showCopies = !showCopies">{{ t("Cc") }} / {{ t("Bcc") }}</Button>
        </div>
        <div v-if="showCopies" class="grid gap-3 sm:grid-cols-2">
          <LabelledField name="cc" :label="t('Cc')" :error="errors.cc"><Input v-model:value="cc" dir="ltr" inputmode="email" autocomplete="off" :readonly="pending" /></LabelledField>
          <LabelledField name="bcc" :label="t('Bcc')" :error="errors.bcc"><Input v-model:value="bcc" dir="ltr" inputmode="email" autocomplete="off" :readonly="pending" /></LabelledField>
        </div>
        <LabelledField name="subject" :label="t('Subject')" :error="errors.subject">
          <Input v-model:value="subject" dir="auto" :maxlength="240" :readonly="pending || initial.mode === 'Reply'" />
        </LabelledField>
        <div class="flex min-w-0 flex-col gap-1.5">
          <div class="text-[13px] font-medium">{{ t("Message") }}</div>
          <RichTextEditor
            :label="t('Message')"
            :locale="localeForLanguage(language)"
            :dir="state.appearance.dir"
            layout="composer"
            format="html"
            :default-value="initial.body ?? ''"
            :toolbar="['bold', 'italic', 'underline', 'link', 'bulletList', 'orderedList']"
            :starter-kit="{ heading: false }"
            counts="none"
            :placeholder="t('Write a message…')"
            :labels="frontdeskEditorLabels(language, { emptyDocument: t('Write a message…') })"
            :invalid="!!errors.body"
            :described-by="errors.body ? 'mail-message-error' : undefined"
            :floating-toolbar="false"
            :enable-slash-menu="false"
            :read-only="pending"
            class="[--rich-text-editor-body-size:0.875rem] [--rich-text-editor-min-height:6rem]"
            @value-change="(value) => { if (typeof value === 'string') body = value }"
          />
          <p v-if="errors.body" id="mail-message-error" role="alert" class="text-xs text-destructive">{{ errors.body }}</p>
        </div>
        <ul v-if="kept.length" class="flex flex-wrap gap-2">
          <li v-for="file in kept" :key="file.id" class="min-w-0 max-w-full">
            <Button size="sm" type="button" class="max-w-full" :disabled="pending" :aria-label="`${t('Remove file')}: ${file.name}`" @click="kept = kept.filter((item) => item.id !== file.id)">
              <span class="truncate">{{ file.name }}</span><span aria-hidden="true">×</span>
            </Button>
          </li>
        </ul>
        <div v-if="kept.length < 5" :inert="pending">
          <AttachmentInput :files="files" :max-files="5 - kept.length" @change="files = $event" />
        </div>
        <p v-if="errors.action" role="alert" class="text-xs text-destructive">{{ errors.action }}</p>
        <DialogFooter class="flex-wrap">
          <DialogClose :disabled="pending">{{ t("Cancel") }}</DialogClose>
          <Button v-if="initial.mode !== 'Reply'" type="button" :disabled="pending" @click="save(true)">{{ t("Save draft") }}</Button>
          <Button variant="primary" type="submit" :disabled="pending" :data-agent-confirm="`Sends “${subject}” to ${[to, cc, bcc].filter(Boolean).join(', ')}`">
            <Send v-bind="icon" class="rtl:-scale-x-100" />{{ t("Send") }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
