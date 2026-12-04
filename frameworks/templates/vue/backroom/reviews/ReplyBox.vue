<script setup lang="ts">
import { MessageSquareReply, Pencil } from "@lucide/vue"
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Textarea } from "@/components/keyframery/textarea"

import type { Review } from "../data"
import { day } from "../format"
import { icon } from "../kit"
import { customerOf, useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ review: Review; autoFocus: boolean }>()
const { state, actions } = useStore()
const editing = ref(!props.review.reply)
const text = ref(props.review.reply?.text ?? "")
const error = ref<string | null>(null)
const first = computed(() => customerOf(state, props.review.customerId)?.name.split(" ")[0] ?? "there")

function post() {
  const value = text.value.trim()
  if (value.length < 2) {
    error.value = "Write a reply first."
    return
  }
  actions.replyToReview(props.review.id, value)
  editing.value = false
  error.value = null
}

function edit() {
  text.value = props.review.reply?.text ?? ""
  editing.value = true
}

function remove() {
  actions.removeReply(props.review.id)
  text.value = ""
  editing.value = true
}

function cancel() {
  editing.value = false
  error.value = null
}
</script>

<template>
  <div v-if="review.reply && !editing" class="flex flex-col gap-2 rounded-[12px] bg-muted/50 p-4" aria-label="Your reply">
    <div class="flex items-center justify-between gap-3">
      <span class="flex min-w-0 items-center gap-2 text-[12px]">
        <MessageSquareReply v-bind="icon" class="shrink-0 text-muted-foreground rtl:-scale-x-100" />
        <span class="truncate font-medium">{{ state.settings.name }} replied</span>
        <span class="shrink-0 text-muted-foreground">· {{ review.reply.by.split(" ")[0] }}, {{ day(review.reply.at) }}</span>
      </span>
      <span class="-me-1.5 flex shrink-0 items-center gap-1">
        <Button size="sm" variant="ghost" @click="edit">
          <Pencil v-bind="icon" />
          Edit
        </Button>
        <Button size="sm" variant="ghost" data-agent-confirm="Removes the shop's public reply" @click="remove">Remove</Button>
      </span>
    </div>
    <p class="text-[13px] leading-[1.55] text-pretty">{{ review.reply.text }}</p>
  </div>

  <div v-else class="flex flex-col gap-2 border-t border-border pt-5">
    <label :for="`reply-${review.id}`" class="text-[13px] font-medium">{{ review.reply ? "Edit your reply" : "Reply" }}</label>
    <Textarea
      :id="`reply-${review.id}`"
      v-model:value="text"
      aria-label="Reply to the review"
      :data-page-autofocus="autoFocus ? '' : undefined"
      :placeholder="review.rating <= 3 ? `Sorry to hear that, ${first}. …` : `Thank you, ${first}! …`"
      :aria-invalid="error ? true : undefined"
      class="min-h-[88px]"
      @update:value="error = null"
      @keydown="(event) => event.key === 'Enter' && (event.metaKey || event.ctrlKey) && post()"
    />
    <p v-if="error" class="text-[12px] text-destructive">{{ error }}</p>
    <div class="flex items-center justify-between gap-3">
      <span class="text-[12px] text-muted-foreground">Shows under the review in the shop, and {{ first }} gets an email.</span>
      <span class="flex shrink-0 items-center gap-2">
        <Button v-if="review.reply" size="sm" variant="ghost" @click="cancel">Cancel</Button>
        <Button size="sm" variant="primary" :disabled="!text.trim()" @click="post">{{ review.reply ? "Save reply" : "Post reply" }}</Button>
      </span>
    </div>
  </div>
</template>
