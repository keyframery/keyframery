<!-- Comment composer
Keep formatting below the reply and send with Ctrl or Command + Enter. -->
<script setup lang="ts">
import { ref, shallowRef } from "vue"
import type { Editor } from "@tiptap/core"
import { Button } from "@/components/keyframery/button"
import { RichTextEditor } from "@/components/keyframery/rich-text-editor"

const editor = shallowRef<Editor>()
const draft = ref("<p>I can check the north gate before the afternoon pickup.</p>")
const sent = ref("")

function send() {
  const text = editor.value?.getText().trim()
  if (!text || editor.value?.view.composing) return
  sent.value = text
  draft.value = ""
}

function handleKeyDown(event: KeyboardEvent) {
  if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || event.altKey ||
    event.shiftKey || event.isComposing || editor.value?.view.composing) return
  if (!editor.value?.view.dom.contains(event.target as Node)) return
  event.preventDefault()
  event.stopPropagation()
  send()
}
</script>

<template>
  <div class="w-full max-w-xl space-y-3" @keydown.capture="handleKeyDown">
    <RichTextEditor label="Reply to Morgan" layout="composer" format="html" :value="draft"
      @ready="editor = $event" @value-change="next => { if (typeof next === 'string') draft = next }"
      counts="none" placeholder="Write a reply…">
      <template #footer-action>
        <Button type="button" size="sm" variant="primary" aria-keyshortcuts="Meta+Enter Control+Enter" @click="send">
          Send <span aria-hidden="true" class="opacity-70">⌘↵</span>
        </Button>
      </template>
    </RichTextEditor>
    <p v-if="sent" role="status" class="px-1 text-sm text-muted-foreground">Comment sent. {{ sent }}</p>
  </div>
</template>
