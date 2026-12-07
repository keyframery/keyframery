<script setup lang="ts">
import { ArrowUp } from "@lucide/vue"
import { withSource } from "@ui-sdk/vue/observe"
import { computed, onBeforeUnmount, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Textarea } from "@/components/keyframery/textarea"
import { cn } from "@/lib/utils"

import { currentAgentSource } from "../agent"
import { useAskViewport } from "../ask-viewport"
import { AttachmentInput, attachmentFromFile } from "../comms-attachments"
import type { Conversation } from "../data"
import { useT } from "../i18n"
import { icon } from "../kit"
import { me, useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ conversation: Conversation; label: string; replyToId?: string }>()
const { state, actions } = useStore()
const t = useT()
const body = ref("")
const files = ref<File[]>([])
const typist = ref<string | null>(null)
const sending = ref(false)
const error = ref(false)
const text = computed(() => body.value.trim())
const prompt = computed(() => t(props.replyToId ? "Write a reply" : "Write a message"))
const composer = ref<HTMLFormElement | null>(null)
const viewport = useAskViewport()
let timers: number[] = []

function clearTimers() {
  timers.forEach((timer) => window.clearTimeout(timer))
  timers = []
}
onBeforeUnmount(clearTimers)

/** The sample presence nudge stands in for typing events from a realtime channel. */
function nudgeTypist() {
  if (!composer.value) return
  const actor = me(state)?.id
  const others = props.conversation.memberIds.filter((id) => id !== actor)
  const id = others[props.conversation.messages.length % Math.max(others.length, 1)]
  const name = state.team.find((person) => person.id === id)?.name
  if (!name) return
  clearTimers()
  timers = [
    window.setTimeout(() => { typist.value = name }, 700),
    window.setTimeout(() => { typist.value = null }, 3600),
  ]
}

watch(viewport, ({ width, height }, previous) => {
  if (width !== previous.width || height >= previous.height) return
  const form = composer.value
  const scroller = form?.closest<HTMLElement>("[data-fd-scroll]")
  if (!form || !scroller || !form.contains(document.activeElement)) return
  // The keyboard can resize the dock after the browser has revealed the focus.
  const padding = parseFloat(getComputedStyle(scroller).scrollPaddingBottom) || 0
  const below = form.getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom + padding
  if (below > 0) scroller.scrollBy({ top: below })
}, { flush: "post" })

async function send() {
  const message = text.value
  if ((!message && !files.value.length) || sending.value) return
  const { conversation, replyToId } = props
  const source = currentAgentSource()
  sending.value = true
  error.value = false
  try {
    const attachments = await Promise.all(files.value.map(attachmentFromFile))
    withSource(source, () => actions.postMessage(conversation.id, message, { attachments, replyToId }))
    body.value = ""
    files.value = []
    nudgeTypist()
  } catch {
    error.value = true
  } finally {
    sending.value = false
  }
}

function keydown(event: KeyboardEvent) {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    composer.value?.requestSubmit()
  }
}
</script>

<template>
  <form ref="composer" class="flex shrink-0 flex-col gap-2 border-t border-border p-3 sm:px-4" @submit.prevent="send">
    <Textarea
      v-model:value="body"
      :aria-label="prompt"
      :placeholder="prompt"
      :rows="2"
      dir="auto"
      class="min-h-14 resize-none"
      :readonly="sending"
      @keydown="keydown"
    />
    <div class="flex items-start gap-2">
      <div :class="cn('min-w-0', files.length > 0 ? 'flex-1' : 'shrink-0')" :inert="sending">
        <AttachmentInput :files="files" compact @change="files = $event" />
      </div>
      <span role="status" class="flex min-w-0 items-center gap-1.5 pt-2.5 text-[11.5px] leading-4 text-muted-foreground">
        <template v-if="typist">
          <span aria-hidden="true" class="flex gap-0.5">
            <span v-for="dot in [0, 1, 2]" :key="dot" class="size-1 rounded-full bg-current motion-safe:animate-pulse" :style="{ animationDelay: `${dot * 160}ms` }" />
          </span>
          <bdi class="truncate">{{ t("{name} is typing…").replace("{name}", typist) }}</bdi>
        </template>
      </span>
      <Button
        variant="primary"
        type="submit"
        size="sm"
        class="ms-auto mt-1"
        :aria-busy="sending"
        :disabled="sending || (!text && !files.length)"
        :data-agent-confirm="`Sends a message to ${label}: ${text || files.map((file) => file.name).join(', ')}`"
      >
        <ArrowUp v-bind="icon" />{{ t("Send") }}
      </Button>
    </div>
    <p v-if="error" role="alert" class="text-[12px] text-destructive">{{ t("The message couldn’t be sent. Try again.") }}</p>
  </form>
</template>
