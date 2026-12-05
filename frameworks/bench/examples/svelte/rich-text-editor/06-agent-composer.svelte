<!-- Agent composer
Draft with the local bridge. Dispatch stays a distinct action with an approval prompt for agents. -->
<script lang="ts">
  import { createAgent } from "@ui-sdk/svelte/agent"
  import { Button } from "$lib/components/keyframery/button"
  import { RichTextEditor } from "$lib/components/keyframery/rich-text-editor"

  let status = $state<"idle" | "saved">("idle")
  let message = $state("")

  async function draft() {
    const agent = createAgent()
    const editor = agent.snapshot().find(item => item.component === "rich-text-editor" && item.label === "Delivery follow-up")
    if (!editor) return
    const result = await agent.act({ steps: [{ ref: editor.ref, action: "setValue", args: [{
      format: "markdown", content: "Hi Morgan,\n\nThe replacement is packed and will be collected this afternoon.",
    }] }] })
    if (result.ok) status = "saved"
    message = result.ok ? "Draft ready for review" : "Draft was kept"
  }
</script>

<div class="w-full max-w-[630px] space-y-3">
  <RichTextEditor label="Delivery follow-up" placeholder="Write a delivery update…" agentExcerpt saveState={status}>
    {#snippet footerAction()}
      <Button size="sm" data-agent-confirm="Send the delivery follow-up to Morgan"
        onclick={() => { message = "Mock reply sent" }}>Send reply</Button>
    {/snippet}
  </RichTextEditor>
  <div class="flex flex-wrap items-center gap-2">
    <Button size="sm" variant="ghost" onclick={draft}>Draft with agent</Button>
    <span class="text-xs text-muted-foreground" role="status">{message}</span>
  </div>
</div>
