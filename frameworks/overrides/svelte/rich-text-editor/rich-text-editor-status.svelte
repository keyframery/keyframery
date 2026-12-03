<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorStatusProps = PartProps<ComponentProps<typeof parts.Status>>
</script>

<script lang="ts">
  import { parts } from "./parts"
  import RichTextEditorSummary from "./rich-text-editor-summary.svelte"

  let { children: content, ...props }: RichTextEditorStatusProps = $props()
</script>

<parts.Status {...props}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}<RichTextEditorSummary label={state.label} wordCount={state.wordCount} characterCount={state.characterCount} activeMarks={state.activeMarks} excerpt={state.excerpt}>{state.text}</RichTextEditorSummary>{/if}
  {/snippet}
</parts.Status>
