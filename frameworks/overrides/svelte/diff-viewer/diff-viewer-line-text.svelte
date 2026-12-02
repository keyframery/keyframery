<script module lang="ts">
  import type { CodeBlockLanguage } from "$lib/components/keyframery/core/code-block-core"

  type OwnProps = { line: DiffLine; language: CodeBlockLanguage; words: boolean }

  export type DiffViewerLineTextProps = OwnProps
</script>

<script lang="ts">
  /* A line's text, cut into coloured tokens; changed words carry `data-changed`. Internal to the rows. */

  import { type DiffLine, segmentsOf } from "$lib/components/keyframery/core/diff-viewer-core"

  let { line, language, words }: DiffViewerLineTextProps = $props()

  const spoken = { added: "Added: ", removed: "Removed: ", context: "" } as const
  const segments = $derived(segmentsOf(line, language, words))
  const blank = $derived(segments.length === 0 || (segments.length === 1 && segments[0]?.text === ""))
</script>

<span data-slot="diff-viewer-line-content">
  {#if spoken[line.kind]}
    <span class="sr-only">{spoken[line.kind]}</span>
  {/if}{#if blank}
    {"​"}
  {:else}
    {#each segments as segment, i (i)}
      <span data-token={segment.kind} data-changed={segment.changed ? '' : undefined}>{segment.text}</span>
    {/each}
  {/if}
</span>
