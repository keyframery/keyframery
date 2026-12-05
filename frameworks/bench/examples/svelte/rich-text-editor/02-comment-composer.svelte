<!-- Comment composer
Keep formatting below the reply and send with Ctrl or Command + Enter. -->
<script lang="ts">
import type { Editor } from "@tiptap/core"
import { Button } from "$lib/components/keyframery/button"
import { RichTextEditor } from "$lib/components/keyframery/rich-text-editor"

let editor = $state.raw<Editor>()
let draft = $state("<p>I can check the north gate before the afternoon pickup.</p>")
let sent = $state("")

function send() {
  const text = editor?.getText().trim()
  if (!text || editor?.view.composing) return
  sent = text
  draft = ""
}

function handleKeyDown(event: KeyboardEvent) {
  if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || event.altKey ||
    event.shiftKey || event.isComposing || editor?.view.composing) return
  if (!editor?.view.dom.contains(event.target as Node)) return
  event.preventDefault()
  event.stopPropagation()
  send()
}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="w-full max-w-xl space-y-3" onkeydowncapture={handleKeyDown}>
  <RichTextEditor label="Reply to Morgan" layout="composer" format="html" value={draft}
    bind:instance={editor} onValueChange={next => { if (typeof next === "string") draft = next }}
    counts="none" placeholder="Write a reply…">
    {#snippet footerAction()}
      <Button type="button" size="sm" variant="primary" aria-keyshortcuts="Meta+Enter Control+Enter" onclick={send}>
        Send <span aria-hidden="true" class="opacity-70">⌘↵</span>
      </Button>
    {/snippet}
  </RichTextEditor>
  {#if sent}<p role="status" class="px-1 text-sm text-muted-foreground">Comment sent. {sent}</p>{/if}
</div>
