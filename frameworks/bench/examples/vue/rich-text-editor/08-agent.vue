<!-- Agent composer
Draft with the local bridge. Dispatch stays a distinct action with an approval prompt for agents. -->
<script setup lang="ts">
import { createAgent } from "@ui-sdk/vue/agent"
import { ref, shallowRef } from "vue"
import type { Editor } from "@tiptap/core"
import { Button } from "@/components/keyframery/button"
import { RichTextEditor } from "@/components/keyframery/rich-text-editor"

const editor = shallowRef<Editor>()
const message = ref("")

function send() {
  if (!editor.value?.getText().trim() || editor.value.view.composing) return
  message.value = "Mock reply sent"
}

function handleKeyDown(event: KeyboardEvent) {
  if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || event.altKey ||
    event.shiftKey || event.isComposing || editor.value?.view.composing) return
  if (!editor.value?.view.dom.contains(event.target as Node)) return
  event.preventDefault()
  event.stopPropagation()
  send()
}

async function draftReply() {
  const agent = createAgent()
  const entry = agent.snapshot().find(item => item.component === "rich-text-editor" && item.label === "Delivery follow-up")
  if (!entry) return
  const result = await agent.act({ steps: [{ ref: entry.ref, action: "setValue", args: [{
    format: "markdown", content: "Hi Morgan,\n\nThe replacement is packed and will be collected this afternoon.",
  }] }] })
  message.value = result.ok ? "Draft ready for review" : "Draft was kept"
}
</script>

<template>
  <div class="w-full max-w-[630px] space-y-3" @keydown.capture="handleKeyDown">
    <RichTextEditor label="Delivery follow-up" layout="composer" placeholder="Write a delivery update…" agent-excerpt counts="none"
      @ready="editor = $event">
      <template #footer-action>
        <Button type="button" size="sm" variant="primary" aria-label="Send reply" aria-keyshortcuts="Meta+Enter Control+Enter"
          data-agent-confirm="Send the delivery follow-up to Morgan" @click="send">
          Send <span aria-hidden="true" class="opacity-70">⌘↵</span>
        </Button>
      </template>
    </RichTextEditor>
    <div class="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="ghost" @click="draftReply">Draft with agent</Button>
      <span class="text-xs text-muted-foreground" role="status">{{ message }}</span>
    </div>
  </div>
</template>
