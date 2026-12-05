<!-- Agent composer -->
<!-- Draft with the local bridge. Dispatch stays a distinct action with an approval prompt for agents. -->
<script setup lang="ts">
import { createAgent } from "@ui-sdk/vue/agent"
import { ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { RichTextEditor } from "@/components/keyframery/rich-text-editor"

const status = ref<"idle" | "saved">("idle")
const message = ref("")

async function draftReply() {
  const agent = createAgent()
  const editor = agent.snapshot().find(item => item.component === "rich-text-editor" && item.label === "Delivery follow-up")
  if (!editor) return
  const result = await agent.act({ steps: [{ ref: editor.ref, action: "setValue", args: [{
    format: "markdown", content: "Hi Morgan,\n\nThe replacement is packed and will be collected this afternoon.",
  }] }] })
  if (result.ok) status.value = "saved"
  message.value = result.ok ? "Draft ready for review" : "Draft was kept"
}
</script>

<template>
  <div class="w-full max-w-[630px] space-y-3">
    <RichTextEditor label="Delivery follow-up" placeholder="Write a delivery update…" :agent-excerpt="true" :save-state="status">
      <template #footer-action>
        <Button size="sm" data-agent-confirm="Send the delivery follow-up to Morgan" @click="message = 'Mock reply sent'">Send reply</Button>
      </template>
    </RichTextEditor>
    <div class="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="ghost" @click="draftReply">Draft with agent</Button>
      <span class="text-xs text-muted-foreground" role="status">{{ message }}</span>
    </div>
  </div>
</template>
