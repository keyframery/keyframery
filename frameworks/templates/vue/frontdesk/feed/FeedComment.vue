<script setup lang="ts">
import { ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Input } from "@/components/keyframery/input"

import type { FeedEntry } from "../data"
import { fill } from "../format"
import { useT } from "../i18n"
import { PersonAvatar } from "../kit"
import { me, toaster, useStore } from "../store"

const props = defineProps<{ entry: FeedEntry; autoFocus?: boolean }>()
const { state, actions } = useStore()
const body = ref("")
const t = useT()

function submit() {
  if (!body.value.trim()) return
  try {
    actions.commentOnFeed(props.entry.id, body.value.trim())
    body.value = ""
  } catch (error) {
    toaster.error(error instanceof Error ? error.message : t("Could not add this comment."))
  }
}
</script>

<template>
  <form class="flex items-center gap-2.5" @submit.prevent="submit">
    <PersonAvatar :person="me(state) ?? undefined" />
    <Input :autofocus="autoFocus" :aria-label="fill(t('Comment on {title}'), { title: entry.title })" :placeholder="t('Write a comment…')"
      :value="body" dir="auto" class="flex-1" @input="body = ($event.target as HTMLInputElement).value" />
    <Button type="submit" size="sm" :disabled="!body.trim()">{{ t("Comment") }}</Button>
  </form>
</template>
