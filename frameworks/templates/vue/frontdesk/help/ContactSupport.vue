<script setup lang="ts">
import { CheckCircle2, MessageCircle } from "@lucide/vue"
import { withSource } from "@ui-sdk/vue/observe"
import { reactive, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
import { Textarea } from "@/components/keyframery/textarea"

import { currentAgentSource } from "../agent"
import { isEmail } from "../auth-service"
import { useT } from "../i18n"
import { icon, LabelledField } from "../kit"
import { useStore } from "../store"

const props = defineProps<{ publicPage?: boolean }>()
const t = useT()
const { actions } = useStore()
const emptyRequest = { name: "", email: "", subject: "", message: "" }
const draft = reactive({ ...emptyRequest })
const errors = ref<Partial<Record<keyof typeof emptyRequest, string>>>({})
const failure = ref(false)
const reference = ref("")

function change(field: keyof typeof emptyRequest, value: string) {
  draft[field] = value
  delete errors.value[field]
  failure.value = false
}

function reset() {
  Object.assign(draft, emptyRequest)
  errors.value = {}
  failure.value = false
  reference.value = ""
}

function submit() {
  const next: typeof errors.value = {}
  if (!draft.name.trim()) next.name = t("Enter your name.")
  if (!isEmail(draft.email)) next.email = t("Enter a valid email address.")
  if (!draft.subject.trim()) next.subject = t("Enter a subject.")
  if (!draft.message.trim()) next.message = t("Describe your question.")
  errors.value = next
  if (Object.keys(next).length) return

  try {
    const request = withSource(currentAgentSource(), () => actions.sendSupportRequest({ ...draft, source: props.publicPage ? "public" : "admin" }))
    reference.value = request.id.slice(-8).toUpperCase()
    Object.assign(draft, emptyRequest)
  } catch {
    failure.value = true
  }
}
</script>

<template>
  <Dialog @open-change="(open: boolean) => { if (!open && reference) reset() }">
    <DialogTrigger class="h-9">
      <MessageCircle v-bind="icon" />{{ t("Contact support") }}
    </DialogTrigger>
    <DialogBackdrop />
    <DialogContent class="max-h-[calc(100svh-2rem)] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{{ t(reference ? "Request received" : "Contact support") }}</DialogTitle>
        <DialogDescription>{{ t(reference ? "Your request was saved for this demo session." : "Describe the issue without including patient information.") }}</DialogDescription>
      </DialogHeader>
      <template v-if="reference">
        <p role="status" class="flex items-center gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
          <CheckCircle2 v-bind="icon" />{{ t("Request reference") }} <bdi class="font-mono">{{ reference }}</bdi>
        </p>
        <DialogFooter>
          <Button @click="reset">{{ t("Send another request") }}</Button>
          <DialogClose variant="primary">{{ t("Close") }}</DialogClose>
        </DialogFooter>
      </template>
      <form v-else class="flex flex-col gap-4" novalidate @submit.prevent="submit">
        <div class="grid gap-4 sm:grid-cols-2">
          <LabelledField :label="t('Your name')" :error="errors.name">
            <Input required autocomplete="name" :maxlength="100" :value="draft.name" @input="change('name', ($event.target as HTMLInputElement).value)" />
          </LabelledField>
          <LabelledField :label="t('Work email')" :error="errors.email">
            <Input required dir="ltr" type="email" autocomplete="email" :maxlength="254" :value="draft.email" @input="change('email', ($event.target as HTMLInputElement).value)" />
          </LabelledField>
        </div>
        <LabelledField :label="t('Subject')" :error="errors.subject">
          <Input required dir="auto" :maxlength="120" :value="draft.subject" @input="change('subject', ($event.target as HTMLInputElement).value)" />
        </LabelledField>
        <LabelledField :label="t('How can we help?')" :error="errors.message">
          <Textarea required dir="auto" :rows="4" :maxlength="2000" :value="draft.message" @input="change('message', ($event.target as HTMLTextAreaElement).value)" />
        </LabelledField>
        <p v-if="failure" role="alert" class="text-sm text-destructive">{{ t("The request could not be saved. Try again.") }}</p>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button type="submit" variant="primary" data-agent-confirm="Submits the contact details and message to support.">{{ t("Send request") }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
