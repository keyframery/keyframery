<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import type { LabelFor } from "./editor-ui"

  export type RichTextEditorStatusProps = PartProps<ComponentProps<typeof parts.Status>> & {
    onRetrySave?: () => void
    labelFor?: LabelFor
  }
</script>

<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { parts } from "./parts"
  import { defaultLabel } from "./editor-ui"
  import RichTextEditorSummary from "./rich-text-editor-summary.svelte"

  let { children: content, onRetrySave, labelFor = defaultLabel, ...props }: RichTextEditorStatusProps = $props()
</script>

<parts.Status {...props}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <RichTextEditorSummary label={state.label} wordCount={state.wordCount} characterCount={state.characterCount} activeMarks={state.activeMarks} excerpt={state.excerpt}>
        {#if state.text}
          {#if state.saveState === "saved"}<span class="kf-editor-status-dot" aria-hidden="true"></span>{/if}
          {state.text}
          {#if state.saveState === "error" && onRetrySave}
            <span aria-hidden="true">·</span>
            <Button type="button" variant="ghost" size="sm" class="kf-editor-save-retry" onclick={onRetrySave}>{labelFor("retry", "Retry")}</Button>
          {/if}
        {/if}
      </RichTextEditorSummary>
    {/if}
  {/snippet}
</parts.Status>
