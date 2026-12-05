<script lang="ts">
  import { onMount } from "svelte"
  import { createAgent } from "@ui-sdk/svelte/agent"
  import { Button } from "@ui-sdk/svelte/button"

  import { RichTextEditor } from "$lib/components/keyframery/rich-text-editor"
  import { createRichTextFixture, editorFixtureProps } from "../../../../scripts/tests/fixtures/rich-text-editor"

  const fixture = createRichTextFixture()
  let current: ReturnType<typeof fixture.state> = $state.raw(fixture.state())
  const props = $derived(editorFixtureProps(fixture, current))
  onMount(() => {
    Object.assign(window, { kfRichTextProof: {
      ...fixture, agent: createAgent(), approvedAgent: createAgent({ allow: () => true }),
    } })
    return fixture.subscribe(() => { current = fixture.state() })
  })
</script>

<section class="w-full max-w-[680px]" data-rich-text-proof>
  {#key current.epoch}
    <RichTextEditor {...props} />
  {/key}
  <div class="mt-3 flex flex-wrap gap-3">
    <Button onclick={() => void fixture.save()}>Save draft</Button>
    <Button onclick={fixture.rollback}>Rollback failed draft</Button>
    <Button data-agent-confirm="Send the reply to Morgan" onclick={() => void fixture.send()}>Send reply</Button>
  </div>
  <output data-proof-epoch={current.epoch} data-proof-save={current.saveState} data-proof-sent={current.sent}></output>
</section>
