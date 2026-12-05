<!-- Agent composer
Draft with the local bridge. Dispatch stays a distinct action with an approval prompt for agents. -->
<script lang="ts">
import { createAgent } from "@ui-sdk/svelte/agent"
import type { Editor } from "@tiptap/core"
import { Button } from "$lib/components/keyframery/button"
import { RichTextEditor } from "$lib/components/keyframery/rich-text-editor"

let editor = $state.raw<Editor>()
let message = $state("")

function send() {
  if (!editor?.getText().trim() || editor.view.composing) return
  message = "Mock reply sent"
}

function handleKeyDown(event: KeyboardEvent) {
  if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || event.altKey ||
    event.shiftKey || event.isComposing || editor?.view.composing) return
  if (!editor?.view.dom.contains(event.target as Node)) return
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
  message = result.ok ? "Draft ready for review" : "Draft was kept"
}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="w-full max-w-[630px] space-y-3" onkeydowncapture={handleKeyDown}>
  <RichTextEditor label="Delivery follow-up" layout="composer" placeholder="Write a delivery update…" agentExcerpt counts="none"
    bind:instance={editor}>
    {#snippet footerAction()}
      <Button type="button" size="sm" variant="primary" aria-label="Send reply" aria-keyshortcuts="Meta+Enter Control+Enter"
        data-agent-confirm="Send the delivery follow-up to Morgan" onclick={send}>
        Send <span aria-hidden="true" class="opacity-70">⌘↵</span>
      </Button>
    {/snippet}
  </RichTextEditor>
  <div class="flex flex-wrap items-center gap-2">
    <Button size="sm" variant="ghost" onclick={draftReply}>Draft with agent</Button>
    <span class="text-xs text-muted-foreground" role="status">{message}</span>
  </div>
</div>
