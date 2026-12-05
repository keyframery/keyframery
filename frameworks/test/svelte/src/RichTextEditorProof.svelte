<script lang="ts">
  import { onMount } from "svelte"
  import { createAgent } from "@ui-sdk/svelte/agent"
  import type { Editor } from "@tiptap/core"

  import { Button } from "$lib/components/keyframery/button"
  import { RichTextEditor } from "$lib/components/keyframery/rich-text-editor"
  import { createRichTextProof } from "../../../../scripts/tests/fixtures/rich-text-editor-proof"

  const name = new URLSearchParams(location.search).get("example")
  const examples = {
    document: () => import("$lib/examples/rich-text-editor/01-document.svelte"),
    comment: () => import("$lib/examples/rich-text-editor/02-comment-composer.svelte"),
  }
  const example = name === "document" || name === "comment" ? examples[name]() : null
  const fixture = createRichTextProof()
  let current: ReturnType<typeof fixture.state> = $state.raw(fixture.state())
  let instance = $state.raw<Editor>()
  const props = $derived(fixture.editorProps(current))
  onMount(() => {
    if (example) return
    Object.assign(window, { kfRichTextProof: {
      ...fixture, agent: createAgent(), approvedAgent: createAgent({ allow: () => true }),
      instanceMatchesReady: () => fixture.matchesReady(instance),
    } })
    return fixture.subscribe(() => { current = fixture.state() })
  })
</script>

{#if example}
  <main class="mx-auto w-full max-w-5xl p-4">
    {#await example then { default: Example }}
      <Example />
    {/await}
  </main>
{:else}
  <main class="mx-auto w-full max-w-4xl p-4" data-rich-text-proof>
    {#key current.epoch}
      <RichTextEditor {...props} bind:instance />
    {/key}
    <div class="mt-3 flex flex-wrap gap-3">
      <Button type="button" size="sm" onclick={() => void fixture.save()}>Save draft</Button>
      <Button type="button" size="sm" variant="ghost" onclick={fixture.rollback}>Rollback failed draft</Button>
      <Button type="button" size="sm" variant="primary" data-agent-confirm="Send the reply to Morgan" onclick={() => void fixture.send()}>Send reply</Button>
    </div>
    <output data-proof-epoch={current.epoch} data-proof-save={current.saveState} data-proof-sent={current.sent}></output>
  </main>
{/if}
