<script setup lang="ts">
import { computed, nextTick, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent } from "@/components/keyframery/card"
import { Input } from "@/components/keyframery/input"
import { Textarea } from "@/components/keyframery/textarea"

import { feedKinds, type FeedEntry } from "../data"
import { useT } from "../i18n"
import { Choice, LabelledField, PersonAvatar } from "../kit"
import { me, toaster, useStore } from "../store"
import { kindName } from "./feed-model"

const props = defineProps<{ entry?: FeedEntry }>()
const emit = defineEmits<{ saved: []; cancel: [] }>()
const { state, actions } = useStore()
const t = useT()
const open = ref(!!props.entry)
const title = ref(props.entry?.title ?? "")
const body = ref(props.entry?.body ?? "")
const kind = ref<FeedEntry["kind"]>(props.entry?.kind ?? "update")
const errors = ref<{ title?: string; body?: string; save?: string }>({})
const form = ref<HTMLFormElement | null>(null)
const options = computed(() => feedKinds.map((value) => ({ value, label: t(kindName[value]) })))

function reset() {
  if (props.entry) {
    emit("cancel")
    return
  }
  title.value = ""
  body.value = ""
  kind.value = "update"
  errors.value = {}
  open.value = false
}
function submit() {
  const fields = { title: title.value.trim(), body: body.value.trim(), kind: kind.value }
  errors.value = { title: fields.title ? undefined : t("Add a headline."), body: fields.body ? undefined : t("Say a little more.") }
  if (errors.value.title || errors.value.body) {
    void nextTick(() => form.value?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus())
    return
  }
  try {
    if (props.entry) {
      actions.updateFeedEntry(props.entry.id, fields)
      emit("saved")
    } else {
      actions.createFeedEntry(fields)
      reset()
    }
  } catch (error) {
    if (props.entry) errors.value.save = error instanceof Error ? error.message : t("Could not save this post.")
    else toaster.error(error instanceof Error ? error.message : t("Could not post this update."))
  }
}
</script>

<template>
  <form v-if="entry" ref="form" novalidate class="flex flex-col gap-4" @submit.prevent="submit">
    <slot name="heading" />
    <LabelledField :label="t('Headline')" :error="errors.title">
      <Input :value="title" dir="auto" @input="title = ($event.target as HTMLInputElement).value" />
    </LabelledField>
    <LabelledField :label="t('Details')" :error="errors.body">
      <Textarea :rows="4" :value="body" dir="auto" @input="body = ($event.target as HTMLTextAreaElement).value" />
    </LabelledField>
    <LabelledField :label="t('Kind of post')">
      <Choice :label="t('Kind of post')" :value="kind" :options="options" @change="kind = $event as FeedEntry['kind']" />
    </LabelledField>
    <p v-if="errors.save" role="alert" class="text-[13px] text-destructive">{{ errors.save }}</p>
    <slot name="footer" />
  </form>
  <Card v-else>
    <CardContent>
      <form ref="form" novalidate class="flex items-start gap-3" :aria-label="t('Share an update')" @submit.prevent="submit">
        <PersonAvatar :person="me(state) ?? undefined" size="md" />
        <div class="flex min-w-0 flex-1 flex-col gap-3">
          <LabelledField :error="errors.title" class="gap-0">
            <template #label><span class="sr-only">{{ t("Headline") }}</span></template>
            <Input name="title" :value="title" :placeholder="t('Share an update with the team')" dir="auto"
              @focus="open = true" @input="(event) => { title = (event.target as HTMLInputElement).value; errors.title = undefined }" />
          </LabelledField>
          <template v-if="open">
            <LabelledField :error="errors.body" class="gap-0">
              <template #label><span class="sr-only">{{ t("Details") }}</span></template>
              <Textarea name="body" :rows="3" :value="body" :placeholder="t('What happened, and what comes next?')" dir="auto"
                @input="(event) => { body = (event.target as HTMLTextAreaElement).value; errors.body = undefined }" />
            </LabelledField>
            <div class="flex flex-wrap items-center gap-2">
              <div class="w-40"><Choice :label="t('Kind of post')" :value="kind" :options="options" @change="kind = $event as FeedEntry['kind']" /></div>
              <div class="ms-auto flex gap-2">
                <Button type="button" variant="ghost" @click="reset">{{ t("Cancel") }}</Button>
                <Button type="submit" variant="primary">{{ t("Post") }}</Button>
              </div>
            </div>
          </template>
        </div>
      </form>
    </CardContent>
  </Card>
</template>
