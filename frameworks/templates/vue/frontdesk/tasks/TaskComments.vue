<script setup lang="ts">
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Textarea } from "@/components/keyframery/textarea"

import type { Task } from "../data"
import { date } from "../format"
import { useLanguage } from "../i18n"
import { LabelledField, PersonAvatar } from "../kit"
import { useStore } from "../store"
import { useTaskText } from "../tasks-strings"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ task: Task; writable: boolean }>()
const { state, actions } = useStore()
const taskText = useTaskText()
const language = useLanguage()
const body = ref("")
const comments = computed(() => props.task.comments.map((comment) => ({
  ...comment, person: state.team.find((item) => item.id === comment.authorId),
})))

function post() {
  if (!body.value.trim()) return
  actions.addTaskComment(props.task.id, body.value.trim())
  body.value = ""
}
</script>

<template>
  <ul v-if="comments.length" class="divide-y divide-border rounded-xl border border-border">
    <li v-for="comment in comments" :key="comment.id" class="flex items-start gap-3 p-3">
      <PersonAvatar :person="comment.person" />
      <div class="min-w-0 space-y-1">
        <div class="flex flex-wrap items-baseline gap-x-2">
          <span class="font-semibold"><bdi>{{ comment.person?.name ?? taskText("Former teammate") }}</bdi></span>
          <time :datetime="comment.at" class="text-xs text-muted-foreground">{{ date(comment.at, language) }}</time>
        </div>
        <p dir="auto" class="whitespace-pre-wrap wrap-anywhere">{{ comment.body }}</p>
      </div>
    </li>
  </ul>
  <p v-else class="text-muted-foreground">{{ taskText("No comments yet") }}</p>
  <form v-if="writable" class="flex flex-col gap-2" @submit.prevent="post">
    <LabelledField :label="taskText('Comment')"><Textarea v-model:value="body" dir="auto" :max-length="4000" /></LabelledField>
    <Button type="submit" class="self-start" :disabled="!body.trim()">{{ taskText("Post comment") }}</Button>
  </form>
</template>
